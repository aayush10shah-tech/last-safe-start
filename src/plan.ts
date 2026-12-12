// The planner. Work is counted in half-hour slots so every sum is exact.
//
// Plan: earliest-deadline-first (EDF). Each day, the free time goes to the unfinished
// assignment with the nearest finish-by date. With one worker and work that can be split
// across days, EDF finishes everything on time whenever any schedule can, so if EDF is
// late, no plan exists.
//
// Last safe start of an assignment: the latest day you can begin it (doing everything else
// in EDF order) and still finish every assignment on time. Starting later only removes
// options, so we walk back from its finish-by date until EDF succeeds.

export type Task = { id: string; name: string; finishBy: string; hours: number };
/** Free hours on each weekday, Sunday first (Date#getUTCDay order). */
export type Week = number[];
export type Input = { today: string; tasks: Task[]; week: Week; buffer: number; skipToday?: boolean };

export type Row = {
  task: Task;
  slots: number; // half-hours needed after the buffer
  deadline: number; // day index of finish-by, 0 = today
  lastSafeStart: number | null; // day index, null when there is no safe start
  finishDay: number; // day index EDF finishes it
};
export type Plan = {
  feasible: boolean;
  rows: Row[]; // tasks with a future finish-by date, sorted by last safe start
  overdue: Task[]; // finish-by date already passed
  days: { date: string; free: number; work: { id: string; hours: number }[] }[];
  shortfall: { date: string; need: number; have: number } | null; // worst gap when not feasible
  spare: { date: string; hours: number } | null; // least free time left over before any finish-by date, when feasible
};

const MS = 86400000;
export const toDay = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / MS;
export const fromDay = (n: number) => new Date(n * MS).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => fromDay(toDay(iso) + n);
export const weekday = (iso: string) => new Date(toDay(iso) * MS).getUTCDay();

function edf(need: number[], deadline: number[], release: number[], cap: (d: number) => number) {
  const left = need.slice();
  const finish = need.map(() => -1);
  const alloc: number[][] = [];
  const horizon = Math.max(0, ...deadline) + 400;
  for (let d = 0; left.some((x) => x > 0) && d < horizon; d++) {
    let c = cap(d);
    const day = need.map(() => 0);
    const open = need.map((_, i) => i).filter((i) => left[i] > 0 && release[i] <= d).sort((a, b) => deadline[a] - deadline[b] || a - b);
    for (const i of open) {
      if (c === 0) break;
      const take = Math.min(c, left[i]);
      left[i] -= take; c -= take; day[i] += take;
      if (left[i] === 0) finish[i] = d;
    }
    alloc.push(day);
  }
  need.forEach((n, i) => { if (n === 0) finish[i] = release[i]; });
  const onTime = finish.every((f, i) => f >= 0 && f <= deadline[i]);
  return { alloc, finish, onTime };
}

export function makePlan({ today, tasks, week, buffer, skipToday }: Input): Plan {
  const t0 = toDay(today);
  const cap = (d: number) => (d === 0 && skipToday ? 0 : Math.round(Math.max(0, week[(weekday(today) + d) % 7] || 0) * 2));
  const live = tasks.filter((t) => toDay(t.finishBy) >= t0);
  const overdue = tasks.filter((t) => toDay(t.finishBy) < t0);
  const need = live.map((t) => Math.ceil(Math.max(0, t.hours) * buffer * 2 - 1e-9));
  const deadline = live.map((t) => toDay(t.finishBy) - t0);
  const zero = live.map(() => 0);
  const base = edf(need, deadline, zero, cap);

  const safe = live.map((_, i) => {
    if (!base.onTime) return null;
    for (let s = deadline[i]; s >= 0; s--) {
      const rel = zero.slice(); rel[i] = s;
      if (edf(need, deadline, rel, cap).onTime) return s;
    }
    return null;
  });

  // With every assignment available today, a plan exists exactly when, for every finish-by
  // date, the work due by then fits in the free time until then. The tightest date gives the
  // shortfall (no plan) or the spare time (plan fits). Skipping today works only if the spare
  // time is at least today's free time.
  let shortfall: Plan['shortfall'] = null;
  let spare: Plan['spare'] = null;
  for (const k of [...new Set(deadline)].sort((a, b) => a - b)) {
    const want = need.reduce((s, n, i) => s + (deadline[i] <= k ? n : 0), 0);
    let have = 0; for (let d = 0; d <= k; d++) have += cap(d);
    if (want > have && (!shortfall || want - have > (shortfall.need - shortfall.have) * 2)) shortfall = { date: addDays(today, k), need: want / 2, have: have / 2 };
    if (!spare || (have - want) / 2 < spare.hours) spare = { date: addDays(today, k), hours: (have - want) / 2 };
  }
  if (!base.onTime) spare = null;

  const rows: Row[] = live.map((task, i) => ({ task, slots: need[i], deadline: deadline[i], lastSafeStart: safe[i], finishDay: base.finish[i] }));
  rows.sort((a, b) => (a.lastSafeStart ?? -1) - (b.lastSafeStart ?? -1) || a.deadline - b.deadline);
  const days = base.alloc.map((day, d) => ({
    date: addDays(today, d),
    free: cap(d) / 2,
    work: day.map((s, i) => ({ id: live[i].id, hours: s / 2 })).filter((w) => w.hours > 0),
  }));
  return { feasible: base.onTime, rows, overdue, days, shortfall, spare };
}
