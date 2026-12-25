import { text as copy } from "../../constants/text/auth";
import { Brand } from "../../components/brand";
import LoginForm from "../../features/auth/login-form";

export const metadata = { title: copy.signIn };

export default function Login() {
  return (
    <main className="rw-access">
      <div className="rw-login">
        <Brand />
        <h1>{copy.welcomeBack}</h1>
        <p>{copy.signInWithYourWorkAccount}</p>
        <LoginForm />
        <p className="rw-switch">{copy.dontHaveAnAccount} <a href="/signup">{copy.signUp}</a></p>
        <details>
          <summary>{copy.troubleSigningIn}</summary>
          <p>{copy.useTheEmailYouRegisteredWithIf}</p>
        </details>
        <a href="/">{copy.backToHome}</a>
      </div>
    </main>
  );
}
