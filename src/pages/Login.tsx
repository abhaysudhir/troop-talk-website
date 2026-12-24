import { privacyUrl } from "./Terms";
import { SignIn } from "@clerk/react";
import { Helmet } from "react-helmet-async";

export default function Login() {
    return (
        <>
            <Helmet>
                <title>Sign in | Troop Talk</title>
            </Helmet>
            <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-4">
                <p className="text-center text-sm text-stone-600">
                    Use the email address on your Troop 125 invitation.
                </p>
                <SignIn
                    path="/sign-in"
                    routing="path"
                    forceRedirectUrl="/chat"
                    appearance={{
                        options: {
                            socialButtonsPlacement: "top",
                            termsPageUrl: new URL("/terms-and-conditions", window.location.origin).href,
                            privacyPageUrl: privacyUrl,
                        },
                    }}
                />
                <a className="text-sm underline text-stone-700" href="/">Back to Troop Talk</a>
            </main>
        </>
    );
}
