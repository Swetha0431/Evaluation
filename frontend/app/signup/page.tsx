import { text as copy } from "../../constants/text/auth";
import { Brand } from "../../components/brand";
import SignupForm from "../../features/auth/signup-form";

export const metadata = { title: copy.createAccount };

export default function Signup() {
  return (
    <main className="rw-access">
      <section className="rw-login rw-signup" aria-labelledby="signup-title">
        <Brand />
        <h1 id="signup-title">{copy.createYourWorkspace}</h1>
        <p>{copy.youllBeTheAdministratorOfANew}</p>
        <SignupForm />
        <p className="rw-switch">{copy.alreadyHaveAnAccount} <a href="/login">{copy.signIn}</a></p>
      </section>
    </main>
  );
}
