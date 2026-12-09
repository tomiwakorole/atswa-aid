import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Mark from "./Mark";
import "../Styles/Auth.css";

function EyeIcon({ open }) {
    return open ? (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
            <circle cx="12" cy="12" r="2.6" />
        </svg>
    ) : (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M3 3l18 18" />
            <path d="M10.6 6.2A9.7 9.7 0 0 1 12 6.1c6.4 0 10 5.9 10 5.9a17 17 0 0 1-3.4 4.1M6.3 7.9A17.6 17.6 0 0 0 2 12s3.6 6.5 10 6.5a10 10 0 0 0 4.1-.8" />
        </svg>
    );
}

function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [showPassword, setShowPassword] = useState(false);
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setBusy(true);
        try {
            const user = await login(identifier, password);
            navigate(user.level ? "/dashboard" : "/onboarding", { replace: true });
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

                        <h1 className="portal-title">
                            The ATS syllabus, marked paper by paper
                        </h1>

                        <p className="portal-subtitle">
                            Practice sets and mock CBT papers for the Accounting
                            Technicians Scheme of West Africa, ATS 1 and ATS 2.
                        </p>

                        <div className="signin-card">
                            <div className="card-head">
                                <h2>Sign in</h2>
                                <span className="secure-badge">CBT SECURE 2.4</span>
                            </div>

                            <p className="card-copy">
                                Sign in to pick up an unfinished attempt, or open the
                                papers you have already submitted.
                            </p>

                            <form className="signin-form" onSubmit={handleSubmit}>
                                <div className="field-row">
                                    <label htmlFor="username">Email, username or student ID</label>
                                </div>
                                <input
                                    id="username"
                                    type="text"
                                    autoComplete="username"
                                    value={identifier}
                                    onChange={(event) => setIdentifier(event.target.value)}
                                    placeholder="adeola@example.com"
                                />

                                <div className="field-row">
                                    <label htmlFor="password">Password</label>
                                </div>
                                <div className="password-wrap">
                                    <input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="current-password"
                                        value={password}
                                        onChange={(event) => setPassword(event.target.value)}
                                        placeholder="Enter your password"
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle"
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        onClick={() => setShowPassword((prev) => !prev)}
                                    >
                                        <EyeIcon open={showPassword} />
                                    </button>
                                </div>

                                {error ? <p className="form-error" role="alert">{error}</p> : null}

                                <div className="options-row">
                                    <label className="remember-box">
                                        <input type="checkbox" defaultChecked />
                                        <span>Keep me signed in</span>
                                    </label>
                                    <Link to="/forgot-password">Forgot password?</Link>
                                </div>

                                <button type="submit" className="signin-btn" disabled={busy}>
                                    {busy ? "Signing in…" : "Sign in to ATSWA AID"}
                                </button>

                                <div className="account-row">
                                    <span>Don't have an account?</span>
                                    <Link to="/signup">Create account</Link>
                                </div>
                            </form>
                        </div>

                        <div className="footer-note">
                            <span className="note-icon" aria-hidden="true">✓</span>
                            <p>
                                Accredited syllabus matching ABWA / ICAN guidelines
                                for ATS 1 &amp; ATS 2
                            </p>
                        </div>
                    </div>

                    <aside className="portal-logo-panel" aria-label="About the ATSWA scheme">
                        <div className="panel-top">
                            <span>ATSWA · ICAN</span>
                            <span>ATS 1 &amp; ATS 2</span>
                        </div>
                        <div className="logo-copy">
                            <strong>A quiet room, a clear mind, a marked paper.</strong>
                            <small>
                                Eight subjects, topic practice and timed mocks, each
                                answer marked with the reasoning behind it.
                            </small>
                        </div>
                        <div className="panel-figures">
                            <div className="panel-figure">
                                <strong>8</strong>
                                <span>Subjects</span>
                            </div>
                            <div className="panel-figure">
                                <strong>60</strong>
                                <span>Explained questions</span>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
}

export default Login;
