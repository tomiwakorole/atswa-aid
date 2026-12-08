import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import { PageHeader, StatRow, Loading, ErrorNote, EmptyState } from "./ui";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

function Exams() {
    const navigate = useNavigate();
    const [starting, setStarting] = useState(null);
    const [startError, setStartError] = useState("");
    const { data, loading, error, reload } = useResource(() => api.assessments("exam"), []);
    const exams = data?.assessments ?? [];
    const taken = exams.filter((exam) => exam.taken > 0);
    const best = taken.length
        ? Math.max(...taken.map((exam) => exam.best ?? 0))
        : null;

    const begin = async (id) => {
        setStarting(id);
        setStartError("");
        try {
            const attempt = await api.startAttempt(id);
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
                    eyebrow="Timed mocks"
                    title="Mock exams"
                    description="A timed paper for each subject in the CBT format. The clock autosubmits, answers save as you go, and you can flag questions to return to."
                />

                {loading ? <Loading rows={3} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}
                {startError ? <ErrorNote message={startError} /> : null}

                {!loading && !error ? (
                    <>
                        <StatRow
                            items={[
                                { label: "Mocks available", value: String(exams.length) },
                                { label: "Papers taken", value: String(taken.length) },
                                { label: "Best score", value: best === null ? "—" : `${best}%` },
                            ]}
                        />

                        {exams.length === 0 ? (
                            <EmptyState
                                title="No mocks for your subjects"
                                body="Mock papers appear here for every subject you selected."
                            />
                        ) : (
                            <section className="data-panel" aria-label="Mock exams">
                                <div className="data-panel-head">
                                    <h2>Available papers</h2>
                                    <span className="data-panel-note">Autosaved while you write</span>
                                </div>
                                <div className="data-list">
                                    {exams.map((exam) => (
                                        <div className="data-item" key={exam.id}>
                                            <div className="data-main">
                                                <strong>{exam.title}</strong>
                                                <span>{exam.description}</span>
                                                <span>
                                                    {exam.subject} · {exam.questionCount} questions ·{" "}
                                                    {exam.timeLimitMinutes} minutes
                                                </span>
                                            </div>
                                            <div className="data-side">
                                                <span className={"pill" + (exam.best !== null ? " pill-ok" : "")}>
                                                    {exam.best !== null
                                                        ? `Best ${exam.best}%`
                                                        : exam.taken > 0
                                                            ? "Taken"
                                                            : "Not started"}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="btn btn-primary btn-small"
                                                    onClick={() => begin(exam.id)}
                                                    disabled={starting === exam.id}
                                                >
                                                    {starting === exam.id
                                                        ? "Starting…"
                                                        : exam.taken > 0
                                                            ? "Retake"
                                                            : "Start mock"}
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

export default Exams;
