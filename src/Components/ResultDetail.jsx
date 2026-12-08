import { useState } from "react";
import { useParams } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import { PageHeader, StatRow, Loading, ErrorNote, BackLink, formatDate, formatDuration } from "./ui";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

function ReportForm({ questionId }) {
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState("");
    const [state, setState] = useState({ text: "", error: false });

    const send = async (event) => {
        event.preventDefault();
        try {
            await api.reportQuestion(questionId, reason);
            setState({ text: "Reported. The content team will review it.", error: false });
            setReason("");
            setOpen(false);
        } catch (error) {
            setState({ text: error.message, error: true });
        }
    };

    return (
        <div className="report-block">
            {open ? (
                <form className="report-form" onSubmit={send}>
                    <label htmlFor={`report-${questionId}`}>What is wrong with this question?</label>
                    <textarea
                        id={`report-${questionId}`}
                        rows={2}
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder="Wrong answer, typo, unclear wording…"
                    />
                    <div className="report-actions">
                        <button type="button" className="btn btn-small" onClick={() => setOpen(false)}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-small btn-primary" disabled={reason.trim().length < 5}>
                            Send report
                        </button>
                    </div>
                </form>
            ) : (
                <button type="button" className="report-trigger" onClick={() => setOpen(true)}>
                    Report a problem
                </button>
            )}
            {state.text ? (
                <p className={"form-status" + (state.error ? " is-error" : "")}>{state.text}</p>
            ) : null}
        </div>
    );
}

function ResultDetail() {
    const { attemptId } = useParams();
    const { data, loading, error, reload } = useResource(() => api.result(attemptId), [attemptId]);
    const review = data?.review ?? [];
    const correct = review.filter((item) => item.isCorrect).length;

    return (
        <PortalLayout>
            <div className="portal-section">
                <PageHeader
                    eyebrow={data ? `${data.kind === "exam" ? "Mock" : "Practice"} · marked ${formatDate(data.submittedAt)}` : "Marked paper"}
                    title={data ? `${data.percent}% · ${data.score} of ${data.total}` : "Result"}
                    description={
                        data
                            ? `${data.passed ? "Above" : "Below"} the 50% pass mark, in ${formatDuration(data.timeSpentSeconds)}. Every question is marked below, with the reasoning.`
                            : "Loading the marked paper."
                    }
                    action={<BackLink to="/results">All results</BackLink>}
                />

                {loading ? <Loading rows={4} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}

                {data ? (
                    <>
                        <StatRow
                            items={[
                                { label: "Score", value: `${data.percent}%` },
                                { label: "Correct", value: `${correct} of ${review.length}` },
                                { label: "Time taken", value: formatDuration(data.timeSpentSeconds) },
                                {
                                    label: "Verdict",
                                    value: data.passed ? "Pass" : "Below pass",
                                },
                            ]}
                        />

                        {data.breakdown.length > 0 ? (
                            <section className="data-panel" aria-label="Topic breakdown">
                                <div className="data-panel-head">
                                    <h2>By topic</h2>
                                    <span className="data-panel-note">Where the marks went</span>
                                </div>
                                <div style={{ paddingBottom: 8 }}>
                                    {data.breakdown.map((row) => (
                                        <div className="meter-row" key={row.topicId ?? row.topic}>
                                            <div className="meter-row-head">
                                                <span>{row.topic}</span>
                                                <strong>
                                                    {row.correct}/{row.answered}
                                                </strong>
                                            </div>
                                            <span className="meter">
                                                <span className="meter-fill" style={{ width: `${row.percent}%` }} />
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        ) : null}

                        {review.map((item, index) => (
                            <section className="question-card" key={item.id}>
                                <div className="question-head">
                                    <span className="question-number">
                                        Question {index + 1} · {item.isCorrect ? "Correct" : "Incorrect"}
                                    </span>
                                    {item.topic ? <span className="question-topic">{item.topic}</span> : null}
                                </div>
                                <h2>{item.prompt}</h2>
                                <div className="option-list">
                                    {item.options.map((option, optionIndex) => {
                                        const isCorrect = optionIndex === item.correctIndex;
                                        const isChosen = optionIndex === item.chosenIndex;
                                        const tone = isCorrect ? " is-correct" : isChosen ? " is-wrong" : "";
                                        return (
                                            <div className={"option" + tone} key={optionIndex}>
                                                <span className="option-mark" aria-hidden="true">
                                                    {isCorrect ? "✓" : isChosen ? "✕" : ""}
                                                </span>
                                                <span>
                                                    {option}
                                                    {isChosen ? " (your answer)" : ""}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                                {item.chosenIndex === -1 ? (
                                    <p className="data-panel-note" style={{ marginTop: 12 }}>
                                        You left this question unanswered.
                                    </p>
                                ) : null}
                                {item.explanation ? <p className="explanation">{item.explanation}</p> : null}
                                <ReportForm questionId={item.id} />
                            </section>
                        ))}
                    </>
                ) : null}
            </div>
        </PortalLayout>
    );
}

export default ResultDetail;
