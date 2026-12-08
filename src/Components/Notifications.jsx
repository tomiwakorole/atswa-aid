import { useState } from "react";
import PortalLayout from "./PortalLayout";
import { PageHeader, StatRow, Loading, ErrorNote, EmptyState, formatRelative } from "./ui";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

function Notifications() {
    const { data, loading, error, reload } = useResource(() => api.notifications(), []);
    const [marking, setMarking] = useState(false);
    const [markError, setMarkError] = useState("");
    const notifications = data?.notifications ?? [];
    const unread = data?.unread ?? 0;

    const markAll = async () => {
        setMarking(true);
        setMarkError("");
        try {
            await api.markNotificationsRead();
            await reload();
        } catch (err) {
            setMarkError(err.message);
        } finally {
            setMarking(false);
        }
    };

    return (
        <PortalLayout>
            <div className="portal-section">
                <PageHeader
                    eyebrow="Portal updates"
                    title="Notifications"
                    description="Results, new materials and timetable changes, newest first."
                    action={
                        unread > 0 ? (
                            <button
                                type="button"
                                className="btn"
                                onClick={markAll}
                                disabled={marking}
                            >
                                {marking ? "Marking…" : `Mark all ${unread} as read`}
                            </button>
                        ) : null
                    }
                />

                {loading ? <Loading rows={3} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}
                {markError ? <ErrorNote message={markError} /> : null}

                {!loading && !error ? (
                    <>
                        <StatRow
                            items={[
                                { label: "Unread", value: String(unread) },
                                { label: "Total updates", value: String(notifications.length) },
                            ]}
                        />

                        {notifications.length === 0 ? (
                            <EmptyState
                                title="You are all caught up"
                                body="New results, materials and timetable changes will show up here."
                            />
                        ) : (
                            <section className="data-panel" aria-label="Notifications">
                                <div className="data-list">
                                    {notifications.map((item) => (
                                        <div className="data-item" key={item.id}>
                                            <div className="data-main">
                                                <strong>{item.title}</strong>
                                                <span>{item.body}</span>
                                                <span>
                                                    {formatRelative(item.created_at)} · {item.kind}
                                                </span>
                                            </div>
                                            <div className="data-side">
                                                <span className={"pill" + (item.is_read ? "" : " pill-warn")}>
                                                    {item.is_read ? "Read" : "New"}
                                                </span>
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

export default Notifications;
