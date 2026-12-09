function EyeIcon({ open }) {
    return open ? (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
            <circle cx="12" cy="12" r="2.6" />
        </svg>
    ) : (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M3 3l18 18" />
            <path d="M10.6 6.2A9.7 9.7 0 0 1 12 6.1c6.4 0 10 5.9 10 5.9a17 17 0 0 1-3.4 4.1M6.3 7.9A17.6 17.6 0 0 0 2 12s3.6 6.5 10 6.5a10 10 0 0 0 4.1-.8" />
        </svg>
    );
}

export default EyeIcon;
