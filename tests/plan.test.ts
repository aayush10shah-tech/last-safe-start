import { describe, expect, it } from 'vitest';
import { addDays, makePlan, type Task } from '../src/plan';

const today = '2026-12-14'; // a Monday
const every = (h: number) => [h, h, h, h, h, h, h];
const t = (id: string, inDays: number, hours: number): Task => ({ id, name: id, finishBy: addDays(today, inDays), hours });

describe('makePlan', () => {
  it('gives each assignment the latest day it can start', () => {
    // 2 h free a day. Essay: 4 h, finish by day 4. Quiz prep: 2 h, finish by day 1.
    const p = makePlan({ today, week: every(2), buffer: 1, tasks: [t('essay', 4, 4), t('quiz', 1, 2)] });
    expect(p.feasible).toBe(true);
    const safe = Object.fromEntries(p.rows.map((r) => [r.task.id, r.lastSafeStart]));
    expect(safe.quiz).toBe(1); // 2 h fits on day 1 alone
    expect(safe.essay).toBe(3); // days 3 and 4 give 4 h
    expect(p.rows[0].task.id).toBe('quiz');
  });

  it('accounts for other work when finding the last safe start', () => {
    // Both due day 2, 2 h a day: 6 h of work in 6 h of time. Either one can wait a day, but only
    // if the other one fills today, so each date holds only when everything else follows the plan.
    const p = makePlan({ today, week: every(2), buffer: 1, tasks: [t('a', 2, 3), t('b', 2, 3)] });
    expect(p.feasible).toBe(true);
    expect(p.rows.map((r) => r.lastSafeStart)).toEqual([1, 1]);
    expect(p.days[0].work.reduce((s, w) => s + w.hours, 0)).toBe(2);
    // No spare time, so taking today off would break the plan.
    expect(p.spare).toEqual({ date: addDays(today, 2), hours: 0 });
    expect(makePlan({ today, week: every(2), buffer: 1, skipToday: true, tasks: [t('a', 2, 3), t('b', 2, 3)] }).feasible).toBe(false);
  });

  it('reports the worst shortfall when nothing works', () => {
    const p = makePlan({ today, week: every(1), buffer: 1, tasks: [t('big', 2, 5), t('later', 9, 1)] });
    expect(p.feasible).toBe(false);
    expect(p.rows.every((r) => r.lastSafeStart === null)).toBe(true);
    expect(p.shortfall).toEqual({ date: addDays(today, 2), need: 5, have: 3 });
    expect(p.spare).toBeNull();
  });

  it('applies the time buffer and rounds up to half hours', () => {
    const p = makePlan({ today, week: every(3), buffer: 1.5, tasks: [t('lab', 0, 1.1)] });
    expect(p.rows[0].slots).toBe(4); // 1.65 h -> 2 h
    expect(p.days[0].work).toEqual([{ id: 'lab', hours: 2 }]);
  });

  it('uses weekday hours and can skip today', () => {
    // Monday 0 h is forced by skipToday, Tuesday has 1 h in this week.
    const week = [0, 2, 1, 2, 2, 2, 0];
    const p = makePlan({ today, week, buffer: 1, skipToday: true, tasks: [t('x', 1, 1)] });
    expect(p.feasible).toBe(true);
    expect(p.days[0].free).toBe(0);
    expect(p.days[1].work).toEqual([{ id: 'x', hours: 1 }]);
  });

  it('sets overdue work aside', () => {
    const p = makePlan({ today, week: every(2), buffer: 1, tasks: [t('old', -1, 2), t('new', 3, 1)] });
    expect(p.overdue.map((x) => x.id)).toEqual(['old']);
    expect(p.rows.map((r) => r.task.id)).toEqual(['new']);
  });
});
