import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import { Loading, ErrorNote, formatDuration } from "./ui";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

function AttemptRunner() {
    const { attemptId } = useParams();
    const navigate = useNavigate();
    const [state, setState] = useState({ data: null, error: "", loading: true });
    const [answers, setAnswers] = useState({});
    const [flagged, setFlagged] = useState([]);
    const [remaining, setRemaining] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [saveState, setSaveState] = useState("saved");
    const submitRef = useRef(null);
    const submittedRef = useRef(false);

    useEffect(() => {
        let active = true;
        api.attempt(attemptId)
            .then((data) => {
                if (!active) return;
                setState({ data, error: "", loading: false });
                setAnswers(
                    Object.fromEntries(
                        Object.entries(data.answers || {}).map(([key, value]) => [Number(key), value])
                    )
                );
                setFlagged(data.flagged || []);
            })
            .catch((error) => {
                if (active) setState({ data: null, error: error.message, loading: false });
            });
        return () => {
            active = false;
        };
    }, [attemptId]);

    const limitSeconds = useMemo(
        () => (state.data?.timeLimitMinutes ? state.data.timeLimitMinutes * 60 : null),
        [state.data]
    );

    const submit = useCallback(async (auto = false) => {
        if (submittedRef.current) return;
        submittedRef.current = true;
        setSubmitting(true);
        setSubmitError("");
        try {
            await api.submitAttempt(attemptId, answers);
            navigate(`/results/${attemptId}`, { replace: true });
        } catch (error) {
            submittedRef.current = false;
            setSubmitError(auto ? `${error.message} Your time ran out.` : error.message);
            setSubmitting(false);
        }
    }, [answers, attemptId, navigate]);

    useEffect(() => {
        submitRef.current = submit;
    }, [submit]);

    useEffect(() => {
        if (!state.data || !limitSeconds) return undefined;
        const started = new Date(state.data.startedAt).getTime();
        const tick = () => {
            const left = Math.max(0, Math.round((started + limitSeconds * 1000 - Date.now()) / 1000));
            setRemaining(left);
            if (left === 0) submitRef.current?.(true);
        };
        tick();
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [state.data, limitSeconds]);

    /* Autosave answers and flags so a dropped connection loses nothing. */
    useEffect(() => {
        if (!state.data) return undefined;
        setSaveState("pending");
        const handle = setTimeout(() => {
            api.saveAttempt(attemptId, { answers, flagged })
                .then(() => setSaveState("saved"))
                .catch(() => setSaveState("offline"));
        }, 700);
        return () => clearTimeout(handle);
    }, [answers, flagged, attemptId, state.data]);

    if (state.loading) {
        return (
            <PortalLayout>
                <div className="attempt-shell">
                    <Loading rows={4} />
                </div>
            </PortalLayout>
        );
    }

    if (state.error) {
        return (
            <PortalLayout>
                <div className="attempt-shell">
                    <ErrorNote message={state.error} />
                    <div style={{ marginTop: 16 }}>
                        <button type="button" className="btn" onClick={() => navigate("/practice")}>
                            Back to practice
                        </button>
                    </div>
                </div>
            </PortalLayout>
        );
    }

    const { questions, title, mode } = state.data;
    const answered = Object.keys(answers).length;

    const toggleFlag = (id) => {
        setFlagged((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    };

    const jumpTo = (id) => {
        document.getElementById(`question-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    };

    return (
        <PortalLayout>
            <div className="attempt-shell">
                <div className="attempt-bar">
                    <div>
                        <h1>{title}</h1>
                        <p>
                            {mode === "exam" ? "Timed mock" : "Practice"} · {answered} of {questions.length} answered
                            {flagged.length ? ` · ${flagged.length} flagged` : ""} ·{" "}
                            {saveState === "saved"
                                ? "Saved"
                                : saveState === "offline"
                                    ? "Not saved, retrying"
                                    : "Saving…"}
                        </p>
                    </div>
                    {remaining !== null ? (
                        <span className={"timer" + (remaining <= 60 ? " is-low" : "")} role="timer">
                            {formatDuration(remaining)}
                        </span>
                    ) : null}
                </div>

                <nav className="question-map" aria-label="Question navigation">
                    {questions.map((question, index) => {
                        const isAnswered = answers[question.id] !== undefined;
                        const isFlagged = flagged.includes(question.id);
                        return (
                            <button
                                key={question.id}
                                type="button"
                                className={
                                    "map-dot" +
                                    (isAnswered ? " is-answered" : "") +
                                    (isFlagged ? " is-flagged" : "")
                                }
                                onClick={() => jumpTo(question.id)}
                                aria-label={`Question ${index + 1}${isAnswered ? ", answered" : ""}${isFlagged ? ", flagged" : ""}`}
                            >
                                {index + 1}
                            </button>
                        );
                    })}
                </nav>

                {questions.map((question, index) => (
                    <section className="question-card" id={`question-${question.id}`} key={question.id}>
                        <div className="question-head">
                            <span className="question-number">Question {index + 1}</span>
                            <button
                                type="button"
                                className={"flag-button" + (flagged.includes(question.id) ? " is-on" : "")}
                                onClick={() => toggleFlag(question.id)}
                                aria-pressed={flagged.includes(question.id)}
                            >
                                {flagged.includes(question.id) ? "Flagged" : "Flag for review"}
                            </button>
                        </div>
                        <h2>{question.prompt}</h2>
                        <div className="option-list">
                            {question.options.map((option, optionIndex) => {
                                const chosen = answers[question.id] === optionIndex;
                                return (
                                    <label className={"option" + (chosen ? " is-chosen" : "")} key={optionIndex}>
                                        <input
                                            type="radio"
                                            name={`question-${question.id}`}
                                            checked={chosen}
                                            onChange={() =>
                                                setAnswers((prev) => ({
                                                    ...prev,
                                                    [question.id]: optionIndex,
                                                }))
                                            }
                                        />
                                        <span>{option}</span>
                                    </label>
                                );
                            })}
                        </div>
                    </section>
                ))}

                {submitError ? <ErrorNote message={submitError} /> : null}

                <div className="attempt-submit">
                    <p>
                        {answered < questions.length
                            ? `${questions.length - answered} question${questions.length - answered === 1 ? "" : "s"} still unanswered. Unanswered questions are marked wrong.`
                            : "All questions answered. You can submit when ready."}
                    </p>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => submit(false)}
                        disabled={submitting}
                    >
                        {submitting ? "Marking…" : "Submit paper"}
                    </button>
                </div>
            </div>
        </PortalLayout>
    );
}

export default AttemptRunner;
