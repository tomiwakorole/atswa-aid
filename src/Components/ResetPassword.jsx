import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Mark from "./Mark";
import EyeIcon from "./EyeIcon";
import { api } from "../services/api";
import "../Styles/Auth.css";

function ResetPassword() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const token = params.get("token") || "";

    const [status, setStatus] = useState(token ? "checking" : "invalid");
    const [name, setName] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [error, setError] = useState(
        token ? "" : "This link is missing its token. Request a new one."
    );
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);

    useEffect(() => {
        if (!token) return;
        let active = true;
        api.checkResetToken(token)
            .then((data) => {
                if (!active) return;
                setName(data.name || "");
                setStatus("ready");
            })
            .catch((checkError) => {
                if (!active) return;
                setStatus("invalid");
                setError(checkError.message);
            });
        return () => {
            active = false;
        };
    }, [token]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        if (password.length < 8) {
            setError("Password must be at least 8 characters long.");
            return;
        }
        if (password !== confirm) {
            setError("The two passwords do not match.");
            return;
        }
        setBusy(true);
        try {
            await api.resetPassword(token, password);
            setDone(true);
            setTimeout(() => navigate("/login", { replace: true }), 2600);
        } catch (submitError) {
            setError(submitError.message);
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

                        <h1 className="portal-title">Choose a new password</h1>

                        <p className="portal-subtitle">
                            Eight characters or more. You will be signed out of every
                            other device once it is saved.
                        </p>

                        <div className="signin-card">
                            <div className="card-head">
                                <h2>New password</h2>
                                <span className="secure-badge">SINGLE USE</span>
                            </div>

                            {status === "checking" ? (
                                <p className="card-copy">Checking this link…</p>
                            ) : null}

                            {status === "invalid" ? (
                                <>
                                    <p className="form-error" role="alert">{error}</p>
                                    <Link className="signin-btn" style={{ marginTop: 22, display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }} to="/forgot-password">
                                        Request a new link
                                    </Link>
                                </>
                            ) : null}

                            {status === "ready" && done ? (
                                <>
                                    <div className="form-success" role="status">
                                        <span aria-hidden="true">✓</span>
                                        <span>Password updated. Taking you to sign in…</span>
                                    </div>
                                    <div className="account-row">
                                        <Link to="/login">Sign in now</Link>
                                    </div>
                                </>
                            ) : null}

                            {status === "ready" && !done ? (
                                <form className="signin-form" onSubmit={handleSubmit}>
                                    <p className="card-copy">
                                        {name ? `Hello ${name}, choose` : "Choose"} a password you
                                        have not used on this account before.
                                    </p>

                                    <div className="field-row">
                                        <label htmlFor="newPassword">New password</label>
                                        <span className="field-meta">8 characters minimum</span>
                                    </div>
                                    <div className="password-wrap">
                                        <input
                                            id="newPassword"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="new-password"
                                            value={password}
                                            onChange={(event) => setPassword(event.target.value)}
                                            placeholder="Enter a new password"
                                        />
                                        <button
                                            type="button"
                                            className="password-toggle"
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                            aria-pressed={showPassword}
                                            onClick={() => setShowPassword((prev) => !prev)}
                                        >
                                            <EyeIcon open={showPassword} />
                                        </button>
                                    </div>

                                    <div className="field-row">
                                        <label htmlFor="confirmNewPassword">Confirm password</label>
                                    </div>
                                    <div className="password-wrap">
                                        <input
                                            id="confirmNewPassword"
                                            type={showConfirm ? "text" : "password"}
                                            autoComplete="new-password"
                                            value={confirm}
                                            onChange={(event) => setConfirm(event.target.value)}
                                            placeholder="Repeat the new password"
                                        />
                                        <button
                                            type="button"
                                            className="password-toggle"
                                            aria-label={showConfirm ? "Hide password" : "Show password"}
                                            aria-pressed={showConfirm}
                                            onClick={() => setShowConfirm((prev) => !prev)}
                                        >
                                            <EyeIcon open={showConfirm} />
                                        </button>
                                    </div>

                                    {error ? <p className="form-error" role="alert">{error}</p> : null}

                                    <button type="submit" className="signin-btn" style={{ marginTop: 22 }} disabled={busy}>
                                        {busy ? "Saving…" : "Save new password"}
                                    </button>

                                    <div className="account-row">
                                        <Link to="/login">Back to sign in</Link>
                                    </div>
                                </form>
                            ) : null}
                        </div>
                    </div>

                    <aside className="portal-logo-panel" aria-label="About the ATSWA scheme">
                        <div className="panel-top">
                            <span>ATSWA · ICAN</span>
                            <span>ATS 1 &amp; ATS 2</span>
                        </div>
                        <div className="logo-copy">
                            <strong>A new key, the same papers.</strong>
                            <small>
                                Your attempts, scores and topic history are untouched by a
                                password reset.
                            </small>
                        </div>
                        <div className="panel-figures">
                            <div className="panel-figure">
                                <strong>8</strong>
                                <span>Characters minimum</span>
                            </div>
                            <div className="panel-figure">
                                <strong>0</strong>
                                <span>Other devices left signed in</span>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
}

export default ResetPassword;
