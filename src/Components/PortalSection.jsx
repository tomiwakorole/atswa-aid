import { Link } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import "../Styles/PortalSection.css";

const pageDefinitions = {
    courses: {
        eyebrow: "Learning plan",
        title: "Subjects & courses",
        description: "Track every enrolled subject, current progress, and upcoming coursework in one place.",
        metrics: [["06", "Courses enrolled"], ["18", "Course credits"], ["76%", "Average completion"]],
        panels: [
            {
                title: "Current subjects",
                items: [
                    ["Financial Accounting", "ATS 1 · 12 lessons", "86%"],
                    ["Taxation", "ATS 1 · 9 lessons", "72%"],
                    ["Audit & Assurance", "ATS 1 · 11 lessons", "81%"],
                    ["Business Law", "ATS 1 · 8 lessons", "68%"],
                ],
            },
            {
                title: "Upcoming work",
                items: [
                    ["Taxation problem set", "Due Friday", "Todo"],
                    ["Audit case study", "Due next Monday", "Draft"],
                    ["Business law quiz", "Due in 12 days", "New"],
                ],
            },
        ],
    },
    exams: {
        eyebrow: "Assessment calendar",
        title: "Exams",
        description: "Review scheduled assessments, mock CBT sessions, and your recent exam readiness.",
        metrics: [["18d", "Next exam"], ["12", "Mock tests taken"], ["92%", "Best score"]],
        panels: [
            {
                title: "Upcoming assessments",
                items: [
                    ["ATS 1 terminal exam", "18 days · CBT hall", "Scheduled"],
                    ["Mock CBT - ATS 4", "Saturday · 9:00 AM", "Ready"],
                    ["Taxation revision quiz", "Friday · Online", "Open"],
                ],
            },
            {
                title: "Exam format",
                items: [
                    ["Objectives", "60 questions · 45 minutes", "CBT"],
                    ["Case study", "3 questions · 60 minutes", "Written"],
                    ["Practice mode", "Unlimited attempts", "Online"],
                ],
            },
        ],
    },
    practice: {
        eyebrow: "Active recall",
        title: "Questions & practice",
        description: "Choose a focused practice set, continue your streak, and review every answer.",
        metrics: [["486", "Questions solved"], ["89%", "Current accuracy"], ["14", "Day streak"]],
        panels: [
            {
                title: "Practice sets",
                items: [
                    ["Financial Accounting drill", "40 mixed questions", "86%"],
                    ["Taxation calculations", "25 numerical questions", "74%"],
                    ["Business Law principles", "30 objective questions", "81%"],
                ],
            },
            {
                title: "Recommended next",
                items: [
                    ["Audit sampling methods", "Weak area · 18 questions", "Review"],
                    ["Public sector accounting", "12 new questions", "Start"],
                    ["Quantitative analysis", "Timed practice · 20 minutes", "Timed"],
                ],
            },
        ],
    },
    results: {
        eyebrow: "Performance",
        title: "Results & analytics",
        description: "See score trends, subject strengths, and the areas that need attention next.",
        metrics: [["89%", "Overall score"], ["12th", "Current rank"], ["+7%", "Recent improvement"]],
        panels: [
            {
                title: "Recent results",
                items: [
                    ["Mock CBT - ATS 1", "Completed today", "92%"],
                    ["Quantitative Analysis", "Completed 3 days ago", "84%"],
                    ["Ethics & Governance", "Completed last week", "76%"],
                ],
            },
            {
                title: "Subject performance",
                items: [
                    ["Financial Accounting", "Strongest subject", "86%"],
                    ["Audit & Assurance", "Above target", "81%"],
                    ["Business Law", "Needs review", "68%"],
                ],
            },
        ],
    },
    materials: {
        eyebrow: "Resource library",
        title: "Study materials",
        description: "Open syllabus notes, lecture recordings, past questions, and saved collections.",
        metrics: [["42", "Available resources"], ["18", "Offline downloads"], ["09", "Saved items"]],
        panels: [
            {
                title: "Latest materials",
                items: [
                    ["ATS 1 syllabus handbook", "PDF · Updated this week", "New"],
                    ["Taxation lecture notes", "PDF · 42 pages", "Notes"],
                    ["Financial Accounting recordings", "Video · 6 lessons", "Video"],
                ],
            },
            {
                title: "Study collections",
                items: [
                    ["Exam revision pack", "14 saved resources", "Saved"],
                    ["Past questions 2021–2025", "320 questions", "Archive"],
                    ["Tutor explanations", "8 recordings", "Watch"],
                ],
            },
        ],
    },
    notifications: {
        eyebrow: "Portal updates",
        title: "Notifications",
        description: "Keep up with deadlines, new resources, results, and account announcements.",
        metrics: [["03", "Unread updates"], ["12", "This week"], ["02", "Announcements"]],
        panels: [
            {
                title: "Latest",
                items: [
                    ["Mock CBT result available", "Your score improved by 7%", "New"],
                    ["Taxation notes uploaded", "Study materials · 2 hours ago", "New"],
                    ["Exam timetable confirmed", "ATS 1 terminal · Yesterday", "Read"],
                ],
            },
            {
                title: "Earlier",
                items: [
                    ["Weekly study summary", "12.4 hours completed", "Report"],
                    ["New practice set", "Business Law · 30 questions", "Practice"],
                    ["Password reviewed", "Account security check passed", "Security"],
                ],
            },
        ],
    },
    settings: {
        eyebrow: "Account control",
        title: "Settings",
        description: "Review your identity, security status, communication preferences, and active session.",
        metrics: [["92%", "Profile complete"], ["Strong", "Security status"], ["01", "Active session"]],
        panels: [
            {
                title: "Account",
                items: [
                    ["Profile information", "Name, contact details, and student ID", "Open"],
                    ["Password & security", "Password changed 14 days ago", "Strong"],
                    ["Active session", "Current browser · Lagos, Nigeria", "Current"],
                ],
            },
            {
                title: "Preferences",
                items: [
                    ["Deadline reminders", "Email and portal notifications", "On"],
                    ["Results alerts", "Notify after every graded test", "On"],
                    ["Weekly progress report", "Delivered every Sunday", "On"],
                ],
            },
        ],
    },
};

function PortalSection({ pageKey, user, onLogout }) {
    const page = pageDefinitions[pageKey];

    return (
        <PortalLayout user={user} onLogout={onLogout}>
            <div className="portal-section">
                <header className="section-heading">
                    <div>
                        <p className="section-eyebrow">{page.eyebrow}</p>
                        <h1>{page.title}</h1>
                        <p>{page.description}</p>
                    </div>
                    <Link className="back-link" to="/dashboard">Back to dashboard</Link>
                </header>

                <section className="section-metrics" aria-label={page.title + " summary"}>
                    {page.metrics.map(([value, label]) => (
                        <article className="section-metric" key={label}>
                            <strong>{value}</strong>
                            <span>{label}</span>
                        </article>
                    ))}
                </section>

                <section className="section-panels">
                    {page.panels.map((panel) => (
                        <article className="section-panel" key={panel.title}>
                            <h2>{panel.title}</h2>
                            <div className="section-list">
                                {panel.items.map(([title, detail, badge]) => (
                                    <div className="section-list-item" key={title}>
                                        <div>
                                            <strong>{title}</strong>
                                            <span>{detail}</span>
                                        </div>
                                        <span className="section-badge">{badge}</span>
                                    </div>
                                ))}
                            </div>
                        </article>
                    ))}
                </section>
            </div>
        </PortalLayout>
    );
}

export default PortalSection;
