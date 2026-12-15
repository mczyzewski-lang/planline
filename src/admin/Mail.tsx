import { useEffect, useState } from 'react'
import { api } from '../social'
import { type Stage, type User, Page, moment } from './shared'

interface Step {
  id: string
  /** godziny od wejścia na etap */
  delay: number
  subject: string
  body: string
  sent?: number
  failed?: number
}
interface Sequence {
  stage: string
  label: string
  hint: string
  enabled: boolean
  enabled_at: string | null
  steps: Step[]
}
interface MailData {
  settings: { from: string; reply_to: string }
  key: boolean
  unsubscribed: number
  sequences: Sequence[]
  log: { at: string; stage: string; subject: string; status: string; error: string | null; email: string }[]
}

const delayText = (h: number) => (h === 0 ? 'od razu' : h % 24 === 0 ? `po ${h / 24} ${h === 24 ? 'dniu' : 'dniach'}` : `po ${h} godz.`)

function SequenceCard({ seq, ready, audience, onSaved }: { seq: Sequence; ready: boolean; audience: number; onSaved: () => void }) {
  const [steps, setSteps] = useState(seq.steps)
  const [enabled, setEnabled] = useState(seq.enabled)
  const [openStep, setOpenStep] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const dirty = enabled !== seq.enabled || JSON.stringify(steps.map(({ id, delay, subject, body }) => [id, delay, subject, body])) !== JSON.stringify(seq.steps.map(({ id, delay, subject, body }) => [id, delay, subject, body]))
  const patch = (id: string, p: Partial<Step>) => setSteps(steps.map((s) => (s.id === id ? { ...s, ...p } : s)))
  const run = async (fn: () => Promise<string>) => {
    setBusy(true)
    setNote(null)
    try {
      setNote({ ok: true, text: await fn() })
    } catch (e) {
      setNote({ ok: false, text: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }
  const save = () =>
    run(async () => {
      await api('PUT', `/admin/mail/sequences/${seq.stage}`, { enabled, steps })
      onSaved()
      return enabled ? 'Zapisane. Sekwencja jest włączona.' : 'Zapisane. Sekwencja jest wyłączona.'
    })
  return (
    <section className="adm-card adm-seq">
      <header className="adm-seq-head">
        <div>
          <h2>
            {seq.label} {seq.enabled ? <span className="adm-pill is-ok">włączona</span> : <span className="adm-pill">wyłączona</span>}
          </h2>
          <p className="adm-muted">
            {seq.hint} Teraz na tym etapie: {audience}.{seq.enabled && seq.enabled_at ? ` Dostają ją osoby, które weszły na etap po ${moment(seq.enabled_at)}.` : ''}
          </p>
        </div>
        <label className="adm-switch">
          <input type="checkbox" checked={enabled} disabled={!ready && !enabled} onChange={(e) => setEnabled(e.target.checked)} />
          <span>Wysyłaj</span>
        </label>
      </header>
      <ol className="adm-steps">
        {[...steps]
          .sort((a, b) => a.delay - b.delay)
          .map((s) => {
            const open = openStep === s.id
            const days = s.delay > 0 && s.delay % 24 === 0
            return (
              <li key={s.id} className={open ? 'is-open' : ''}>
                <button className="adm-step-head" aria-expanded={open} onClick={() => setOpenStep(open ? null : s.id)}>
                  <span className="adm-step-when">{delayText(s.delay)}</span>
                  <strong>{s.subject || 'Bez tematu'}</strong>
                  <span className="adm-muted">
                    {s.sent ? `wysłano ${s.sent}` : 'jeszcze nie wysłano'}
                    {s.failed ? ` · błędy ${s.failed}` : ''}
                  </span>
                </button>
                {open && (
                  <div className="adm-step-body">
                    <div className="adm-step-delay">
                      <label>
                        Wyślij po
                        <input type="number" min={0} value={days ? s.delay / 24 : s.delay} onChange={(e) => patch(s.id, { delay: Math.max(0, Math.round(Number(e.target.value) || 0)) * (days ? 24 : 1) })} />
                      </label>
                      <select value={days ? 'd' : 'h'} aria-label="Jednostka" onChange={(e) => patch(s.id, { delay: e.target.value === 'd' ? Math.max(1, Math.round(s.delay / 24)) * 24 : s.delay / 24 })}>
                        <option value="h">godzinach</option>
                        <option value="d">dniach</option>
                      </select>
                      <span className="adm-muted">od wejścia na etap</span>
                    </div>
                    <label>
                      Temat
                      <input value={s.subject} maxLength={200} onChange={(e) => patch(s.id, { subject: e.target.value })} />
                    </label>
                    <label>
                      Treść
                      <textarea value={s.body} rows={10} maxLength={8000} onChange={(e) => patch(s.id, { body: e.target.value })} />
                    </label>
                    <div className="adm-step-actions">
                      <button
                        className="btn btn--ghost"
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            const r = await api<{ to: string }>('POST', '/admin/mail/test', { step: s })
                            return `Test wysłany na ${r.to}.`
                          })
                        }
                      >
                        Wyślij test do mnie
                      </button>
                      <button className="adm-link adm-link--danger" onClick={() => setSteps(steps.filter((x) => x.id !== s.id))}>
                        Usuń wiadomość
                      </button>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        {!steps.length && <li className="adm-empty">Ta sekwencja nie ma jeszcze wiadomości.</li>}
      </ol>
      <div className="adm-seq-foot">
        <button
          className="btn btn--ghost"
          onClick={() => {
            const id = Math.random().toString(36).slice(2, 10)
            setSteps([...steps, { id, delay: (Math.max(0, ...steps.map((s) => s.delay)) / 24 + 2) * 24, subject: '', body: 'Cześć {imie},\n\n' }])
            setOpenStep(id)
          }}
        >
          Dodaj wiadomość
        </button>
        <button className="btn" disabled={busy || !dirty} onClick={save}>
          Zapisz sekwencję
        </button>
        {note && <span className={note.ok ? 'adm-okmsg' : 'adm-error'}>{note.text}</span>}
      </div>
    </section>
  )
}

export default function Mail({ users }: { stages: Stage[]; users: User[] }) {
  const [d, setD] = useState<MailData | null>(null)
  const [error, setError] = useState('')
  const [from, setFrom] = useState('')
  const [reply, setReply] = useState('')
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const load = () =>
    api<MailData>('GET', '/admin/mail')
      .then((r) => {
        setD(r)
        setFrom(r.settings.from)
        setReply(r.settings.reply_to)
      })
      .catch((e: Error) => setError(e.message))
  useEffect(() => void load(), [])
  if (error) return <p className="adm-error">{error}</p>
  if (!d) return <p className="adm-muted">Wczytuję…</p>
  const ready = d.key && Boolean(d.settings.from)
  return (
    <Page title="E-maile" lead="Sekwencje wiadomości zależne od etapu. Gdy ktoś przejdzie na kolejny etap, przestaje dostawać poprzednią sekwencję.">
      <section className="adm-card">
        <h2>Wysyłka</h2>
        <ul className="adm-check">
          <li className={d.key ? 'is-ok' : ''}>
            {d.key ? 'Klucz Resend jest zapisany.' : 'Brak klucza Resend.'} {!d.key && <a href="#klucze">Dodaj w Kluczach API</a>}
          </li>
          <li className={d.settings.from ? 'is-ok' : ''}>{d.settings.from ? `Nadawca: ${d.settings.from}` : 'Brak nadawcy - ustaw go poniżej.'}</li>
          <li className="is-ok">
            Wypisanych z wiadomości: {d.unsubscribed} z {users.length}. Link do wypisania jest w stopce każdej wiadomości.
          </li>
        </ul>
        <form
          className="adm-mail-form"
          onSubmit={(e) => {
            e.preventDefault()
            setNote(null)
            api('PUT', '/admin/mail/settings', { from, reply_to: reply })
              .then(() => {
                setNote({ ok: true, text: 'Zapisane.' })
                void load()
              })
              .catch((err: Error) => setNote({ ok: false, text: err.message }))
          }}
        >
          <label>
            Od (adres z domeny zweryfikowanej w Resend)
            <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Planline <hej@twojadomena.pl>" />
          </label>
          <label>
            Odpowiedzi na adres (opcjonalnie)
            <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="kontakt@twojadomena.pl" />
          </label>
          <button className="btn" type="submit">
            Zapisz nadawcę
          </button>
          {note && <span className={note.ok ? 'adm-okmsg' : 'adm-error'}>{note.text}</span>}
        </form>
        <p className="adm-muted">
          W treści możesz użyć: <code>{'{imie}'}</code> - imię z konta, <code>{'{link}'}</code> - adres Planline. Włączona sekwencja nie wysyła niczego wstecz: obejmuje tylko osoby, które weszły na etap po włączeniu.
        </p>
      </section>

      {d.sequences.map((s) => (
        <SequenceCard key={`${s.stage}:${s.enabled}:${s.steps.map((x) => x.id).join()}`} seq={s} ready={ready} audience={users.filter((u) => u.stage === s.stage && !u.email_off).length} onSaved={load} />
      ))}

      <section className="adm-card">
        <h2>Ostatnie wysyłki</h2>
        {!d.log.length && <p className="adm-muted">Jeszcze nic nie wysłano.</p>}
        {d.log.length > 0 && (
          <div className="adm-table">
            <table>
              <thead>
                <tr>
                  <th>Kiedy</th>
                  <th>Do</th>
                  <th>Etap</th>
                  <th>Temat</th>
                  <th>Stan</th>
                </tr>
              </thead>
              <tbody>
                {d.log.map((l, i) => (
                  <tr key={i}>
                    <td>{moment(l.at)}</td>
                    <td>{l.email}</td>
                    <td>{d.sequences.find((s) => s.stage === l.stage)?.label ?? l.stage}</td>
                    <td>{l.subject}</td>
                    <td>{l.status === 'sent' ? <span className="adm-pill is-ok">wysłano</span> : l.status === 'failed' ? <span className="adm-error">{l.error ?? 'błąd'}</span> : <span className="adm-pill">w toku</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Page>
  )
}
