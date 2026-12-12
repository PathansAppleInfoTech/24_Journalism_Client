import { useState } from 'react';
import { Check } from 'lucide-react';
import SectionHead from '../common/SectionHead';

// DEMO DATA: replace `votes` with real numbers from your API.
const POLL = {
  id: 'coverage-2026-12',
  question: 'Which topic should we cover more?',
  options: [
    { id: 'politics', label: 'Politics', votes: 184 },
    { id: 'business', label: 'Business', votes: 126 },
    { id: 'sports', label: 'Sports', votes: 241 },
    { id: 'tech', label: 'Technology', votes: 98 },
  ],
};

const storageKey = (id) => `24j:poll:${id}`;

export default function ReaderPoll({ poll = POLL }) {
  const [choice, setChoice] = useState(() => {
    try {
      return window.localStorage.getItem(storageKey(poll.id));
    } catch {
      return null;
    }
  });
  const [reveal, setReveal] = useState(Boolean(choice));

  const vote = (id) => {
    setChoice(id);
    try {
      window.localStorage.setItem(storageKey(poll.id), id);
    } catch {
      /* ignore */
    }
    // TODO: send the vote to your API here
    window.setTimeout(() => setReveal(true), 40);
  };

  const results = poll.options.map((option) => ({
    ...option,
    votes: option.votes + (option.id === choice ? 1 : 0),
  }));
  const total = results.reduce((sum, option) => sum + option.votes, 0);

  return (
    <section aria-label="Reader poll">
      <SectionHead title="Reader poll" compact />

      <p className="mb-4  font-serif text-lg font-semibold leading-snug text-ink">
        {poll.question}
      </p>

      <div className="grid gap-2 pt-2">
        {choice
          ? results.map((option) => {
              const percent = total ? Math.round((option.votes / total) * 100) : 0;
              const mine = option.id === choice;

              return (
                <div
                  key={option.id}
                  className="relative overflow-hidden rounded-full bg-fog"
                >
                  <div
                    className={`absolute inset-y-0 left-0 transition-[width] duration-700 ease-out ${
                      mine ? 'bg-signal/25' : 'bg-slate-200'
                    }`}
                    style={{ width: reveal ? `${percent}%` : '0%' }}
                  />
                  <div className="relative flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <span className={`flex items-center gap-1.5 ${mine ? 'font-bold text-ink' : 'text-ink-2'}`}>
                      {mine && <Check size={14} className="text-signal" />}
                      {option.label}
                    </span>
                    <span className="font-semibold tabular-nums text-ink">{percent}%</span>
                  </div>
                </div>
              );
            })
          : poll.options.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => vote(option.id)}
                className="rounded-full border border-line px-4 py-2.5 text-left text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:!text-white"
              >
                {option.label}
              </button>
            ))}
      </div>

      <p className="p-2 text-xs text-steel">
        {choice
          ? `${total.toLocaleString('en-IN')} votes. Thanks for voting.`
          : 'Vote to see how other readers answered.'}
      </p>
    </section>
  );
}