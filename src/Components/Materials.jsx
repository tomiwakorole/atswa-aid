import PortalLayout from "./PortalLayout";
import { PageHeader, StatRow, Loading, ErrorNote, EmptyState } from "./ui";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

function Materials() {
    const { data, loading, error, reload } = useResource(() => api.materials(), []);
    const materials = data?.materials ?? [];
    const kinds = [...new Set(materials.map((item) => item.kind))];

    return (
        <PortalLayout>
            <div className="portal-section">
                <PageHeader
                    eyebrow="Resource library"
                    title="Study materials"
                    description="Syllabus notes, lecture recordings, worked papers and past questions, grouped by subject."
                />

                {loading ? <Loading rows={3} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}

                {!loading && !error ? (
                    <>
                        <StatRow
                            items={[
                                { label: "Resources", value: String(materials.length) },
                                { label: "Formats", value: kinds.join(", ") || "None" },
                                {
                                    label: "Latest addition",
                                    value: materials.length ? materials[materials.length - 1].added_label : "None",
                                },
                            ]}
                        />

                        {materials.length === 0 ? (
                            <EmptyState
                                title="Nothing in the library yet"
                                body="Materials appear here as your tutors upload them."
                            />
                        ) : (
                            <section className="data-panel" aria-label="Study materials">
                                <div className="data-panel-head">
                                    <h2>All resources</h2>
                                    <span className="data-panel-note">Ask your tutor for a download link</span>
                                </div>
                                <div className="data-list">
                                    {materials.map((item) => (
                                        <div className="data-item" key={item.id}>
                                            <div className="data-main">
                                                <strong>{item.title}</strong>
                                                <span>{item.detail}</span>
                                                <span>
                                                    {item.subject || "All subjects"} · added {item.added_label}
                                                </span>
                                            </div>
                                            <div className="data-side">
                                                <span className="pill">{item.kind}</span>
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

export default Materials;
