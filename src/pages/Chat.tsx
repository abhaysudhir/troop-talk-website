import { useState, useEffect, useRef, KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send } from "lucide-react";
import TypingIndicator from "@/components/TypingIndicator";
import { marked } from "marked"; // Import marked for Markdown conversion
import DOMPurify from "dompurify";
import { UserButton, useUser, useClerk } from "@clerk/react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";

// Configure marked for better markdown rendering
marked.setOptions({
    breaks: true,  // Add line breaks on single line breaks
    gfm: true      // Enable GitHub Flavored Markdown
});

interface Message {
    id: number;
    content: string;
    sender: "user" | "ai";
}

// Production uses the same Clerk issuer as the deployed API. Do not forward
// a member's token to the retired DigitalOcean address.
const chatOrigin = import.meta.env.VITE_CHAT_API_URL ||
    (import.meta.env.DEV ? "http://127.0.0.1:8000" : "https://troop-talk-backend.vercel.app");

const TROOP_ID = "org_2rj04NYnOGUtlfms1uiOXFAHQDp";
const membershipError = "An approved Troop 125 membership is required. Sign in with the account on your invitation.";

const Chat = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isAiTyping, setIsAiTyping] = useState(false);
    const [busy, setBusy] = useState(false);
    const request = useRef<AbortController | null>(null);
    useEffect(() => () => request.current?.abort(), []);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const { user } = useUser();
    const clerk = useClerk();
    const navigate = useNavigate();

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isAiTyping]);

    // Add welcome message when component mounts
    useEffect(() => {
        if (messages.length === 0) {
            setMessages([
                {
                    id: Date.now(),
                    content: "Hi, I'm Troop Talk. How can I help you with scouting today?",
                    sender: "ai"
                }
            ]);
        }
    }, [messages.length]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        const question = input.trim();
        if (!question || request.current) return;

        const controller = new AbortController();
        request.current = controller;
        const timer = window.setTimeout(() => controller.abort(), 65000);
        const id = Date.now();
        const replyId = id + 1;
        setMessages(prev => [...prev, { id, content: question, sender: "user" }]);
        setInput("");
        setBusy(true);
        setIsAiTyping(true);

        const reply = (content: string) => {
            const message: Message = { id: replyId, content, sender: "ai" };
            setIsAiTyping(false);
            setMessages(prev => prev.some(item => item.id === replyId)
                ? prev.map(item => item.id === replyId ? message : item)
                : [...prev, message]);
        };

        try {
            const membership = user?.organizationMemberships?.find(
                m => m.organization.id === TROOP_ID
            );
            if (!membership) {
                reply(membershipError);
                return;
            }
            if (clerk.organization?.id !== membership.organization.id) {
                await clerk.setActive({ organization: membership.organization.id });
            }
            const token = await clerk.session?.getToken({ skipCache: true });
            if (!token) {
                reply("Your session has expired. Please sign in again.");
                return;
            }
            const response = await fetch(new URL("/ask", chatOrigin), {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ question }),
                signal: controller.signal,
            });
            if (response.status === 401 || response.status === 403) {
                reply(response.status === 403 ? membershipError : "Your session has expired. Please sign in again.");
                return;
            }
            if (!response.ok || !response.body) throw new Error("Chat unavailable");
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let content = "";
            let lastRender = 0;
            while (true) {
                const { done, value } = await reader.read();
                // Keep whitespace-only chunks and flush split Unicode at EOF.
                content += decoder.decode(value, { stream: !done });
                if (content.trim() && (done || Date.now() - lastRender >= 50)) {
                    reply(content);
                    lastRender = Date.now();
                }
                if (done) break;
            }
            if (!content.trim()) throw new Error("Empty reply");
        } catch {
            reply("I couldn’t finish that answer. Please try again.");
            setInput(current => current || question);
        } finally {
            window.clearTimeout(timer);
            request.current = null;
            setBusy(false);
            setIsAiTyping(false);
        }
    };

    // Handle key press events in the textarea
    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        // Submit on Ctrl+Enter or Cmd+Enter (Mac)
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            handleSend(e as unknown as React.FormEvent);
        }
    };

    return (
        <>
            <Helmet>
                <title>Chat | Troop Talk</title>
                <style>{`
                    .markdown-content pre code {
                        white-space: pre;
                        overflow-x: auto;
                        display: block;
                        padding: 0.5rem;
                        line-height: 1.5;
                    }
                    
                    .markdown-content ul {
                        list-style-type: disc;
                        padding-left: 1.5rem;
                    }
                    
                    .markdown-content ol {
                        list-style-type: decimal;
                        padding-left: 1.5rem;
                    }
                    
                    .markdown-content p {
                        margin-bottom: 0.75rem;
                    }
                    
                    .markdown-content h1, 
                    .markdown-content h2, 
                    .markdown-content h3 {
                        font-weight: bold;
                        margin-top: 1rem;
                        margin-bottom: 0.5rem;
                    }
                    
                    .markdown-content h1 {
                        font-size: 1.25rem;
                    }
                    
                    .markdown-content h2 {
                        font-size: 1.125rem;
                    }
                    
                    .markdown-content h3 {
                        font-size: 1rem;
                    }
                    
                    .markdown-content blockquote {
                        border-left: 3px solid #ec8e13;
                        padding-left: 0.75rem;
                        margin: 0.75rem 0;
                        font-style: italic;
                    }
                    
                    .markdown-content table {
                        width: 100%;
                        border-collapse: collapse;
                        margin: 0.75rem 0;
                    }
                `}</style>
            </Helmet>
            <div className="flex flex-col h-[100dvh] bg-gray-50 text-gray-800">
                {/* Header */}
                <header className="bg-white border-b border-gray-200 p-3 sm:p-4 flex-none shadow-sm">
                    <div className="max-w-4xl mx-auto flex items-center justify-between">
                        <button type="button" aria-label="Troop Talk home"
                            className="flex items-center text-left space-x-2 sm:space-x-4 cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={() => navigate('/')}
                        >
                            <img
                                src="https://i.imgur.com/XDgqhzt.png"
                                alt="Troop Talk Logo"
                                className="h-8 sm:h-10 w-auto"
                            />
                            <div>
                                <h1 className="text-lg sm:text-xl font-bold text-[#ec8e13]">
                                    Troop Talk
                                </h1>
                                <p className="text-xs sm:text-sm text-[#99784D]">
                                    AI Scouting Assistant
                                </p>
                            </div>
                        </button>
                        <UserButton />
                    </div>
                </header>

                {/* Main Chat Area */}
                <main className="flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col items-center">
                    {/* Welcome Container - Only shown when no messages */}
                    {messages.length <= 1 && (
                        <div className="flex flex-col items-center justify-center max-w-md mx-auto my-6 sm:my-12 text-center px-4">
                            <div className="bg-[#ec8e13]/10 rounded-full p-4 sm:p-6 mb-4 sm:mb-6">
                                <img
                                    src="https://i.imgur.com/XDgqhzt.png"
                                    alt="Troop Talk Logo"
                                    className="h-12 sm:h-16 w-auto"
                                />
                            </div>
                            <h2 className="text-xl sm:text-2xl font-bold mb-2">Hi, {user?.firstName || 'Scout'}</h2>
                            <p className="text-lg sm:text-xl mb-4 sm:mb-8">Can I help you with anything?</p>
                            <p className="text-gray-500 text-xs sm:text-sm max-w-xs">
                                Ask about a skill, a rank requirement or an archived troop notice.
                            </p>
                        </div>
                    )}

                    {/* Messages */}
                    <div className="w-full max-w-3xl space-y-4 sm:space-y-6 pb-4">
                        {messages.map((message) => (
                            <div
                                key={message.id}
                                className={`flex items-end ${
                                    message.sender === "user"
                                        ? "justify-end"
                                        : "justify-start"
                                }`}
                            >
                                {message.sender === "ai" && (
                                    <div className="flex-shrink-0 mr-2 sm:mr-3 mb-1">
                                        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-[#ec8e13]/10 flex items-center justify-center">
                                            <img
                                                src="https://i.imgur.com/XDgqhzt.png"
                                                alt="Troop Talk"
                                                className="h-4 w-4 sm:h-6 sm:w-6"
                                            />
                                        </div>
                                    </div>
                                )}
                                <div
                                    className={`min-w-0 break-words overflow-x-auto p-3 sm:p-4 rounded-2xl max-w-[85%] sm:max-w-[80%] ${
                                        message.sender === "user"
                                            ? "bg-[#ec8e13] text-white rounded-tr-none"
                                            : "bg-white border border-gray-200 shadow-sm rounded-tl-none"
                                    }`}
                                >
                                    {message.sender === "ai" ? (
                                        <div
                                            className="text-xs sm:text-sm markdown-content overflow-x-auto"
                                            dangerouslySetInnerHTML={{
                                                __html: DOMPurify.sanitize(String(
                                                    marked.parse(
                                                        message.content
                                                    )
                                                )
                                                    .replace(
                                                        /<table>/g,
                                                        `<table class="table-auto border-collapse w-full text-xs text-left text-gray-700 border border-gray-300 my-2">`
                                                    )
                                                    .replace(
                                                        /<th>/g,
                                                        `<th class="border border-gray-300 p-1 sm:p-2 bg-[#ec8e13] text-white text-xs">`
                                                    )
                                                    .replace(
                                                        /<td>/g,
                                                        `<td class="border border-gray-300 p-1 sm:p-2 text-xs">`
                                                    )
                                                    .replace(
                                                        /<a /g,
                                                        `<a class="text-[#ec8e13] underline hover:text-[#99784D] transition-colors" `
                                                    )
                                                    .replace(
                                                        /<code>/g,
                                                        `<code class="bg-gray-100 px-1 rounded text-gray-800 font-mono text-xs">`
                                                    )
                                                    .replace(
                                                        /<pre>/g,
                                                        `<pre class="bg-gray-100 p-2 rounded my-2 overflow-auto text-gray-800 font-mono text-xs">`
                                                    )
                                                    .replace(
                                                        /<ul>/g,
                                                        `<ul class="list-disc pl-5 my-2">`
                                                    )
                                                    .replace(
                                                        /<ol>/g,
                                                        `<ol class="list-decimal pl-5 my-2">`
                                                    )
                                                    .replace(
                                                        /<li>/g,
                                                        `<li class="mb-1">`
                                                    )
                                                    .replace(
                                                        /<blockquote>/g,
                                                        `<blockquote class="border-l-2 border-[#ec8e13] pl-3 my-2 italic">`
                                                    )
                                                    .replace(
                                                        /<h1>/g,
                                                        `<h1 class="text-lg font-bold my-2">`
                                                    )
                                                    .replace(
                                                        /<h2>/g,
                                                        `<h2 class="text-base font-bold my-2">`
                                                    )
                                                    .replace(
                                                        /<h3>/g,
                                                        `<h3 class="text-sm font-bold my-2">`
                                                    )
                                                    .replace(
                                                        /<p>/g,
                                                        `<p class="mb-2">`
                                                    )
                                                    .replace(
                                                        /<\/p>/g,
                                                        `</p>`
                                                    ), { ALLOWED_TAGS: ["p", "br", "strong", "b", "em", "i", "del", "ul", "ol", "li", "table", "thead", "tbody", "tr", "th", "td", "code", "pre", "blockquote", "h1", "h2", "h3", "h4", "a", "hr"], ALLOWED_ATTR: ["class", "href", "title"] })
                                            }}
                                        />
                                    ) : (
                                        <p className="text-xs sm:text-sm whitespace-pre-wrap">
                                            {message.content}
                                        </p>
                                    )}
                                </div>
                                {message.sender === "user" && (
                                    <div className="flex-shrink-0 ml-2 sm:ml-3 mb-1">
                                        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full overflow-hidden">
                                            {user?.imageUrl ? (
                                                <img 
                                                    src={user.imageUrl} 
                                                    alt={user.fullName || "User"} 
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full bg-[#ec8e13] flex items-center justify-center">
                                                    <span className="text-white text-xs font-bold">
                                                        {user?.firstName?.charAt(0) || user?.lastName?.charAt(0) || "U"}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                        {isAiTyping && <TypingIndicator />}
                        <div ref={messagesEndRef} />
                    </div>
                </main>

                {/* Footer Input Area */}
                <footer className="bg-white border-t border-gray-200 p-3 sm:p-4 flex-none">
                    <div className="max-w-3xl mx-auto">
                        <form
                            onSubmit={handleSend}
                            className="flex items-center space-x-2 bg-gray-100 rounded-full p-1 sm:p-2 pl-3 sm:pl-4"
                        >
                            <Textarea
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                aria-label="Ask a scouting question"
                                placeholder="Ask me anything..."
                                maxLength={2000}
                                className="flex-1 border-none bg-transparent text-gray-800 placeholder-gray-500 focus-visible:ring-0 focus-visible:ring-offset-0 text-sm sm:text-base resize-none min-h-[40px] max-h-[120px] py-2"
                                style={{ 
                                    overflow: 'auto',
                                    lineHeight: '1.2rem'
                                }}
                            />
                            <Button
                                type="submit"
                                aria-label="Send question"
                                disabled={busy || !input.trim()}
                                size="icon"
                                className="bg-[#ec8e13] hover:bg-[#99784D] rounded-full h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center flex-shrink-0"
                            >
                                <Send className="h-4 w-4" />
                            </Button>
                        </form>
                        <div className="text-center mt-2 text-xs text-gray-500">
                            Sources include 2025 records. Check your latest troop notice for meeting dates and schedule changes.
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
};

export default Chat;
