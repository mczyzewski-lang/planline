import { useEffect, useRef, useState } from "react";
import {
  addDays,
  endTime,
  formatDuration,
  longDate,
  today,
  weekStart,
} from "./dates";
import { toggleDone, toggleStar } from "./actions";
import { openFocus } from "./focus";
import * as g from "./google";
import {
  Calendar,
  Check,
  ChevLeft,
  Clock,
  Close,
  Copy,
  External,
  Pin,
  Plus,
  Rollover,
  Star,
  Timer,
  Trash,
  Video,
} from "./icons";
import { SpaceOrigin } from "./SocialPanel";
import { deleteTask, moveTask, updateTask, useStore, type Task } from "./store";

const DURATIONS = [15, 30, 45, 60, 90, 120];

interface Props {
  task: Task;
  onClose: () => void;
  onDeleted: (task: Task) => void;
  onOpenSettings: () => void;
  toast: (msg: string) => void;
}

export function DetailPanel({
  task,
  onClose,
  onDeleted,
  onOpenSettings,
  toast,
}: Props) {
  const { settings } = useStore();
  const [creating, setCreating] = useState(false);
  const [newItem, setNewItem] = useState("");
  const [confirming, setConfirming] = useState(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const locked = !!task.gSynced;
  const patch = (p: Partial<Task>) => updateTask(task.id, p);

  // Escape zamyka najpierw pytanie o usunięcie, a nie cały panel.
  useEffect(() => {
    if (!confirming) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setConfirming(false);
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [confirming]);

  // Tytuł rośnie razem z treścią.
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [task.title, task.id]);

  const now = today();
  const moves: [string, string | null][] = [
    ["Dziś", now],
    ["Jutro", addDays(now, 1)],
    ["Za tydzień", addDays(weekStart(now), 7)],
    ["Później", null],
  ];

  const createMeet = async () => {
    if (!settings.googleConnected || !g.hasToken()) {
      toast("Najpierw zaloguj się przez Google.");
      onOpenSettings();
      return;
    }
    setCreating(true);
    try {
      const ev = await g.createMeet(task);
      patch({
        kind: "meet",
        duration: task.duration ?? 30,
        meetLink: ev.meetLink,
        gEventId: ev.id,
        gHtmlLink: ev.htmlLink,
      });
      toast("Spotkanie utworzone w Kalendarzu Google.");
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(task.meetLink!);
      toast("Link skopiowany.");
    } catch {
      toast("Nie udało się skopiować linku.");
    }
  };

  // telefon: „Wróć” wysuwa panel w prawo, dopiero potem go zamyka
  const [leaving, setLeaving] = useState(false);
  const addItem = () => {
    const text = newItem.trim();
    if (!text) return;
    patch({
      checklist: [
        ...task.checklist,
        { id: `${Date.now()}`, text, done: false },
      ],
    });
    setNewItem("");
  };

  return (
    <aside
      className={`panel ${leaving ? "panel--leaving" : ""}`}
      aria-label="Szczegóły zadania"
      onAnimationEnd={(e) =>
        leaving && e.target === e.currentTarget && onClose()
      }
    >
      <header className="panel-bar">
        <button
          className="iconbtn panel-back"
          onClick={() =>
            matchMedia("(prefers-reduced-motion: reduce)").matches
              ? onClose()
              : setLeaving(true)
          }
          aria-label="Wróć"
        >
          <ChevLeft />
        </button>
        <div className="segmented" role="radiogroup" aria-label="Rodzaj">
          {(["task", "meet"] as const).map((k) => (
            <button
              key={k}
              role="radio"
              aria-checked={task.kind === k}
              disabled={locked}
              onClick={() => patch({ kind: k })}
            >
              {k === "task" ? "Zadanie" : "Spotkanie"}
            </button>
          ))}
        </div>
        <span className="panel-bar-spacer" />
        <button
          className="iconbtn iconbtn--danger"
          onClick={() => setConfirming(true)}
          aria-label="Usuń"
          title="Usuń"
        >
          <Trash />
        </button>
        <button
          className="iconbtn panel-close"
          onClick={onClose}
          aria-label="Zamknij"
        >
          <Close />
        </button>
      </header>

      <div className="panel-body">
        <div className="panel-title">
          <button
            className={`task-check task-check--lg ${task.done ? "is-done" : ""}`}
            role="checkbox"
            aria-checked={task.done}
            aria-label="Ukończone"
            onClick={(e) => toggleDone(task, e.currentTarget)}
          >
            <span>{task.done && <Check width={18} height={18} />}</span>
          </button>
          <textarea
            ref={titleRef}
            rows={1}
            value={task.title}
            readOnly={locked}
            aria-label="Nazwa"
            onChange={(e) =>
              patch({ title: e.target.value.replace(/\n/g, " ") })
            }
          />
        </div>

        {task.spaceTaskId && (
          <SpaceOrigin
            part="badge"
            spaceTaskId={task.spaceTaskId}
            fallback={task.proposedBy}
            toast={toast}
          />
        )}

        <button
          className={`nsbtn ${task.northStar ? "is-on" : ""}`}
          aria-pressed={task.northStar}
          onClick={(e) =>
            toggleStar(task, e.currentTarget.querySelector("svg"))
          }
        >
          <Star filled={task.northStar} width={18} height={18} />
          <span>
            <strong>North Star</strong>
            <small>
              {task.northStar
                ? "Kluczowe zadanie tego tygodnia"
                : "Oznacz jako kluczowe w tym tygodniu"}
            </small>
          </span>
        </button>

        {!task.done && (
          <button
            className="btn btn--ghost btn--block"
            onClick={() => openFocus(task.id)}
          >
            <Timer width={18} height={18} /> Skup się na tym
            {task.duration ? ` · ${formatDuration(task.duration)}` : ""}
          </button>
        )}

        {task.rolledFrom && !task.done && (
          <p className="note note--warn">
            <Rollover width={16} height={16} /> Przeniesione automatycznie z:{" "}
            {longDate(task.rolledFrom)}
          </p>
        )}

        <section className="field-group when">
          <div className="when-block">
            <label className="field">
              <span className="field-label">
                <Calendar width={18} height={18} /> Dzień
              </span>
              <input
                type="date"
                value={task.date ?? ""}
                disabled={locked}
                onChange={(e) => moveTask(task.id, e.target.value || null)}
              />
            </label>
            {!locked && (
              <div
                className="pills"
                role="group"
                aria-label="Szybka zmiana dnia"
              >
                {moves.map(([label, d]) => (
                  <button
                    key={label}
                    className="pill"
                    aria-pressed={task.date === d}
                    onClick={() => moveTask(task.id, d)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <label className="field when-block">
            <span className="field-label">
              <Clock width={18} height={18} /> Godzina
            </span>
            <span className="field-value">
              {task.time && task.duration && (
                <small>do {endTime(task.time, task.duration)}</small>
              )}
              <input
                type="time"
                value={task.time ?? ""}
                disabled={locked || !task.date}
                onChange={(e) => patch({ time: e.target.value || null })}
              />
            </span>
          </label>
          <div className="field field--stack when-block">
            <span className="field-label">
              <Timer width={18} height={18} /> Czas trwania
            </span>
            <div className="pills">
              {DURATIONS.map((d) => (
                <button
                  key={d}
                  className="pill"
                  disabled={locked}
                  aria-pressed={task.duration === d}
                  onClick={() =>
                    patch({ duration: task.duration === d ? null : d })
                  }
                >
                  {formatDuration(d)}
                </button>
              ))}
              <label className="pill pill--input">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1440}
                  placeholder="inne"
                  disabled={locked}
                  value={
                    task.duration && !DURATIONS.includes(task.duration)
                      ? task.duration
                      : ""
                  }
                  onChange={(e) =>
                    patch({
                      duration:
                        Number(e.target.value) > 0
                          ? Math.min(1440, Number(e.target.value))
                          : null,
                    })
                  }
                  aria-label="Inny czas trwania w minutach"
                />
                min
              </label>
            </div>
          </div>
        </section>

        {locked && (
          <p className="note">
            Wydarzenie z Kalendarza Google — nazwę i termin zmienisz w
            Kalendarzu.{" "}
            {task.gHtmlLink && (
              <a href={task.gHtmlLink} target="_blank" rel="noreferrer">
                Otwórz <External width={13} height={13} />
              </a>
            )}
          </p>
        )}

        {/* ——— Spotkanie ——— */}
        {task.kind === "meet" ? (
          <section className="field-group">
            <div className="field field--stack">
              <span className="field-label">
                <Video width={18} height={18} /> Link do spotkania
              </span>
              {task.meetLink ? (
                <div className="meet-row">
                  <a
                    className="btn btn--meet"
                    href={task.meetLink}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Video width={18} height={18} /> Dołącz do spotkania
                  </a>
                  <button
                    className="iconbtn"
                    onClick={copyLink}
                    aria-label="Kopiuj link"
                  >
                    <Copy />
                  </button>
                </div>
              ) : (
                <button
                  className="btn btn--meet"
                  onClick={createMeet}
                  disabled={creating || !task.date || !task.time}
                >
                  <Video width={18} height={18} />{" "}
                  {creating ? "Tworzę…" : "Utwórz Google Meet"}
                </button>
              )}
              {!task.meetLink && (!task.date || !task.time) && (
                <small className="hint">
                  Ustaw dzień i godzinę, aby utworzyć spotkanie w Kalendarzu.
                </small>
              )}
              {!locked && (
                <input
                  type="url"
                  className="input"
                  placeholder="lub wklej link (Meet, Zoom, Teams…)"
                  value={task.meetLink ?? ""}
                  onChange={(e) =>
                    patch({ meetLink: e.target.value.trim() || undefined })
                  }
                  aria-label="Link do spotkania"
                />
              )}
            </div>
            <label className="field field--stack">
              <span className="field-label">
                <Pin width={18} height={18} /> Sala / miejsce
              </span>
              <input
                className="input"
                placeholder="np. Sala Kopernik"
                value={task.room ?? ""}
                readOnly={locked}
                onChange={(e) => patch({ room: e.target.value || undefined })}
              />
            </label>
            {task.organizer && (
              <div className="field">
                <span className="field-label">Organizator</span>
                <span className="field-value">{task.organizer}</span>
              </div>
            )}
            {!!task.attendees?.length && (
              <div className="field field--stack">
                <span className="field-label">
                  Uczestnicy ({task.attendees.length})
                </span>
                <div className="people">
                  {task.attendees.map((a) => (
                    <span key={a} className="chip">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : (
          <button
            className="btn btn--ghost btn--block"
            disabled={creating}
            onClick={() =>
              task.date && task.time ? createMeet() : patch({ kind: "meet" })
            }
          >
            <Video width={18} height={18} />
            {creating
              ? "Tworzę spotkanie…"
              : task.date && task.time
                ? "Utwórz z tego Google Meet"
                : "Zamień w spotkanie"}
          </button>
        )}

        {/* ——— Podzadania ——— */}
        <section className="field-group">
          <span className="field-label field-label--head">Podzadania</span>
          <ul className="checklist">
            {task.checklist.map((c) => (
              <li key={c.id} className={c.done ? "is-done" : ""}>
                <button
                  className="task-check"
                  role="checkbox"
                  aria-checked={c.done}
                  aria-label={c.text}
                  onClick={() =>
                    patch({
                      checklist: task.checklist.map((x) =>
                        x.id === c.id ? { ...x, done: !x.done } : x,
                      ),
                    })
                  }
                >
                  <span>{c.done && <Check width={14} height={14} />}</span>
                </button>
                <input
                  value={c.text}
                  aria-label="Podzadanie"
                  onChange={(e) =>
                    patch({
                      checklist: task.checklist.map((x) =>
                        x.id === c.id ? { ...x, text: e.target.value } : x,
                      ),
                    })
                  }
                />
                <button
                  className="iconbtn iconbtn--sm"
                  aria-label={`Usuń podzadanie: ${c.text}`}
                  onClick={() =>
                    patch({
                      checklist: task.checklist.filter((x) => x.id !== c.id),
                    })
                  }
                >
                  <Close width={16} height={16} />
                </button>
              </li>
            ))}
          </ul>
          <form
            className="checklist-add"
            onSubmit={(e) => {
              e.preventDefault();
              addItem();
            }}
          >
            <Plus width={18} height={18} />
            <input
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="Dodaj podzadanie"
              aria-label="Nowe podzadanie"
              enterKeyHint="done"
            />
          </form>
        </section>

        <section className="field-group">
          <label className="field field--stack">
            <span className="field-label field-label--head">Notatki</span>
            <textarea
              className="input notes"
              rows={5}
              placeholder="Kontekst, linki, ustalenia…"
              value={task.notes}
              onChange={(e) => patch({ notes: e.target.value })}
            />
          </label>
        </section>
        {task.spaceTaskId && (
          <section className="field-group">
            <SpaceOrigin
              part="comments"
              spaceTaskId={task.spaceTaskId}
              toast={toast}
            />
          </section>
        )}
      </div>
      {confirming && (
        <div
          className="sheet-backdrop confirm-backdrop"
          onClick={() => setConfirming(false)}
        >
          <div
            className="confirm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-text"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="confirm-title">
              Usunąć {task.kind === "meet" ? "spotkanie" : "zadanie"}?
            </h2>
            <p id="confirm-text">
              <strong>{task.title}</strong>
              {locked
                ? " zniknie z Planline na stałe, ale zostanie w Kalendarzu Google."
                : task.gEventId
                  ? " zostanie usunięte z Planline. Wydarzenie w Kalendarzu Google pozostanie."
                  : " zostanie usunięte razem z notatkami i podzadaniami."}
            </p>
            <div className="confirm-actions">
              <button
                className="btn btn--ghost"
                autoFocus
                onClick={() => setConfirming(false)}
              >
                Anuluj
              </button>
              <button
                className="btn btn--danger"
                onClick={() => {
                  const removed = deleteTask(task.id);
                  if (removed) onDeleted(removed);
                }}
              >
                Usuń
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
