import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import Login from "./pages/Login";
import Terms from "./pages/Terms";
import Chat from "./pages/Chat";
import AdminDashboard from "./pages/AdminDashboard";
import Landing from "./pages/Landing";
import { HelmetProvider } from "react-helmet-async";

function AppRoutes() {
    const { isLoaded, isSignedIn, sessionId } = useAuth();
    const checking = <p role="status" className="p-6">Checking your account…</p>;
    const signIn = <Navigate to="/sign-in" replace />;

    return (
        <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/terms-and-conditions" element={<Terms />} />
            <Route path="/terms-and-conditions.html" element={<Terms />} />
            <Route path="/sign-in/*" element={
                !isLoaded ? checking : isSignedIn ? <Navigate to="/chat" replace /> : <Login />
            } />
            {/* Membership is by invitation. Keep the old registration URLs safe. */}
            <Route path="/sign-up/*" element={signIn} />
            <Route path="/pending-approval" element={<Navigate to="/" replace />} />
            <Route path="/admin" element={
                !isLoaded ? checking : isSignedIn ? <AdminDashboard /> : signIn
            } />
            <Route path="/chat" element={
                !isLoaded ? checking : isSignedIn ? <Chat key={sessionId} /> : signIn
            } />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default function App() {
    return (
        <HelmetProvider>
            <BrowserRouter>
                <AppRoutes />
            </BrowserRouter>
        </HelmetProvider>
    );
}
