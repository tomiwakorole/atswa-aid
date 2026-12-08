import { Link } from "react-router-dom";

export function PageHeader({ eyebrow, title, description, action }) {
    return (
        <header className="page-head">
            <div className="page-head-copy">
                {eyebrow ? <p className="page-eyebrow">{eyebrow}</p> : null}
                <h1>{title}</h1>
                {description ? <p className="page-description">{description}</p> : null}
            </div>
            {action}
        </header>
    );
}

export function StatRow({ items }) {
    return (
        <section className="stat-row" aria-label="Summary">
            {items.map((item) => (
                <article className="stat-card" key={item.label}>
                    <span className="stat-label">{item.label}</span>
                    <strong className="stat-value">{item.value}</strong>
                    {item.note ? <span className="stat-note">{item.note}</span> : null}
                </article>
            ))}
        </section>
    );
}

export function Loading({ rows = 3 }) {
    return (
        <div className="skeleton-stack" role="status" aria-label="Loading">
            {Array.from({ length: rows }).map((_, index) => (
                <div className="skeleton-row" key={index} />
            ))}
        </div>
    );
}

export function ErrorNote({ message, onRetry }) {
    return (
        <div className="error-note" role="alert">
            <p>{message}</p>
            {onRetry ? (
                <button type="button" className="btn btn-quiet" onClick={onRetry}>
                    Try again
                </button>
            ) : null}
        </div>
    );
}

export function EmptyState({ title, body, action }) {
    return (
        <div className="empty-state">
            <h3>{title}</h3>
            <p>{body}</p>
            {action}
        </div>
    );
}

export function BackLink({ to, children }) {
    return (
        <Link className="btn btn-quiet back-link" to={to}>
            {children}
        </Link>
    );
}

export function formatDate(value) {
    if (!value) return "Not available";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Not available";
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(date);
}

export function formatRelative(value) {
    if (!value) return "";
    const diff = Date.now() - new Date(value).getTime();
    const minutes = Math.round(diff / 60000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hr ago`;
    const days = Math.round(hours / 24);
    if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
    return formatDate(value);
}

export function formatDuration(seconds) {
    const total = Math.max(0, Math.round(seconds));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
