import { Link } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import { PageHeader, StatRow, Loading, ErrorNote, EmptyState, formatDate } from "./ui";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

function Results() {
    const { data, loading, error, reload } = useResource(() => api.results(), []);
    const attempts = data?.attempts ?? [];
    const performance = data?.performance ?? [];
    const average = attempts.length
        ? Math.round(attempts.reduce((sum, item) => sum + item.percent, 0) / attempts.length)
        : null;
    const best = attempts.length ? Math.max(...attempts.map((item) => item.percent)) : null;

    return (
        <PortalLayout>
            <div className="portal-section">
                <PageHeader
                    eyebrow="Performance"
                    title="Results & analytics"
                    description="Every submitted attempt, newest first. Open one to see each question, what you chose, and why the answer is right."
                />

                {loading ? <Loading rows={3} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}

                {!loading && !error ? (
                    <>
                        <StatRow
                            items={[
                                { label: "Attempts submitted", value: String(attempts.length) },
                                { label: "Average score", value: average === null ? "None yet" : `${average}%` },
                                { label: "Best score", value: best === null ? "None yet" : `${best}%` },
                            ]}
                        />

                        {attempts.length === 0 ? (
                            <EmptyState
                                title="No results yet"
                                body="Submit an exam or practice set and the marked paper will appear here with a full breakdown."
                                action={
                                    <Link className="btn btn-primary" to="/practice">
                                        Start a practice set
                                    </Link>
                                }
                            />
                        ) : (
                            <>
                                <section className="data-panel" aria-label="Recent results">
                                    <div className="data-panel-head">
                                        <h2>Submitted attempts</h2>
                                        <span className="data-panel-note">
                                            {attempts.length} result{attempts.length === 1 ? "" : "s"}
                                        </span>
                                    </div>
                                    <div className="data-list">
                                        {attempts.map((attempt) => (
                                            <div className="data-item" key={attempt.id}>
                                                <div className="data-main">
                                                    <strong>{attempt.title}</strong>
                                                    <span>
                                                        {attempt.subject} · {formatDate(attempt.submittedAt)} ·{" "}
                                                        {attempt.minutes} min
                                                    </span>
                                                </div>
                                                <div className="data-side">
                                                    <span className={"pill" + (attempt.percent >= 70 ? " pill-ok" : " pill-warn")}>
                                                        {attempt.percent >= 70 ? "Above target" : "Needs review"}
                                                    </span>
                                                    <span className="data-value">
                                                        {attempt.score}/{attempt.total} · {attempt.percent}%
                                                    </span>
                                                    <Link className="btn btn-small" to={`/results/${attempt.id}`}>
                                                        Review
                                                    </Link>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>

                                {performance.length > 0 ? (
                                    <section className="data-panel" aria-label="Topic performance">
                                        <div className="data-panel-head">
                                            <h2>Accuracy by topic</h2>
                                            <span className="data-panel-note">Across every marked answer</span>
                                        </div>
                                        <div style={{ paddingBottom: 10 }}>
                                            {performance.map((row) => (
                                                <div className="meter-row" key={row.id}>
                                                    <div className="meter-row-head">
                                                        <span>
                                                            {row.title}
                                                            <span className="topic-subject"> · {row.subject}</span>
                                                        </span>
                                                        <strong>{row.percent}%</strong>
                                                    </div>
                                                    <span className="meter">
                                                        <span
                                                            className="meter-fill"
                                                            style={{ width: `${row.percent}%` }}
                                                        />
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                ) : null}

                                {data.weakest?.length > 0 ? (
                                    <section className="data-panel" aria-label="Revision list">
                                        <div className="data-panel-head">
                                            <h2>Revise next</h2>
                                            <span className="data-panel-note">Lowest-scoring topics</span>
                                        </div>
                                        <div className="data-list">
                                            {data.weakest.map((row) => (
                                                <div className="data-item" key={`weak-${row.id}`}>
                                                    <div className="data-main">
                                                        <strong>{row.title}</strong>
                                                        <span>{row.subject} · {row.answered} answered</span>
                                                    </div>
                                                    <div className="data-side">
                                                        <span className="pill pill-warn">{row.percent}%</span>
                                                        <Link className="btn btn-small" to={`/topics/${row.id}`}>
                                                            Open note
                                                        </Link>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                ) : null}
                            </>
                        )}
                    </>
                ) : null}
            </div>
        </PortalLayout>
    );
}

export default Results;
