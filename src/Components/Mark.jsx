export default function Mark({ size = 36, title = "ATSWA AID" }) {
    return (
        <svg
            className="brand-mark"
            width={size}
            height={size}
            viewBox="0 0 40 40"
            role="img"
            aria-label={title}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.1"
        >
            <rect x="0.55" y="0.55" width="38.9" height="38.9" />
            <path d="M12.6 29.4 20 10.6l7.4 18.8" />
            <path d="M15.4 23.2h9.2" />
        </svg>
    );
}
