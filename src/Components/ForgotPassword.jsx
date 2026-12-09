import { useState } from "react";
import { Link } from "react-router-dom";
import Mark from "./Mark";
import { api } from "../services/api";
import "../Styles/Auth.css";

function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [sent, setSent] = useState(null);
    const [busy, setBusy] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setBusy(true);
        try {
            const result = await api.requestPasswordReset(email);
            setSent(result);
        } catch (submitError) {
            setError(submitError.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="login-page">
            <div className="signin-shell">
                <div className="login-layout">
                    <div className="login-content">
                        <div className="portal-brand">
                            <Mark size={38} />
                            <div className="brand-tag">ATSWA AID PORTAL</div>
                        </div>

                        <h1 className="portal-title">Reset your password</h1>

                        <p className="portal-subtitle">
                            Give the email address on your account and we will send a
                            link to choose a new password.
                        </p>

                        <div className="signin-card">
                            <div className="card-head">
                                <h2>Forgot password</h2>
                                <span className="secure-badge">ONE HOUR LINK</span>
                            </div>

                            {sent ? (
                                <>
                                    <p className="card-copy">
                                        {sent.message} Open the link within the hour, then
                                        choose a new password.
                                    </p>
                                    <div className="form-success" role="status">
                                        <span aria-hidden="true">✓</span>
                                        <span>Check the inbox for {email.trim()}, and the spam folder too.</span>
                                    </div>
                                    {sent.mailConfigured === false ? (
                                        <p className="form-warning" role="note">
                                            This portal has no email service connected yet, so
                                            no message could be sent. Ask the administrator to
                                            finish setting it up, or to reset the password for
                                            you.
                                        </p>
                                    ) : null}
                                    <div className="account-row">
                                        <span>Remembered it?</span>
                                        <Link to="/login">Back to sign in</Link>
                                    </div>
                                </>
                            ) : (
                                <form className="signin-form" onSubmit={handleSubmit}>
                                    <p className="card-copy">
                                        We will only send a link if an account uses that
                                        address, so the reply is the same either way.
                                    </p>

                                    <div className="field-row">
                                        <label htmlFor="resetEmail">Email address</label>
                                    </div>
                                    <input
                                        id="resetEmail"
                                        type="email"
                                        autoComplete="email"
                                        value={email}
                                        onChange={(event) => setEmail(event.target.value)}
                                        placeholder="adeola@example.com"
                                    />

                                    {error ? <p className="form-error" role="alert">{error}</p> : null}

                                    <button
                                        type="submit"
                                        className="signin-btn"
                                        style={{ marginTop: 22 }}
                                        disabled={busy}
                                    >
                                        {busy ? "Sending…" : "Send reset link"}
                                    </button>

                                    <div className="account-row">
                                        <span>Remembered it?</span>
                                        <Link to="/login">Back to sign in</Link>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>

                    <aside className="portal-logo-panel" aria-label="About the ATSWA scheme">
                        <div className="panel-top">
                            <span>ATSWA · ICAN</span>
                            <span>ATS 1 &amp; ATS 2</span>
                        </div>
                        <div className="logo-copy">
                            <strong>Your marks stay where you left them.</strong>
                            <small>
                                Resetting a password keeps every attempt, result and
                                flashcard deck exactly as it was.
                            </small>
                        </div>
                        <div className="panel-figures">
                            <div className="panel-figure">
                                <strong>1</strong>
                                <span>Hour to use the link</span>
                            </div>
                            <div className="panel-figure">
                                <strong>1</strong>
                                <span>Use, then it expires</span>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
}

export default ForgotPassword;
