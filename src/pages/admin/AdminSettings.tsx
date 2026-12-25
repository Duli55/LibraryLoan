import { useEffect, useState, type FormEvent } from 'react';
import { ErrorState, LoadingState, PageHeader } from '../../components/ui';
import { useToast } from '../../components/Toast';
import type { Settings } from '../../data/types';
import { useAdminSettings } from '../../lib/adminData';

const FIELDS: { key: keyof Settings; label: string; hint: string; step?: number; min: number; max: number }[] = [
  { key: 'maxLoans', label: 'Max loans per member', hint: 'Books one member can have at once', min: 1, max: 20 },
  { key: 'loanPeriodDays', label: 'Loan period (days)', hint: 'How long a book can be kept', min: 1, max: 90 },
  { key: 'dailyFine', label: 'Late fine (GH₵ per day)', hint: 'Charged for each day overdue', step: 0.5, min: 0, max: 100 },
  { key: 'renewalsPerSemester', label: 'Renewals per semester', hint: 'How many times a member can renew', min: 0, max: 20 },
  { key: 'holdDays', label: 'Hold time (days)', hint: 'How long a reserved book waits for pickup', min: 1, max: 14 },
];

export default function AdminSettings() {
  const settings = useAdminSettings();
  const notify = useToast();
  const [draft, setDraft] = useState<Settings | null>(settings.data);
  const [saving, setSaving] = useState(false);
  const saved = settings.data;

  // Fill the form once the settings arrive (and again after saving).
  useEffect(() => {
    if (saved) setDraft(saved);
  }, [saved]);

  const header = <PageHeader title="Settings" subtitle="Library rules. Changes apply to new loans." search={false} />;
  if (!saved || !draft) {
    return <>{header}{settings.error ? <ErrorState message={settings.error} onRetry={settings.reload} /> : <LoadingState label="Loading settings…" />}</>;
  }

  const changed = FIELDS.some((f) => draft[f.key] !== saved[f.key]);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    notify(await settings.save(draft));
    setSaving(false);
  };

  return (
    <>
      {header}
      <section className="card">
        <form onSubmit={submit}>
          <div className="form-grid">
            {FIELDS.map((f) => (
              <label className="field" key={f.key}>
                <span className="field__label">{f.label}</span>
                <input
                  className="input"
                  type="number"
                  min={f.min}
                  max={f.max}
                  step={f.step ?? 1}
                  value={draft[f.key]}
                  onChange={(e) => setDraft({ ...draft, [f.key]: Number(e.target.value) })}
                />
                <span className="muted" style={{ fontSize: 13 }}>{f.hint}</span>
              </label>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn" type="submit" disabled={!changed || saving}>{saving ? 'Saving…' : 'Save settings'}</button>
            <button className="btn btn--outline" type="button" disabled={!changed} onClick={() => setDraft(saved)}>Undo changes</button>
          </div>
        </form>
      </section>
    </>
  );
}
