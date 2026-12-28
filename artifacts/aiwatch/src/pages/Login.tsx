import { Link, Redirect, useSearch } from "wouter";
import { EmailSignIn } from "@/components/EmailSignIn";
import { SantaHat } from "@/components/SantaHat";
import { useAuth } from "@/contexts/AuthContext";
import { returnPath } from "@/lib/returnPath";

const FOCUS = "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card";

export default function Login() {
  const { signInWithGitHub, signedIn } = useAuth();
  const search = useSearch();
  if (signedIn) return <Redirect to={returnPath(search)} replace />;

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10 text-foreground">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 sm:p-8">
        <Link href="/" className={`inline-flex items-center gap-3 rounded ${FOCUS}`}>
          <span className="relative w-10 h-10">
            <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="" className="w-full h-full object-contain" />
            <SantaHat />
          </span>
          <span className="text-xl font-display font-bold">Aukizan</span>
        </Link>
        <h1 className="mt-6 text-3xl font-display font-bold">Sign in to Aukizan</h1>
        <EmailSignIn />
        <div className="my-6 flex items-center gap-3 text-sm text-muted-foreground">
          <span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" />
        </div>
        <button type="button" onClick={() => signInWithGitHub()} className={`w-full h-12 px-5 rounded-lg border border-foreground/60 font-semibold hover:border-foreground ${FOCUS}`}>
          Continue with GitHub
        </button>
        <p className="mt-6 flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
          <Link href="/feed" className={`inline-block py-1 underline underline-offset-2 hover:text-foreground rounded ${FOCUS}`}>Continue without an account</Link>
          <span aria-hidden="true" className="hidden sm:inline">|</span>
          <Link href="/privacy" className={`inline-block py-1 underline underline-offset-2 hover:text-foreground rounded ${FOCUS}`}>Privacy Policy</Link>
        </p>
      </div>
    </main>
  );
}
