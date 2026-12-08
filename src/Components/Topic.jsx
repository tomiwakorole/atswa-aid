import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import { PageHeader, Loading, ErrorNote, BackLink } from "./ui";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

function Topic() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data, loading, error, reload } = useResource(() => api.topic(id), [id]);
    const [starting, setStarting] = useState(null);
    const [startError, setStartError] = useState("");

    const begin = async (assessmentId) => {
        setStarting(assessmentId);
        setStartError("");
        try {
            const attempt = await api.startAttempt(assessmentId);
            navigate(`/practice/${attempt.attemptId}`);
        } catch (err) {
            setStartError(err.message);
            setStarting(null);
        }
    };

    const topic = data?.topic;
    const note = data?.note;

    return (
        <PortalLayout>
            <div className="portal-section">
                <PageHeader
                    eyebrow={topic ? `${topic.subject} · Topic ${topic.position}` : "Topic"}
                    title={topic ? topic.title : "Topic"}
                    description={note?.summary}
                    action={<BackLink to={topic ? `/courses/${topic.subjectCode}` : "/courses"}>Back to subject</BackLink>}
                />

                {loading ? <Loading rows={3} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}
                {startError ? <ErrorNote message={startError} /> : null}

                {data ? (
                    <div className="topic-layout">
                        <article className="note-panel">
                            {note?.body
                                ? note.body.split("\n").map((line, index) =>
                                    line ? (
                                        <p key={index} className={index > 0 && !line.includes(".") ? "note-heading" : ""}>
                                            {line}
                                        </p>
                                    ) : null
                                )
                                : <p>Notes for this topic are being written.</p>}
                        </article>

                        <aside className="topic-side">
                            <section className="side-panel">
                                <h2>Your accuracy</h2>
                                <p className="side-figure">
                                    {data.stats.percent === null ? "—" : `${data.stats.percent}%`}
                                </p>
                                <p className="data-panel-note">
                                    {data.stats.answered
                                        ? `${data.stats.answered} questions answered in this topic`
                                        : "No questions answered in this topic yet"}
                                </p>
                            </section>

                            <section className="side-panel">
                                <h2>Practise</h2>
                                {data.assessments.length === 0 ? (
                                    <p className="data-panel-note">Practice sets for this topic are being built.</p>
                                ) : (
                                    <div className="side-list">
                                        {data.assessments.map((set) => (
                                            <button
                                                key={set.id}
                                                type="button"
                                                className="side-action"
                                                onClick={() => begin(set.id)}
                                                disabled={starting === set.id}
                                            >
                                                <span>
                                                    <strong>{set.kind === "exam" ? "Timed mock" : "Practice"}</strong>
                                                    <small>
                                                        {set.questionCount} questions · {set.timeLimitMinutes} min
                                                    </small>
                                                </span>
                                                <span className="side-action-go">
                                                    {starting === set.id ? "…" : "→"}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </section>

                            <section className="side-panel">
                                <h2>Flashcards</h2>
                                <p className="data-panel-note">
                                    {data.flashcards.length} card{data.flashcards.length === 1 ? "" : "s"} for this topic
                                </p>
                                <div className="side-list">
                                    <button
                                        type="button"
                                        className="side-action"
                                        onClick={() => navigate(`/flashcards?subject=${topic.subjectCode}`)}
                                    >
                                        <span>
                                            <strong>Review the deck</strong>
                                            <small>Mark cards known or review again</small>
                                        </span>
                                        <span className="side-action-go">→</span>
                                    </button>
                                </div>
                            </section>
                        </aside>
                    </div>
                ) : null}
            </div>
        </PortalLayout>
    );
}

export default Topic;
