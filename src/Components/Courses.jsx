import { Link } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import { PageHeader, StatRow, Loading, ErrorNote, EmptyState } from "./ui";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

function Courses() {
    const { data, loading, error, reload } = useResource(() => api.subjects(), []);
    const subjects = data?.subjects ?? [];
    const enrolled = subjects.filter((subject) => subject.enrolled);
    const average = enrolled.filter((subject) => subject.answered).length
        ? Math.round(
            enrolled
                .filter((subject) => subject.answered)
                .reduce((sum, subject) => sum + subject.percent, 0) /
            enrolled.filter((subject) => subject.answered).length
        )
        : null;

    return (
        <PortalLayout>
            <div className="portal-section">
                <PageHeader
                    eyebrow="Syllabus"
                    title="Subjects & topics"
                    description="Every subject you are writing, in syllabus order. Open a subject to read the notes for a topic and practise its questions."
                    action={
                        <Link className="btn" to="/onboarding">
                            Change subjects
                        </Link>
                    }
                />

                {loading ? <Loading rows={4} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}

                {!loading && !error ? (
                    <>
                        <StatRow
                            items={[
                                { label: "Subjects enrolled", value: String(enrolled.length) },
                                {
                                    label: "Topics available",
                                    value: String(enrolled.reduce((sum, item) => sum + item.topics, 0)),
                                },
                                {
                                    label: "Questions in bank",
                                    value: String(enrolled.reduce((sum, item) => sum + item.bank, 0)),
                                },
                                {
                                    label: "Average accuracy",
                                    value: average === null ? "—" : `${average}%`,
                                },
                            ]}
                        />

                        {enrolled.length === 0 ? (
                            <EmptyState
                                title="No subjects chosen"
                                body="Choose your level and the papers you are writing, and they will appear here."
                                action={
                                    <Link className="btn btn-primary" to="/onboarding">
                                        Choose subjects
                                    </Link>
                                }
                            />
                        ) : (
                            <section className="subject-grid" aria-label="Enrolled subjects">
                                {enrolled.map((subject) => (
                                    <Link className="subject-card" key={subject.code} to={`/courses/${subject.code}`}>
                                        <div className="subject-card-head">
                                            <span className="subject-code">{subject.code}</span>
                                            <span className="pill">{subject.level}</span>
                                        </div>
                                        <h2>{subject.title}</h2>
                                        <p>
                                            {subject.topics} topics · {subject.bank} questions ·{" "}
                                            {subject.answered} answered
                                        </p>
                                        <div className="meter">
                                            <span className="meter-fill" style={{ width: `${subject.percent}%` }} />
                                        </div>
                                        <div className="subject-card-foot">
                                            <span>
                                                {subject.answered ? `${subject.percent}% accuracy` : "Not started"}
                                            </span>
                                            <span className="subject-open">Open</span>
                                        </div>
                                    </Link>
                                ))}
                            </section>
                        )}
                    </>
                ) : null}
            </div>
        </PortalLayout>
    );
}

export default Courses;
