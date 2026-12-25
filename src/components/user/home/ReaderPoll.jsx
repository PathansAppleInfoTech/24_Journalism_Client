import { useState } from 'react';
import { Check, LoaderCircle } from 'lucide-react';

import SectionHead from '../common/SectionHead';
import usePublicReaderPoll from '../../../hooks/usePublicReaderPoll';

function getTextLength(value) {
  const text = String(value || '').trim().normalize('NFC');

  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter('ml', {
      granularity: 'grapheme',
    });

    return Array.from(segmenter.segment(text)).length;
  }

  return Array.from(text.replace(/\p{M}/gu, '')).length;
}

function getPollQuestionFontSize(question) {
  const length = getTextLength(question);

  if (length > 120) return '15px';
  if (length > 90) return '16px';
  if (length > 65) return '17px';

  return '18px';
}

function getPollOptionFontSize(option) {
  const length = getTextLength(option);

  if (length > 70) return '13px';
  if (length > 50) return '13.5px';
  if (length > 30) return '14px';

  return '15px';
}


export default function ReaderPoll() {
  const {
    poll,
    loading,
    voting,
    error,
    vote,
  } = usePublicReaderPoll();

  const [selectedOption, setSelectedOption] = useState(null);

  const handleVote = async (optionId) => {
    if (voting || poll?.has_voted) return;

    setSelectedOption(optionId);

    try {
      await vote(optionId);
    } catch {
      // The hook exposes the API error.
    } finally {
      setSelectedOption(null);
    }
  };

  if (loading && !poll) {
    return (
      <section aria-label="Reader poll">
        <SectionHead title="Reader poll" compact />

        <div className="space-y-3">
          <div className="h-6 w-4/5 animate-pulse rounded bg-fog" />
          <div className="h-10 animate-pulse rounded-full bg-fog" />
          <div className="h-10 animate-pulse rounded-full bg-fog" />
          <div className="h-10 animate-pulse rounded-full bg-fog" />
        </div>
      </section>
    );
  }

  if (!poll) return null;

  const options = poll.options || [];
  const total = Number(poll.total_votes || 0);
  const hasVoted = Boolean(poll.has_voted);

  return (
    <section aria-label="Reader poll">
      <SectionHead title="Reader poll" compact />

      <p
        style={{
          fontSize: getPollQuestionFontSize(poll.question),
        }}
        className="mb-4 font-serif font-semibold leading-[1.5] text-ink"
      >
        {poll.question}
      </p>

      <div className="grid gap-2 pt-2">
        {hasVoted ? (
          options.map((option) => {
            const percentage = Number(
              option.percentage ??
              (total
                ? (option.votes / total) * 100
                : 0)
            );

            const mine =
              Number(poll.voted_option_id) ===
              Number(option.id);

            return (
              <div
                key={option.id}
                className="relative overflow-hidden rounded-full bg-fog"
              >
                <div
                  className={`absolute inset-y-0 left-0 transition-[width] duration-700 ease-out ${mine ? 'bg-signal/25' : 'bg-slate-200'
                    }`}
                  style={{
                    width: `${Math.min(percentage, 100)}%`,
                  }}
                />

                <div className="relative flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span
                    className={`flex items-center gap-1.5 ${mine
                      ? 'font-bold text-ink'
                      : 'text-ink-2'
                      }`}
                  >
                    {mine && (
                      <Check
                        size={14}
                        className="text-signal"
                      />
                    )}

                    <span
                      style={{
                        fontSize: getPollOptionFontSize(option.label),
                      }}
                    >
                      {option.label}
                    </span>                  </span>

                  <span className="font-semibold tabular-nums text-ink">
                    {`${Number(percentage).toFixed(
                      percentage % 1 ? 1 : 0
                    )}%`}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => handleVote(option.id)}
              disabled={voting}
              className="flex min-h-10 items-center justify-between gap-3 rounded-full border border-line px-4 py-2.5 text-left text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white disabled:cursor-wait disabled:opacity-60"
            >
              <span
                style={{
                  fontSize: getPollOptionFontSize(option.label),
                }}
              >
                {option.label}
              </span>
              {selectedOption === option.id && voting && (
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                />
              )}
            </button>
          ))
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-2 text-xs font-medium text-red-600"
        >
          {error}
        </p>
      )}

      <p className="p-2 text-xs text-steel">
        {hasVoted
          ? `${total.toLocaleString('en-IN')} votes. Thanks for voting.`
          : 'Vote to see how other readers answered.'}
      </p>
    </section>
  );
}