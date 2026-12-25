import { Brand } from "../../components/brand";
import LoginForm from "../../features/auth/login-form";

export const metadata = { title: "Sign in" };

export default function Login() {
  return (
    <main className="rw-access">
      <div className="rw-login">
        <Brand />
        <h1>Welcome back</h1>
        <p>Sign in with your work account.</p>
        <LoginForm />
        <p className="rw-switch">Don’t have an account? <a href="/signup">Sign up</a></p>
        <details>
          <summary>Trouble signing in?</summary>
          <p>Use the email you registered with. If you need help accessing your account, contact your workspace administrator.</p>
        </details>
        <a href="/">← Back to home</a>
      </div>
    </main>
  );
}
