import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PortalLayout from "./PortalLayout";
import { PageHeader, Loading, ErrorNote, EmptyState } from "./ui";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import "../Styles/PortalSection.css";
import "../Styles/PortalData.css";

function Flashcards() {
    const [params] = useSearchParams();
    const subject = params.get("subject") || "";
    const { data, loading, error, reload } = useResource(
        () => api.flashcards(subject || undefined),
        [subject]
    );
    const cards = useMemo(() => data?.cards ?? [], [data]);
    const [index, setIndex] = useState(0);
    const [revealed, setRevealed] = useState(false);
    const [marking, setMarking] = useState(false);
    const [markError, setMarkError] = useState("");
    const [tally, setTally] = useState({ known: 0, again: 0 });

    const card = cards[index];
    const finished = cards.length > 0 && index >= cards.length;

    const advance = async (known) => {
        if (!card) return;
        setMarking(true);
        setMarkError("");
        try {
            await api.reviewFlashcard(card.id, known);
            setTally((prev) => ({
                known: prev.known + (known ? 1 : 0),
                again: prev.again + (known ? 0 : 1),
            }));
            setIndex((prev) => prev + 1);
            setRevealed(false);
        } catch (err) {
            setMarkError(err.message);
        } finally {
            setMarking(false);
        }
    };

    const restart = () => {
        setIndex(0);
        setRevealed(false);
        setTally({ known: 0, again: 0 });
        reload();
    };

    return (
        <PortalLayout>
            <div className="portal-section">
                <PageHeader
                    eyebrow="Recall"
                    title="Flashcards"
                    description="One card at a time. Say the answer in your head, reveal it, then mark it known or review again. Known cards come back in a week, missed cards tomorrow."
                />

                {loading ? <Loading rows={2} /> : null}
                {error ? <ErrorNote message={error} onRetry={reload} /> : null}
                {markError ? <ErrorNote message={markError} /> : null}

                {!loading && !error && cards.length === 0 ? (
                    <EmptyState
                        title="No cards for this subject"
                        body="Choose a subject from your syllabus and open a topic to see its cards."
                    />
                ) : null}

                {card && !finished ? (
                    <div className="deck">
                        <div className="deck-meta">
                            <span>
                                Card {index + 1} of {cards.length}
                            </span>
                            <span>{card.subject} · {card.topic}</span>
                        </div>
                        <div className="deck-card" aria-live="polite">
                            <p className="deck-prompt">{card.front}</p>
                            {revealed ? (
                                <p className="deck-answer">{card.back}</p>
                            ) : (
                                <p className="deck-hint">Say the answer, then reveal.</p>
                            )}
                        </div>
                        <div className="deck-actions">
                            {revealed ? (
                                <>
                                    <button
                                        type="button"
                                        className="btn"
                                        onClick={() => advance(false)}
                                        disabled={marking}
                                    >
                                        Review again
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-primary"
                                        onClick={() => advance(true)}
                                        disabled={marking}
                                    >
                                        Known
                                    </button>
                                </>
                            ) : (
                                <button type="button" className="btn btn-primary" onClick={() => setRevealed(true)}>
                                    Reveal answer
                                </button>
                            )}
                        </div>
                        <div className="deck-progress">
                            <span className="meter">
                                <span
                                    className="meter-fill"
                                    style={{ width: `${(index / cards.length) * 100}%` }}
                                />
                            </span>
                            <span>
                                {tally.known} known · {tally.again} to review
                            </span>
                        </div>
                    </div>
                ) : null}

                {finished ? (
                    <div className="deck deck-done">
                        <p className="page-eyebrow">Deck complete</p>
                        <h2>
                            {tally.known} known, {tally.again} to review
                        </h2>
                        <p className="data-panel-note">
                            Missed cards return tomorrow, known cards in a week.
                        </p>
                        <button type="button" className="btn btn-primary" onClick={restart}>
                            Go through again
                        </button>
                    </div>
                ) : null}
            </div>
        </PortalLayout>
    );
}

export default Flashcards;
