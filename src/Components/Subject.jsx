import { Link, useParams } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import { PageHeader, Loading, ErrorNote, BackLink } from "./ui";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

function Subject() {
    const { code } = useParams();
    const { data, loading, error, reload } = useResource(() => api.subject(code), [code]);
    const subject = data?.subject;
    const topics = data?.topics ?? [];

    return (
        <PortalLayout>
            <div className="portal-section">
                <PageHeader
                    eyebrow={subject ? `${subject.level} · ${subject.code}` : "Subject"}
                    title={subject ? subject.title : "Subject"}
                    description="Read the note for a topic, then practise its questions. Each topic shows your accuracy once you have answered questions in it."
                    action={<BackLink to="/courses">All subjects</BackLink>}
                />

                {loading ? <Loading rows={4} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}

                {data ? (
                    <section className="data-panel" aria-label="Topics">
                        <div className="data-panel-head">
                            <h2>Syllabus topics</h2>
                            <span className="data-panel-note">{topics.length} topics</span>
                        </div>
                        <div className="data-list">
                            {topics.map((topic) => (
                                <Link className="topic-link" key={topic.id} to={`/topics/${topic.id}`}>
                                    <span className="topic-index">{String(topic.position).padStart(2, "0")}</span>
                                    <span className="data-main">
                                        <strong>{topic.title}</strong>
                                        <span>
                                            {topic.bank} question{topic.bank === 1 ? "" : "s"}
                                            {topic.answered ? ` · ${topic.answered} answered` : ""}
                                        </span>
                                    </span>
                                    <span className="data-side">
                                        <span className={"pill" + (topic.percent === null ? "" : topic.percent >= 70 ? " pill-ok" : " pill-warn")}>
                                            {topic.percent === null ? "Not started" : `${topic.percent}%`}
                                        </span>
                                        <span className="topic-arrow" aria-hidden="true">→</span>
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </section>
                ) : null}
            </div>
        </PortalLayout>
    );
}

export default Subject;
