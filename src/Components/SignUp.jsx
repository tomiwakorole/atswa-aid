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

function SignUp() {
    const navigate = useNavigate();
    const { signup } = useAuth();
    const [showPassword, setShowPassword] = useState(false);
    const [form, setForm] = useState({
        fullName: "",
        email: "",
        username: "",
        password: "",
        confirmPassword: "",
    });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        const { fullName, email, username, password, confirmPassword } = form;
        if (!fullName || !email || !username || !password || !confirmPassword) {
            setError("Please fill in all required fields.");
            return;
        }
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        if (password.length < 8) {
            setError("Password must be at least 8 characters long.");
            return;
        }

        setBusy(true);
        try {
            await signup({ fullName, email, username, password });
            navigate("/onboarding", { replace: true });
        } catch (submitError) {
            setError(submitError.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="signup-page">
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
                                <h2>Create account</h2>
                                <span className="secure-badge">STUDENT REGISTRATION</span>
                            </div>

                            <p className="card-copy">
                                Six subjects, 48 practice questions and a full mock CBT.
                                Every answer is marked with its reasoning.
                            </p>

                            <form className="signin-form" onSubmit={handleSubmit}>
                                <div className="field-row">
                                    <label htmlFor="fullName">Full name</label>
                                </div>
                                <input
                                    id="fullName"
                                    name="fullName"
                                    type="text"
                                    autoComplete="name"
                                    value={form.fullName}
                                    onChange={handleChange}
                                    placeholder="Adeola Oladipo"
                                />

                                <div className="field-row">
                                    <label htmlFor="studentEmail">Email address</label>
                                </div>
                                <input
                                    id="studentEmail"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    placeholder="student@example.com"
                                />

                                <div className="field-row">
                                    <label htmlFor="studentUsername">Username</label>
                                </div>
                                <input
                                    id="studentUsername"
                                    name="username"
                                    type="text"
                                    autoComplete="username"
                                    value={form.username}
                                    onChange={handleChange}
                                    placeholder="adeola_oladipo"
                                />

                                <div className="field-row">
                                    <label htmlFor="createPassword">Password</label>
                                    <span className="field-meta">8 characters minimum</span>
                                </div>
                                <div className="password-wrap">
                                    <input
                                        id="createPassword"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="new-password"
                                        value={form.password}
                                        onChange={handleChange}
                                        placeholder="Create a strong password"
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

                                <div className="field-row">
                                    <label htmlFor="confirmPassword">Confirm password</label>
                                </div>
                                <div className="password-wrap">
                                    <input
                                        id="confirmPassword"
                                        name="confirmPassword"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="new-password"
                                        value={form.confirmPassword}
                                        onChange={handleChange}
                                        placeholder="Re-enter password"
                                    />
                                </div>

                                {error ? <p className="form-error" role="alert">{error}</p> : null}

                                <button type="submit" className="signin-btn" disabled={busy}>
                                    {busy ? "Creating account…" : "Create account"}
                                </button>

                                <div className="account-row">
                                    <span>Already have an account?</span>
                                    <Link to="/login">Sign in</Link>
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
                            <strong>Begin with one honest attempt.</strong>
                            <small>
                                Choose your level and subjects, sit a timed mock, and
                                keep every marked paper and watch your accuracy settle.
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

export default SignUp;
