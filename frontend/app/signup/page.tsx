import { Brand } from "../../components/brand";
import SignupForm from "../../features/auth/signup-form";

export const metadata = { title: "Create account" };

export default function Signup() {
  return (
    <main className="rw-access">
      <section className="rw-login rw-signup" aria-labelledby="signup-title">
        <Brand />
        <h1 id="signup-title">Create your workspace</h1>
        <p>You’ll be the administrator of a new workspace for your hiring team.</p>
        <SignupForm />
        <p className="rw-switch">Already have an account? <a href="/login">Sign in</a></p>
      </section>
    </main>
  );
}
