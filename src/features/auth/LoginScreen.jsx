import { useState } from "react";
import { login, session } from "../../lib/auth.js";
import { friendlyError } from "../../lib/db.js";
import { useTheme } from "../../hooks/useTheme.jsx";
import { Logo, Mark } from "../../components/brand/Logo.jsx";
import { Field, Input } from "../../components/ui/Field.jsx";
import { Button, IconButton } from "../../components/ui/Button.jsx";
import { Banner } from "../../components/ui/Feedback.jsx";

export function LoginScreen({ onLogin }) {
  const { theme, toggle } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (!email.trim()) return setError("Enter your email address.");
    if (!password.trim()) return setError("Enter your password.");
    setLoading(true); setError("");
    try {
      const rows = await login(email.trim().toLowerCase(), password);
      if (!rows || rows.length === 0) { setError("That email and password don't match an active account. Check them and try again."); return; }
      session.save(rows[0]); onLogin(rows[0]);
    } catch (err) {
      setError(friendlyError(err, "sign in"));
    } finally { setLoading(false); }
  }

  return (
    <div className="login">
      <section className="login__brand">
        <Logo size={44} />
        <div>
          <h2 className="login__claim">Every crate, sale and debt in one place.</h2>
          <p className="login__sub">Record each day's takings, see what's left in stock and know exactly who owes you.</p>
        </div>
        <p className="login__foot">Hotzonex Refreshment Centre, Juba</p>
        <Mark className="login__mark" size={380} title="" />
      </section>
      <section className="login__panel">
        <div className="login__theme"><IconButton icon={theme === "dark" ? "sun" : "moon"} label="Switch theme" onClick={toggle} /></div>
        <form className="login__form" onSubmit={submit} noValidate>
          <h1>Sign in</h1>
          <p>Use the account your manager set up for you.</p>
          <div className="stack" style={{ gap: 16 }}>
            <Field label="Email" type="email" autoComplete="username" autoFocus value={email} placeholder="you@hotzonex.com" onValue={v => { setEmail(v); setError(""); }} />
            <Field label="Password">
              {id => (
                <div className="pw-wrap">
                  <Input id={id} type={showPw ? "text" : "password"} autoComplete="current-password" value={password} placeholder="Your password" onValue={v => { setPassword(v); setError(""); }} />
                  <IconButton icon={showPw ? "eyeOff" : "eye"} label={showPw ? "Hide password" : "Show password"} onClick={() => setShowPw(p => !p)} />
                </div>
              )}
            </Field>
            {error && <Banner tone="error">{error}</Banner>}
            <Button type="submit" variant="primary" block busy={loading} style={{ height: 46 }}>{loading ? "Signing in…" : "Sign in"}</Button>
          </div>
        </form>
      </section>
    </div>
  );
}
