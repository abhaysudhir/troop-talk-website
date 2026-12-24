import { Helmet } from "react-helmet-async";

export const privacyUrl = "https://www.termsfeed.com/live/8efa352a-1fe9-4049-92d0-00ea40b962ad";

export default function Terms() {
    return (
        <main className="mx-auto max-w-xl px-6 py-20 text-stone-800">
            <Helmet><title>Terms and conditions | Troop Talk</title></Helmet>
            <h1 className="mb-5 text-3xl font-semibold">Troop Talk terms and conditions</h1>
            <p className="mb-6">
                The full terms are unavailable online. To request a copy, email{" "}
                <a className="underline" href="mailto:abhay.sudhir08@gmail.com">abhay.sudhir08@gmail.com</a>.
            </p>
            <nav className="flex flex-wrap gap-5">
                <a className="underline" href={privacyUrl}>Privacy policy</a>
                <a className="underline" href="/sign-in">Sign in</a>
                <a className="underline" href="/">Troop Talk home</a>
            </nav>
        </main>
    );
}
