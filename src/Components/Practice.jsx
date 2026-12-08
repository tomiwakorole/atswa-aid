import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import { PageHeader, StatRow, Loading, ErrorNote, EmptyState } from "./ui";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

const modes = [
    {
        key: "weak",
        title: "Weak areas",
        copy: "Questions from the five topics you score lowest on.",
    },
    {
        key: "wrong",
        title: "Wrong-answer review",
        copy: "Questions you got wrong and have not since answered correctly.",
    },
];

function Practice() {
    const navigate = useNavigate();
    const [starting, setStarting] = useState(null);
    const [startError, setStartError] = useState("");
    const { data, loading, error, reload } = useResource(() => api.assessments("practice"), []);
    const sets = data?.assessments ?? [];

    const launch = async (key, assessmentId) => {
        setStarting(key);
        setStartError("");
        try {
            const attempt = assessmentId
                ? await api.startAttempt(assessmentId)
                : await api.startPractice(key, 10);
            navigate(`/practice/${attempt.attemptId}`);
        } catch (err) {
            setStartError(err.message);
            setStarting(null);
        }
    };

    return (
        <PortalLayout>
            <div className="portal-section">
                <PageHeader
                    eyebrow="Questions & practice"
                    title="Practice"
                    description="Short sets of ten to twenty questions. Answers are marked as you submit, with an explanation for each, and every miss comes back in the wrong-answer review."
                />

                {loading ? <Loading rows={3} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}
                {startError ? <ErrorNote message={startError} /> : null}

                {!loading && !error ? (
                    <>
                        <section className="mode-grid" aria-label="Practice from your history">
                            {modes.map((mode) => (
                                <article className="mode-card" key={mode.key}>
                                    <h2>{mode.title}</h2>
                                    <p>{mode.copy}</p>
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-small"
                                        onClick={() => launch(mode.key)}
                                        disabled={starting === mode.key}
                                    >
                                        {starting === mode.key ? "Building…" : "Start set"}
                                    </button>
                                </article>
                            ))}
                        </section>

                        <StatRow
                            items={[
                                { label: "Practice sets", value: String(sets.length) },
                                {
                                    label: "Sets attempted",
                                    value: String(sets.filter((set) => set.taken > 0).length),
                                },
                            ]}
                        />

                        {sets.length === 0 ? (
                            <EmptyState
                                title="No practice sets yet"
                                body="Sets are built from the question bank for your subjects."
                            />
                        ) : (
                            <section className="data-panel" aria-label="Practice sets">
                                <div className="data-panel-head">
                                    <h2>By subject and topic</h2>
                                    <span className="data-panel-note">Duplicate attempts resume</span>
                                </div>
                                <div className="data-list">
                                    {sets.map((set) => (
                                        <div className="data-item" key={set.id}>
                                            <div className="data-main">
                                                <strong>{set.title}</strong>
                                                <span>{set.description}</span>
                                                <span>
                                                    {set.subject}
                                                    {set.topic ? ` · ${set.topic}` : ""} · {set.questionCount} questions ·{" "}
                                                    {set.timeLimitMinutes} min
                                                </span>
                                            </div>
                                            <div className="data-side">
                                                <span className={"pill" + (set.taken > 0 ? " pill-ok" : "")}>
                                                    {set.best !== null ? `Best ${set.best}%` : "New"}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="btn btn-small"
                                                    onClick={() => launch(`set-${set.id}`, set.id)}
                                                    disabled={starting === `set-${set.id}`}
                                                >
                                                    {starting === `set-${set.id}`
                                                        ? "Starting…"
                                                        : set.taken > 0
                                                            ? "Practise again"
                                                            : "Start"}
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}
                    </>
                ) : null}
            </div>
        </PortalLayout>
    );
}

export default Practice;
