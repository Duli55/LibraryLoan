import { useState, type FormEvent } from 'react';
import { useRouter } from '../../lib/router';
import { useStore } from '../../lib/store';

type FeedbackType = 'feedback' | 'bug' | 'question';

const FAQS = [
  {
    q: 'How do I borrow a book?',
    a: 'Browse the catalogue, select your preferred book, check its availability, and click Borrow. Open My Loans to confirm it has been added (maximum of 5 active loans per member).',
  },
  {
    q: 'How do I renew a borrowed book?',
    a: 'Go to My Loans, locate the book you wish to renew, and click Renew where available to extend the due date.',
  },
  {
    q: 'How do I reserve a book?',
    a: 'Find the book in the catalogue and select Reserve. You can check whether it is waiting or ready for collection under Reservations.',
  },
  {
    q: 'What happens if I return a book late?',
    a: 'Late returns incur a daily overdue charge of GH₵0.50. Check the Fines section for your balance and history (online fine payment is not currently available).',
  },
];

export default function Help() {
  const { navigate } = useRouter();
  const { currentMember } = useStore();

  const [search, setSearch] = useState('');
  const [name, setName] = useState(currentMember?.name ?? '');
  const [email, setEmail] = useState('');
  const [type, setType] = useState<FeedbackType>('question');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus(null);

    if (!subject.trim() || !message.trim()) {
      setStatus({ kind: 'error', text: 'Please fill in both Subject and Message.' });
      return;
    }

    setSubmitting(true);
    try {
      const apiBase = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000';
      const res = await fetch(`${apiBase}/api/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          subject: subject.trim(),
          message: message.trim(),
          // Sent along for convenience if the backend stores contact info
          ...(name.trim() ? { name: name.trim() } : {}),
          ...(email.trim() ? { email: email.trim() } : {}),
        }),
      });

      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('The feedback API route (/api/feedback) is not live yet. Please try again once the backend handler is deployed.');
        }
        const err = await res.json().catch(() => null);
        throw new Error(err?.message ?? 'Could not send your message. Please try again.');
      }

      setSubject('');
      setMessage('');
      setStatus({ kind: 'success', text: 'Message sent! Our library team will get back to you soon.' });
    } catch (err) {
      setStatus({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Network error while sending your message.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="help-page">
      <div
        className="help-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Help &amp; Support</h1>
          <p style={{ margin: '0.25rem 0 0', opacity: 0.75 }}>
            We&apos;re here to help you with your library experience
          </p>
        </div>

        <form onSubmit={handleSearch} style={{ minWidth: 300 }}>
          <input
            type="search"
            placeholder="Search title, author or ISBN"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search catalog"
            style={{ width: '100%', padding: '0.55rem 0.85rem', borderRadius: 8, border: '1px solid #d1d5db' }}
          />
        </form>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 310px',
          gap: '1.5rem',
          alignItems: 'start',
          marginBottom: '2rem',
        }}
      >
        <section aria-labelledby="faq-heading">
          <h2 id="faq-heading" style={{ fontSize: '1.15rem', marginTop: 0, marginBottom: '0.75rem' }}>
            Frequently Asked Questions
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="card"
                style={{
                  padding: '1rem 1.25rem',
                  borderRadius: 10,
                  border: '1px solid #e5e7eb',
                  background: 'var(--surface, #fff)',
                }}
              >
                <h3 style={{ margin: '0 0 0.35rem', fontSize: '0.95rem' }}>{item.q}</h3>
                <p style={{ margin: 0, fontSize: '0.9rem', opacity: 0.85 }}>{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <aside
          className="card"
          style={{
            padding: '1.25rem',
            borderRadius: 10,
            border: '1px solid #e5e7eb',
            background: 'var(--surface, #fff)',
          }}
        >
          <h2 style={{ margin: '0 0 0.5rem', fontSize: '1rem' }}>Contact the Librarian</h2>
          <p style={{ margin: '0 0 1rem', fontSize: '0.88rem', opacity: 0.8 }}>
            Need more help? Our library team is ready to assist you.
          </p>
          <p style={{ margin: '0 0 0.35rem', fontSize: '0.88rem', wordBreak: 'break-word' }}>
            <strong>Email:</strong>
            <br />
            Libraloan.support@gmail.com
          </p>
          <p style={{ margin: 0, fontSize: '0.88rem' }}>
            <strong>Visit:</strong> Main Library Help Desk
          </p>
        </aside>
      </div>

      <section aria-labelledby="message-heading" style={{ maxWidth: 680 }}>
        <h2 id="message-heading" style={{ fontSize: '1.15rem', margin: '0 0 0.25rem' }}>
          Send us a message
        </h2>
        <p style={{ margin: '0 0 1rem', fontSize: '0.9rem', opacity: 0.75 }}>
          Have a question or need assistance? Fill in the form below.
        </p>

        <form
          onSubmit={handleSubmit}
          className="card"
          style={{
            padding: '1.25rem',
            borderRadius: 10,
            border: '1px solid #e5e7eb',
            background: 'var(--surface, #fff)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.88rem' }}>
              <span>Name</span>
              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ padding: '0.55rem 0.75rem', borderRadius: 6, border: '1px solid #d1d5db' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.88rem' }}>
              <span>Email</span>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ padding: '0.55rem 0.75rem', borderRadius: 6, border: '1px solid #d1d5db' }}
              />
            </label>
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.88rem' }}>
            <span>Type</span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as FeedbackType)}
              style={{ padding: '0.55rem 0.75rem', borderRadius: 6, border: '1px solid #d1d5db' }}
            >
              <option value="question">Question</option>
              <option value="feedback">Feedback</option>
              <option value="bug">Bug report</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.88rem' }}>
            <span>Subject</span>
            <input
              type="text"
              placeholder="What is the enquiry about?"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              style={{ padding: '0.55rem 0.75rem', borderRadius: 6, border: '1px solid #d1d5db' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.88rem' }}>
            <span>Message</span>
            <textarea
              rows={4}
              placeholder="Write your message here..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              style={{ padding: '0.55rem 0.75rem', borderRadius: 6, border: '1px solid #d1d5db', resize: 'vertical' }}
            />
          </label>

          {status && (
            <p
              role="status"
              style={{
                margin: 0,
                fontSize: '0.88rem',
                color: status.kind === 'success' ? '#065f46' : '#991b1b',
              }}
            >
              {status.text}
            </p>
          )}

          <div>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn--primary"
              style={{ padding: '0.6rem 1.25rem', borderRadius: 6, cursor: submitting ? 'not-allowed' : 'pointer' }}
            >
              {submitting ? 'Sending...' : 'Send a message'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

