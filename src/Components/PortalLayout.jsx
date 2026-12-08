import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Mark from "./Mark";
import "../Styles/PortalLayout.css";

const navGroups = [
    {
        label: "Study",
        items: [
            { label: "Dashboard", path: "/dashboard" },
            { label: "Subjects & topics", path: "/courses" },
            { label: "Practice", path: "/practice" },
            { label: "Flashcards", path: "/flashcards" },
        ],
    },
    {
        label: "Assess",
        items: [
            { label: "Mock exams", path: "/exams" },
            { label: "Results", path: "/results" },
            { label: "Materials", path: "/materials" },
        ],
    },
    {
        label: "Account",
        items: [
            { label: "My profile", path: "/profile" },
            { label: "Notifications", path: "/notifications" },
            { label: "Settings", path: "/settings" },
        ],
    },
];

function getInitials(name) {
    if (!name) return "SA";
    return name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();
}

function PortalLayout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [unread, setUnread] = useState(0);
    const [query, setQuery] = useState("");
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const activeUser = user || { fullName: "Student account", studentId: "Pending ID" };
    const firstName = activeUser.fullName ? activeUser.fullName.split(" ")[0] : "Student";

    const closeSidebar = () => setSidebarOpen(false);

    useEffect(() => {
        let active = true;
        api.notifications()
            .then((data) => active && setUnread(data.unread))
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    const handleSearch = (event) => {
        event.preventDefault();
        const term = query.trim().toLowerCase();
        if (!term) return;
        if (term.includes("flash") || term.includes("card")) navigate("/flashcards");
        else if (term.includes("exam") || term.includes("mock")) navigate("/exams");
        else if (term.includes("result") || term.includes("score")) navigate("/results");
        else if (term.includes("material") || term.includes("note")) navigate("/materials");
        else if (term.includes("profile")) navigate("/profile");
        else navigate("/practice");
        setQuery("");
    };

    return (
        <div className="portal-shell">
            <aside className={"portal-sidebar " + (sidebarOpen ? "open" : "")}>
                <div className="sidebar-heading">
                    <Link className="sidebar-brand" to="/dashboard" onClick={closeSidebar}>
                        <Mark size={36} />
                        <span className="brand-copy">
                            <strong>ATSWA AID</strong>
                            <small>Student portal</small>
                        </span>
                    </Link>
                    <button
                        className="sidebar-close"
                        type="button"
                        onClick={closeSidebar}
                        aria-label="Close navigation"
                    >
                        Close
                    </button>
                </div>

                <nav className="portal-nav" aria-label="Portal navigation">
                    {navGroups.map((group) => (
                        <div className="sidebar-group" key={group.label}>
                            <p className="group-label">{group.label}</p>
                            <div className="group-links">
                                {group.items.map((item) => (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        end={item.path === "/dashboard"}
                                        onClick={closeSidebar}
                                        className={isActive =>
                                            "portal-nav-link" + (isActive ? " active" : "")
                                        }
                                    >
                                        <span className="nav-dot" aria-hidden="true" />
                                        <span>{item.label}</span>
                                    </NavLink>
                                ))}
                            </div>
                        </div>
                    ))}
                </nav>

                <div className="sidebar-account">
                    <span className="sidebar-avatar" aria-hidden="true">
                        {getInitials(activeUser.fullName)}
                    </span>
                    <span className="sidebar-account-copy">
                        <strong>{firstName}</strong>
                        <small>
                            {activeUser.level
                                ? `${activeUser.level} · ${activeUser.studentId}`
                                : activeUser.studentId}
                        </small>
                    </span>
                </div>
            </aside>

            {sidebarOpen && (
                <button
                    className="sidebar-scrim"
                    type="button"
                    aria-label="Close navigation"
                    onClick={closeSidebar}
                />
            )}

            <div className="portal-content">
                <header className="portal-header">
                    <button
                        className="mobile-menu"
                        type="button"
                        onClick={() => setSidebarOpen(true)}
                        aria-expanded={sidebarOpen}
                    >
                        Menu
                    </button>

                    <form className="portal-search" role="search" onSubmit={handleSearch}>
                        <input
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search exams, results, materials"
                            aria-label="Search the portal"
                        />
                    </form>

                    <div className="header-tools">
                        <Link className="header-link" to="/notifications">
                            Updates{unread ? <span className="header-badge">{unread}</span> : null}
                        </Link>
                        <span className="header-user">
                            <span className="header-avatar" aria-hidden="true">
                                {getInitials(activeUser.fullName)}
                            </span>
                            <span className="header-user-copy">
                                <strong>{firstName}</strong>
                                <small>{activeUser.level || activeUser.studentId}</small>
                            </span>
                        </span>
                        <button className="logout-button" type="button" onClick={handleLogout}>
                            Logout
                        </button>
                    </div>
                </header>

                <main className="portal-body">{children}</main>
            </div>
        </div>
    );
}

export default PortalLayout;
