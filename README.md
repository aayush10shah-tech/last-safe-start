# Last Safe Start

**Live:** https://aayush10shah-tech.github.io/last-safe-start/

Type in your assignments, when each must be finished, and how many hours you think it takes. Add how much free time you have on each day of the week. Last Safe Start tells you:

- **the last day you can start each assignment** and still finish everything on time, shown like a departure board, soonest first;
- **what to do tonight**, and a day-by-day plan;
- **how much spare time you have** before your tightest deadline, and whether you can take today off;
- **when no plan fits**, the date where you fall short and by how many hours, so you can ask for an extension early instead of the night before.

"What if I skip today?" shows what happens to every date if you take tonight off.

Built for BUILD 4 ALL (CS4ALL, Dec 5–12, 2026). Everything was written during the hackathon. The LICENSE text and the GitHub Pages workflow were copied from an earlier project of mine.

## Who it is for

Students with several deadlines at once. Most planners list due dates. A due date doesn't tell you when you have to *start*, and that depends on everything else due that week. That is the question this app answers.

## How it works

- Work is counted in half-hour blocks.
- **Plan: earliest deadline first.** Each day, your free time goes to the unfinished assignment that is due soonest. With one person and work that can be split across days, this order finishes everything on time whenever any plan can. So if it fails, no plan exists, and the app says so.
- **Last safe start.** For each assignment, the app tries later and later start days and re-runs the plan. It keeps the last day where everything still finishes. Each date assumes you follow the plan for the other assignments.
- **Shortfall.** When nothing fits, the app checks each finish-by date and compares the work due by then with the free time until then. It reports the worst gap.
- **Spare time.** When a plan fits, the same check gives the smallest amount of free time left over before any finish-by date. Taking today off works only if that is at least today's free time.
- **Estimate buffer.** People tend to underestimate how long work takes, so you can add 25% or 50% to every estimate.

The code: [`src/plan.ts`](src/plan.ts) is the planner and [`tests/plan.test.ts`](tests/plan.test.ts) has its tests. The interface is in [`src/App.tsx`](src/App.tsx).

Stack: React, TypeScript, Vite, Vitest, GitHub Pages. No server and no accounts. Your list is saved only in your browser's localStorage, and a Content-Security-Policy blocks requests to other sites.

## Limits

- It only knows what you type in. If your hour estimates are wrong, the dates are wrong too. The buffer helps but doesn't fix this.
- It treats every hour as equal. It doesn't know that you focus better in the afternoon, or that some work can't be split up.
- Free time is set per weekday and is the same every week. To block out one evening, use "skip today" or lower that day's hours.
- The example assignments are made up.

## Run it

```
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI.

## License

MIT
