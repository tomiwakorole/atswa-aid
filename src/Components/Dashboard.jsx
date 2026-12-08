import { Link } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import { PageHeader, StatRow, Loading, ErrorNote, EmptyState } from "./ui";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import "../Styles/Dashboard.css";

function Dashboard() {
    const { data, loading, error, reload } = useResource(() => api.dashboard(), []);
    const stats = data?.stats;

    return (
        <PortalLayout>
            <div className="dashboard-content">
                <PageHeader
                    eyebrow="Your study plan"
                    title="Dashboard"
                    description="Practice, mocks and weak topics for the papers you are writing, all in one place."
                    action={
                        <Link className="btn" to="/practice">
                            Start practice
                        </Link>
                    }
                />

                {loading ? <Loading rows={3} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}

                {data ? (
                    <>
                        <StatRow
                            items={[
                                {
                                    label: "Topics covered",
                                    value: String(stats.topicsAnswered),
                                    note: `${stats.courses} subjects enrolled`,
                                },
                                {
                                    label: "Readiness",
                                    value: stats.readiness === null ? "—" : `${stats.readiness}%`,
                                    note: `${stats.mocks} mock${stats.mocks === 1 ? "" : "s"} graded`,
                                },
                                {
                                    label: "Practice accuracy",
                                    value: stats.practiceScore === null ? "—" : `${stats.practiceScore}%`,
                                    note: `${stats.attempts} attempt${stats.attempts === 1 ? "" : "s"}`,
                                },
                                {
                                    label: "Study time",
                                    value: `${stats.studyHours}h`,
                                    note: `${stats.streak} day streak`,
                                },
                            ]}
                        />

                        <div className="dashboard-columns">
                            <section className="dashboard-block">
                                <header className="block-head">
                                    <div>
                                        <p className="page-eyebrow">Focus now</p>
                                        <h2>Weakest topics</h2>
                                    </div>
                                    <Link className="text-link" to="/results">
                                        Full breakdown
                                    </Link>
                                </header>

                                {data.weakest.length === 0 ? (
                                    <EmptyState
                                        title="No topic data yet"
                                        body="Answer a practice set and the topics you find hardest will show up here."
                                        action={
                                            <Link className="btn btn-primary" to="/practice">
                                                Start a practice set
                                            </Link>
                                        }
                                    />
                                ) : (
                                    <div className="block-list">
                                        {data.weakest.map((topic) => (
                                            <Link className="topic-row" key={topic.id} to={`/topics/${topic.id}`}>
                                                <span className="topic-row-copy">
                                                    <strong>{topic.title}</strong>
                                                    <small>{topic.subject}</small>
                                                </span>
                                                <span className="topic-row-meter">
                                                    <span className="meter">
                                                        <span
                                                            className="meter-fill"
                                                            style={{ width: `${topic.percent}%` }}
                                                        />
                                                    </span>
                                                    <b>{topic.percent}%</b>
                                                </span>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </section>

                            <section className="dashboard-block">
                                <header className="block-head">
                                    <div>
                                        <p className="page-eyebrow">Next up</p>
                                        <h2>Mock papers</h2>
                                    </div>
                                    <Link className="text-link" to="/exams">
                                        All mocks
                                    </Link>
                                </header>

                                {data.next.length === 0 ? (
                                    <EmptyState
                                        title="Every mock taken"
                                        body="You have sat every mock for your subjects. Retake one from the mocks page."
                                        action={
                                            <Link className="btn" to="/exams">
                                                Open mocks
                                            </Link>
                                        }
                                    />
                                ) : (
                                    <div className="block-list">
                                        {data.next.map((exam) => (
                                            <Link className="mock-row" key={exam.id} to="/exams">
                                                <span className="mock-row-copy">
                                                    <strong>{exam.title}</strong>
                                                    <small>
                                                        {exam.subject} · {exam.questionCount} questions ·{" "}
                                                        {exam.timeLimitMinutes} min
                                                    </small>
                                                </span>
                                                <span className="mock-row-cta">Sit</span>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </div>

                        <div className="dashboard-columns">
                            <section className="dashboard-block">
                                <header className="block-head">
                                    <div>
                                        <p className="page-eyebrow">Accuracy by subject</p>
                                        <h2>Where you stand</h2>
                                    </div>
                                    <Link className="text-link" to="/courses">
                                        Subjects
                                    </Link>
                                </header>
                                <div className="block-list">
                                    {data.progress.map((row) => (
                                        <div className="meter-row" key={row.code}>
                                            <div className="meter-row-head">
                                                <span>{row.subject}</span>
                                                <strong>{row.answered ? `${row.percent}%` : "Not started"}</strong>
                                            </div>
                                            <span className="meter">
                                                <span className="meter-fill" style={{ width: `${row.percent}%` }} />
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section className="dashboard-block">
                                <header className="block-head">
                                    <div>
                                        <p className="page-eyebrow">Recently marked</p>
                                        <h2>Last results</h2>
                                    </div>
                                    <Link className="text-link" to="/results">
                                        All results
                                    </Link>
                                </header>

                                {data.recent.length === 0 ? (
                                    <EmptyState
                                        title="Nothing marked yet"
                                        body="Your first marked paper will appear here with a topic breakdown."
                                    />
                                ) : (
                                    <div className="block-list">
                                        {data.recent.map((row) => (
                                            <Link className="result-row" key={row.id} to={`/results/${row.id}`}>
                                                <span className="result-row-copy">
                                                    <strong>{row.title}</strong>
                                                    <small>{row.subject}</small>
                                                </span>
                                                <b>{row.percent}%</b>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </div>
                    </>
                ) : null}
            </div>
        </PortalLayout>
    );
}

export default Dashboard;
