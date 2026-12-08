import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Mark from "./Mark";
import { Loading, ErrorNote } from "./ui";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import "../Styles/Onboarding.css";

function Onboarding() {
    const navigate = useNavigate();
    const { setUser } = useAuth();
    const [state, setState] = useState({ data: null, error: "", loading: true });
    const [step, setStep] = useState(1);
    const [level, setLevel] = useState("");
    const [subjects, setSubjects] = useState([]);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");

    useEffect(() => {
        let active = true;
        api.onboarding()
            .then((data) => {
                if (!active) return;
                setState({ data, error: "", loading: false });
                if (data.level) setLevel(data.level);
                if (data.subjects?.length) setSubjects(data.subjects);
                if (data.complete) setStep(2);
            })
            .catch((error) => {
                if (active) setState({ data: null, error: error.message, loading: false });
            });
        return () => {
            active = false;
        };
    }, []);

    const data = state.data;
    const levelSubjects = data?.syllabus?.find((group) => group.level === level)?.subjects ?? [];

    const toggleSubject = (code) => {
        setSubjects((prev) =>
            prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
        );
    };

    const chooseLevel = (value) => {
        setLevel(value);
        setSubjects([]);
    };

    const finish = async () => {
        setSaving(true);
        setSaveError("");
        try {
            const result = await api.saveOnboarding({ level, subjects });
            setUser(result.user);
            navigate("/dashboard", { replace: true });
        } catch (error) {
            setSaveError(error.message);
            setSaving(false);
        }
    };

    if (state.loading) {
        return (
            <div className="onboarding-page">
                <Loading rows={3} />
            </div>
        );
    }

    if (state.error) {
        return (
            <div className="onboarding-page">
                <ErrorNote message={state.error} />
            </div>
        );
    }

    return (
        <div className="onboarding-page">
            <div className="onboarding-shell">
                <header className="onboarding-head">
                    <div className="onboarding-brand">
                        <Mark size={34} />
                        <span>ATSWA AID</span>
                    </div>
                    <ol className="onboarding-steps" aria-label="Setup progress">
                        {["Level", "Subjects"].map((label, index) => (
                            <li
                                key={label}
                                className={
                                    "onboarding-step" +
                                    (step === index + 1 ? " is-current" : "") +
                                    (step > index + 1 ? " is-done" : "")
                                }
                            >
                                <span>{String(index + 1).padStart(2, "0")}</span>
                                {label}
                            </li>
                        ))}
                    </ol>
                </header>

                        {step === 1 ? (
                    <section className="onboarding-body">
                        <p className="page-eyebrow">Step one</p>
                        <h1>Which level are you writing?</h1>
                        <p className="onboarding-copy">
                            ATSWA runs in three parts. This portal covers ATS 1 and ATS 2
                            while the ATS 3 syllabus is confirmed.
                        </p>
                        <div className="level-grid">
                            {data.syllabus.map((group) => (
                                <button
                                    key={group.level}
                                    type="button"
                                    className={"level-card" + (level === group.level ? " is-chosen" : "")}
                                    onClick={() => chooseLevel(group.level)}
                                >
                                    <strong>{group.level}</strong>
                                    <span>{group.subjects.length} subjects</span>
                                    <small>
                                        {group.subjects.map((subject) => subject.title).join(", ")}
                                    </small>
                                </button>
                            ))}
                        </div>
                        <div className="onboarding-actions">
                            <button
                                type="button"
                                className="btn btn-primary"
                                disabled={!level}
                                onClick={() => setStep(2)}
                            >
                                Continue to subjects
                            </button>
                        </div>
                    </section>
                ) : null}

                {step === 2 ? (
                    <section className="onboarding-body">
                        <p className="page-eyebrow">Step two</p>
                        <h1>Which subjects are you writing?</h1>
                        <p className="onboarding-copy">
                            Pick every paper you plan to sit. You can change this later in
                            Settings.
                        </p>
                        <div className="subject-choice-list">
                            {levelSubjects.map((subject) => (
                                <label
                                    key={subject.code}
                                    className={
                                        "subject-choice" + (subjects.includes(subject.code) ? " is-chosen" : "")
                                    }
                                >
                                    <input
                                        type="checkbox"
                                        checked={subjects.includes(subject.code)}
                                        onChange={() => toggleSubject(subject.code)}
                                    />
                                    <span className="subject-choice-copy">
                                        <strong>{subject.title}</strong>
                                        <small>{subject.code} · {level}</small>
                                    </span>
                                </label>
                            ))}
                        </div>
                        <div className="onboarding-actions">
                            <button type="button" className="btn" onClick={() => setStep(1)}>
                                Back
                            </button>
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={finish}
                                disabled={saving || !subjects.length}
                            >
                                {saving ? "Saving…" : "Start studying"}
                            </button>
                        </div>
                    </section>
                ) : null}
            </div>
        </div>
    );
}

export default Onboarding;
