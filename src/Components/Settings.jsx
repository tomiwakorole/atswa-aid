import { useState } from "react";
import PortalLayout from "./PortalLayout";
import { PageHeader, Loading, ErrorNote } from "./ui";
import { useResource } from "../hooks/useResource";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

const preferenceFields = [
    ["emailReminders", "Deadline reminders", "Email and portal notices before a paper is due."],
    ["resultAlerts", "Results alerts", "Tell me when a marked attempt is ready."],
    ["weeklyReport", "Weekly progress report", "Study hours and accuracy, every Sunday."],
];

function Settings() {
    const { setUser } = useAuth();
    const { data, loading, error, reload } = useResource(() => api.profile(), []);
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState({ text: "", error: false });
    const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
    const [passwordNotice, setPasswordNotice] = useState({ text: "", error: false });

    const initialForm = data
        ? {
            fullName: data.user.fullName || "",
            phone: data.user.phone || "",
            preferences: data.user.preferences || {},
        }
        : null;
    const values = form ?? initialForm;

    const update = (patch) => setForm({ ...values, ...patch });

    const saveProfile = async (event) => {
        event.preventDefault();
        setSaving(true);
        setNotice({ text: "", error: false });
        try {
            const result = await api.updateProfile(values);
            setUser(result.user);
            setNotice({ text: "Profile saved.", error: false });
        } catch (err) {
            setNotice({ text: err.message, error: true });
        } finally {
            setSaving(false);
        }
    };

    const savePassword = async (event) => {
        event.preventDefault();
        if (passwords.next !== passwords.confirm) {
            setPasswordNotice({ text: "The new passwords do not match.", error: true });
            return;
        }
        setPasswordNotice({ text: "", error: false });
        try {
            await api.changePassword({
                currentPassword: passwords.current,
                newPassword: passwords.next,
            });
            setPasswords({ current: "", next: "", confirm: "" });
            setPasswordNotice({ text: "Password updated.", error: false });
        } catch (err) {
            setPasswordNotice({ text: err.message, error: true });
        }
    };

    return (
        <PortalLayout>
            <div className="portal-section">
                <PageHeader
                    eyebrow="Account control"
                    title="Settings"
                    description="Your identity, sign-in details and the reminders the portal sends you."
                />

                {loading ? <Loading rows={3} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}

                {data ? (
                    <div className="section-panels">
                        <article className="section-panel">
                            <h2>Profile information</h2>
                            <form onSubmit={saveProfile}>
                                <div className="form-field">
                                    <label htmlFor="settings-name">Full name</label>
                                    <input
                                        id="settings-name"
                                        type="text"
                                        value={values.fullName}
                                        onChange={(event) => update({ fullName: event.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="settings-phone">Phone number</label>
                                    <input
                                        id="settings-phone"
                                        type="tel"
                                        value={values.phone}
                                        placeholder="Optional"
                                        onChange={(event) => update({ phone: event.target.value })}
                                    />
                                </div>
                                <div className="form-field">
                                    <label>Email address</label>
                                    <input type="text" value={data.user.email} readOnly />
                                    <span className="field-hint">
                                        Email changes are handled by the portal office.
                                    </span>
                                </div>

                                {preferenceFields.map(([key, label, hint]) => (
                                    <label className="check-row" key={key}>
                                        <input
                                            type="checkbox"
                                            checked={Boolean(values.preferences?.[key])}
                                            onChange={(event) =>
                                                update({
                                                    preferences: {
                                                        ...values.preferences,
                                                        [key]: event.target.checked,
                                                    },
                                                })
                                            }
                                        />
                                        <span>
                                            {label}
                                            <small>{hint}</small>
                                        </span>
                                    </label>
                                ))}

                                <div className="form-actions">
                                    <button type="submit" className="btn btn-primary" disabled={saving}>
                                        {saving ? "Saving…" : "Save changes"}
                                    </button>
                                </div>
                                {notice.text ? (
                                    <p className={"form-status" + (notice.error ? " is-error" : "")}>
                                        {notice.text}
                                    </p>
                                ) : null}
                            </form>
                        </article>

                        <article className="section-panel">
                            <h2>Password</h2>
                            <form onSubmit={savePassword}>
                                <div className="form-field">
                                    <label htmlFor="current-password">Current password</label>
                                    <input
                                        id="current-password"
                                        type="password"
                                        value={passwords.current}
                                        onChange={(event) =>
                                            setPasswords((prev) => ({ ...prev, current: event.target.value }))
                                        }
                                        required
                                    />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="new-password">New password</label>
                                    <input
                                        id="new-password"
                                        type="password"
                                        value={passwords.next}
                                        onChange={(event) =>
                                            setPasswords((prev) => ({ ...prev, next: event.target.value }))
                                        }
                                        minLength={8}
                                        required
                                    />
                                    <span className="field-hint">At least 8 characters.</span>
                                </div>
                                <div className="form-field">
                                    <label htmlFor="confirm-password">Confirm new password</label>
                                    <input
                                        id="confirm-password"
                                        type="password"
                                        value={passwords.confirm}
                                        onChange={(event) =>
                                            setPasswords((prev) => ({ ...prev, confirm: event.target.value }))
                                        }
                                        minLength={8}
                                        required
                                    />
                                </div>
                                <div className="form-actions">
                                    <button type="submit" className="btn">Update password</button>
                                </div>
                                {passwordNotice.text ? (
                                    <p className={"form-status" + (passwordNotice.error ? " is-error" : "")}>
                                        {passwordNotice.text}
                                    </p>
                                ) : null}
                            </form>
                        </article>
                    </div>
                ) : null}
            </div>
        </PortalLayout>
    );
}

export default Settings;
