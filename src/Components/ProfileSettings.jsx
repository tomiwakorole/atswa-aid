import { Link } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import { PageHeader, StatRow, Loading, ErrorNote } from "./ui";
import { useResource } from "../hooks/useResource";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

function formatMemberSince(value) {
    if (!value) return "Not available";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Not available";
    return new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(date);
}

function ProfileSettings() {
    const { user } = useAuth();
    const { data, loading, error, reload } = useResource(() => api.profile(), []);
    const profile = data?.user || user || {};
    const subjects = data?.subjects ?? [];
    const memberSince = formatMemberSince(profile.createdAt);

    return (
        <PortalLayout>
            <div className="portal-section">
                <PageHeader
                    eyebrow="Account profile"
                    title={profile.fullName || "Student account"}
                    description="Your identity, level and the papers you are writing. Change the level or subjects in setup."
                    action={
                        <Link className="btn" to="/onboarding">
                            Change level or subjects
                        </Link>
                    }
                />

                {loading ? <Loading rows={2} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}

                {data ? (
                    <>
                        <StatRow
                            items={[
                                { label: "Level", value: profile.level || "Not set" },
                                { label: "Student ID", value: profile.studentId },
                                { label: "Papers", value: String(subjects.length) },
                                { label: "Member since", value: memberSince },
                            ]}
                        />

                        <div className="section-panels">
                            <article className="section-panel">
                                <h2>Personal information</h2>
                                <div className="section-list">
                                    {[
                                        ["Full name", profile.fullName],
                                        ["Email address", profile.email],
                                        ["Username", profile.username],
                                        ["Phone number", profile.phone || "Not added"],
                                    ].map(([label, value]) => (
                                        <div className="section-list-item" key={label}>
                                            <div>
                                                <strong>{label}</strong>
                                                <span>{value}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </article>

                            <article className="section-panel">
                                <h2>Papers you are writing</h2>
                                <div className="section-list">
                                    {subjects.length === 0 ? (
                                        <p className="data-panel-note">No subjects chosen yet.</p>
                                    ) : (
                                        subjects.map((subject) => (
                                            <div className="section-list-item" key={subject.code}>
                                                <div>
                                                    <strong>{subject.title}</strong>
                                                    <span>{subject.code}</span>
                                                </div>
                                                <Link className="section-badge" to={`/courses/${subject.code}`}>
                                                    Open
                                                </Link>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </article>

                            <article className="section-panel">
                                <h2>Study record</h2>
                                <div className="section-list">
                                    <div className="section-list-item">
                                        <div>
                                            <strong>{data.stats.attempts} papers submitted</strong>
                                            <span>Practice sets and mocks marked so far</span>
                                        </div>
                                        <Link className="section-badge" to="/results">
                                            Results
                                        </Link>
                                    </div>
                                </div>
                            </article>
                        </div>
                    </>
                ) : null}
            </div>
        </PortalLayout>
    );
}

export default ProfileSettings;
