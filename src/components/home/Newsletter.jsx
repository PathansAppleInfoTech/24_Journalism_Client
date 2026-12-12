import { useState } from 'react';
import { Check } from 'lucide-react';

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | error | done

  const submit = (event) => {
    event.preventDefault();

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setStatus('error');
      return;
    }

    // TODO: POST the email to your API here
    setStatus('done');
  };

  return (
    <section
      aria-labelledby="newsletter-heading"
      className="rounded-2xl bg-navy p-6 text-white"
    >
      <h2 id="newsletter-heading" className="font-serif text-xl font-bold !text-white">
        The morning briefing
      </h2>

      <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
        The day's top stories from 24 Journalism, in your inbox before breakfast.
      </p>

      {status === 'done' ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-white">
          <Check size={16} className="text-signal" />
          You're subscribed. Watch your inbox.
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-4 grid gap-2">
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>

          <input
            id="newsletter-email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (status === 'error') setStatus('idle');
            }}
            placeholder="you@example.com"
            aria-invalid={status === 'error'}
            className="w-full rounded-full bg-white px-4 py-2.5 text-sm text-ink outline-none placeholder:text-steel focus-visible:ring-2 focus-visible:ring-signal"
          />

          {status === 'error' && (
            <p role="alert" className="text-xs text-red-300">
              Enter a valid email address, like name@example.com.
            </p>
          )}

          <button
            type="submit"
            className="rounded-full bg-signal px-4 py-2.5 text-sm font-bold !text-white transition-colors hover:bg-signal-dark"
          >
            Subscribe
          </button>
        </form>
      )}
    </section>
  );
}