import { useEffect, useMemo, useState } from 'react';
import { addDays, makePlan, toDay, type Task } from './plan';

type State = { tasks: Task[]; week: number[]; buffer: number; skipToday: boolean };

const KEY = 'last-safe-start:v1';
const localToday = () => new Date().toLocaleDateString('en-CA');
const nice = (iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(toDay(iso) * 86400000).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
const hrs = (h: number) => (h === 1 ? '1 h' : `${h} h`);
const uid = () => Math.random().toString(36).slice(2, 9);
// Weekdays are stored Sunday first; the form shows them Monday first.
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const BUFFERS = [
  { v: 1, label: 'My estimates are usually right' },
  { v: 1.25, label: 'I usually run a bit over (+25%)' },
  { v: 1.5, label: 'I always run over (+50%)' },
];

// Fictional assignments, dated from today so the example always works.
const example = (today: string): State => ({
  tasks: [
    { id: uid(), name: 'Chem lab report', finishBy: addDays(today, 3), hours: 3 },
    { id: uid(), name: 'Spanish vocab quiz', finishBy: addDays(today, 1), hours: 1 },
    { id: uid(), name: 'History essay: causes of WWI', finishBy: addDays(today, 6), hours: 4 },
    { id: uid(), name: 'Math problem set 7', finishBy: addDays(today, 2), hours: 1.5 },
    { id: uid(), name: 'Book talk slides', finishBy: addDays(today, 8), hours: 2 },
  ],
  week: [3, 2, 1.5, 2, 1, 0.5, 3],
  buffer: 1.25,
  skipToday: false,
});

function load(today: string): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '');
    if (Array.isArray(s.tasks) && Array.isArray(s.week) && s.week.length === 7) return s;
  } catch { /* first visit */ }
  return example(today);
}

export function App() {
  const today = localToday();
  const [s, setS] = useState<State>(() => load(today));
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(s)), [s]);
  const plan = useMemo(() => makePlan({ today, ...s }), [today, s]);
  const code = (id: string) => String.fromCharCode(65 + s.tasks.findIndex((t) => t.id === id));
  const name = (id: string) => s.tasks.find((t) => t.id === id)?.name || 'Untitled';

  const edit = (id: string, patch: Partial<Task>) => setS({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const add = () => setS({ ...s, tasks: [...s.tasks, { id: uid(), name: '', finishBy: addDays(today, 7), hours: 1 }] });
  const tonight = plan.days[0];
  const last = plan.days.length ? plan.days[plan.days.length - 1].date : today;
  const span = plan.days.length ? plan.days : [];

  return (
    <>
      <header className="bar">
        <h1>Last Safe Start</h1>
        <p>The last day you can start each assignment and still finish everything on time.</p>
        <time dateTime={today}>Today · {nice(today)}</time>
      </header>

      <main>
        <section className="board" aria-labelledby="board-h">
          <h2 id="board-h">Departures <span>sorted by last safe start</span></h2>
          {!plan.feasible && plan.shortfall && (
            <div className="alert" role="alert">
              <strong>No plan fits.</strong> By the end of {nice(plan.shortfall.date)} you need {hrs(plan.shortfall.need)} of work but have only{' '}
              {hrs(plan.shortfall.have)} free. Find {hrs(plan.shortfall.need - plan.shortfall.have)} more, cut scope, or ask for an extension now, while it is still early.
            </div>
          )}
          {plan.feasible && plan.spare && (
            <p className={`spare-line${!s.skipToday && plan.spare.hours < (tonight?.free ?? 0) ? ' tight' : ''}`}>
              Spare time: <b>{hrs(plan.spare.hours)}</b> before {nice(plan.spare.date)}.{' '}
              {s.skipToday ? 'Even with today off, everything fits.' : plan.spare.hours < (tonight?.free ?? 0) ? 'Taking today off would break the plan.' : 'You could take today off and still finish.'}
            </p>
          )}
          {plan.rows.length === 0 ? (
            <p className="empty">No assignments with a future finish-by date. Add one on the right.</p>
          ) : (
            <table>
              <thead>
                <tr><th>Start by</th><th>Track</th><th>Assignment</th><th>Finish by</th><th>Work</th><th>Can wait</th></tr>
              </thead>
              <tbody>
                {plan.rows.map((r) => {
                  const ls = r.lastSafeStart;
                  const urgent = ls === 0;
                  return (
                    <tr key={r.task.id} className={urgent ? 'urgent' : ls === null ? 'stuck' : ''}>
                      <td className="when">{ls === null ? '—' : ls === 0 ? 'TODAY' : nice(addDays(today, ls), { weekday: 'short', day: 'numeric' })}</td>
                      <td><span className="track">{code(r.task.id)}</span></td>
                      <td className="what">{r.task.name || 'Untitled'}</td>
                      <td>{nice(r.task.finishBy)}</td>
                      <td>{hrs(r.slots / 2)}</td>
                      <td className="spare">{ls === null ? 'won’t fit' : ls === 0 ? 'Start today' : ls === 1 ? '1 day' : `${ls} days`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {plan.overdue.length > 0 && (
            <p className="overdue">Past their finish-by date: {plan.overdue.map((t) => t.name || 'Untitled').join(', ')}. Talk to your teacher; they are left out of the plan.</p>
          )}
          <p className="note">Each date assumes you follow tonight’s plan for everything else. If you skip a day, the dates move, and the board shows it.</p>

          <h2>Tonight</h2>
          {s.skipToday ? (
            <p className="tonight">You’re taking today off. The plan starts tomorrow.</p>
          ) : tonight && tonight.work.length ? (
            <ol className="tonight">
              {tonight.work.map((w) => (
                <li key={w.id}><span className="track">{code(w.id)}</span> {name(w.id)} <b>{hrs(w.hours)}</b></li>
              ))}
            </ol>
          ) : (
            <p className="tonight">Nothing scheduled for today.</p>
          )}

          {span.length > 0 && (
            <>
              <h2>Day by day <span>through {nice(last)}</span></h2>
              <div className="days" role="list">
                {span.map((d) => (
                  <div className="day" role="listitem" key={d.date} aria-label={`${nice(d.date)}: ${d.work.map((w) => `${name(w.id)} ${hrs(w.hours)}`).join(', ') || 'nothing'}`}>
                    <div className="dh">{nice(d.date, { weekday: 'short' })}<br /><b>{nice(d.date, { day: 'numeric' })}</b></div>
                    <div className="col" style={{ height: `${Math.max(d.free, 0.5) * 34}px` }}>
                      {d.work.map((w) => (
                        <div className={`blk t${code(w.id).charCodeAt(0) % 4}`} key={w.id} style={{ height: `${w.hours * 34}px` }} title={`${name(w.id)}: ${hrs(w.hours)}`}>
                          {code(w.id)}
                        </div>
                      ))}
                    </div>
                    <div className="free">{hrs(d.free)} free</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="form" aria-labelledby="form-h">
          <h2 id="form-h">Your assignments</h2>
          {s.tasks.length > 0 && <div className="task head" aria-hidden="true"><span /><span>Assignment</span><span>Finish by</span><span>Hours</span></div>}
          {s.tasks.map((t, i) => {
            const L = String.fromCharCode(65 + i);
            return (
              <div key={t.id} className="task" role="group" aria-label={`Assignment ${L}`}>
                <span className="track" aria-hidden="true">{L}</span>
                <input aria-label={`Assignment ${L} name`} value={t.name} placeholder="e.g. Lab report" onChange={(e) => edit(t.id, { name: e.target.value })} />
                <input aria-label={`Assignment ${L} finish by`} type="date" value={t.finishBy} onChange={(e) => e.target.value && edit(t.id, { finishBy: e.target.value })} />
                <input aria-label={`Assignment ${L} hours`} type="number" min="0" step="0.5" value={t.hours} onChange={(e) => edit(t.id, { hours: Math.max(0, +e.target.value || 0) })} />
                <button type="button" className="x" aria-label={`Remove ${t.name || `assignment ${L}`}`} onClick={() => setS({ ...s, tasks: s.tasks.filter((x) => x.id !== t.id) })}>×</button>
              </div>
            );
          })}
          <button type="button" onClick={add}>+ Add assignment</button>

          <h2>Free hours for homework</h2>
          <div className="week">
            {ORDER.map((d) => (
              <label key={d}>{NAMES[d]}<input type="number" min="0" max="16" step="0.5" value={s.week[d]} onChange={(e) => setS({ ...s, week: s.week.map((h, j) => (j === d ? Math.max(0, +e.target.value || 0) : h)) })} /></label>
            ))}
          </div>

          <label className="wide">How good are your time estimates?
            <select value={s.buffer} onChange={(e) => setS({ ...s, buffer: +e.target.value })}>
              {BUFFERS.map((b) => <option key={b.v} value={b.v}>{b.label}</option>)}
            </select>
          </label>
          <label className="check"><input type="checkbox" checked={s.skipToday} onChange={(e) => setS({ ...s, skipToday: e.target.checked })} /> What if I skip today?</label>

          <div className="row">
            <button type="button" onClick={() => setS(example(today))}>Load example</button>
            <button type="button" onClick={() => setS({ ...s, tasks: [] })}>Clear assignments</button>
          </div>
          <p className="small">Saved in this browser only. Nothing is uploaded.</p>

          <details>
            <summary>How it works</summary>
            <p>Each day, your free time goes to the unfinished assignment due soonest (earliest deadline first). With one person and work that can be split across days, this finishes everything on time whenever any plan can, so when it fails, the board says no plan fits.</p>
            <p>For each assignment, the app then tries later and later start days and keeps the last one where everything still finishes. People tend to underestimate how long work takes, so you can add a buffer.</p>
          </details>
        </section>
      </main>
    </>
  );
}
