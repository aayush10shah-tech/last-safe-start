## Inspiration

Every planner I've used shows when work is **due**. None of them tells me when I have to **start**. That date isn't on any syllabus. It depends on everything else due that week and on how much free time I really have. Most weeks, I find out the night before that I should have started on Tuesday.

## What it does

You type in your assignments: a name, a finish-by date, and how many hours you think each will take. Then you say how much free time you have on each day of the week. Last Safe Start shows:

- **A departure board.** Every assignment is listed by its *last safe start*: the latest day you can begin it and still finish everything on time. The board shows how many days each one can wait, and the most urgent sits at the top.
- **Spare time.** It tells you how many hours you have left over before your tightest deadline, and whether you could take today off and still finish.
- **Tonight's plan,** plus a day-by-day schedule that fits inside your free time.
- **When no plan fits,** it says so plainly, for example: "By the end of Fri, Dec 18 you need 14.5 h of work but have only 13 h free." You find out early, while there's still time to find hours, cut scope or ask for an extension.
- **"What if I skip today?"** One checkbox shows what taking tonight off does to every date.
- **An estimate buffer.** People usually underestimate how long work takes, so you can add 25% or 50% to every estimate.

**Who it's for:** any student juggling several deadlines at once. It's free, works on a phone, needs no account, and your list never leaves your browser.

## How I built it

The core is a small scheduling algorithm in TypeScript (`src/plan.ts`):

1. Work is counted in half-hour blocks, so every sum is exact.
2. **Earliest deadline first (EDF).** Each day, your free time goes to the unfinished assignment that is due soonest. With one person and work that can be split across days, EDF finishes everything on time whenever *any* schedule can. So if EDF runs late, no plan exists, and the app can say that with confidence.
3. **Last safe start.** For each assignment, the app pushes its start later one day at a time and re-runs EDF. It keeps the last day where everything still finishes. Starting later only removes options, so walking backward from the finish-by date finds the answer.
4. **Shortfall and spare time.** For each finish-by date, the app compares the work due by then with the free time until then. When something doesn't fit, the worst gap is the shortfall. When everything fits, the smallest gap is your spare time. Skipping today works only if that spare time is at least today's free hours.

The interface is React and TypeScript, built with Vite and hosted on GitHub Pages. The look is a yellow station departure poster, because a *last safe start* is like the last train you can catch. Tests in Vitest cover the planner: last safe starts, assignments competing for the same days, shortfalls, the buffer and rounding, weekday hours, skipping today, and overdue work. There's no server. Your list is saved in localStorage, and a Content-Security-Policy blocks the page from contacting other sites.

## Challenges I ran into

The biggest one was a logic bug I didn't expect. Each "last safe start" is worked out for one assignment at a time, assuming the others follow the plan. In a week with zero spare time, every assignment said "can wait 1 day". Each one really could, but only if the others filled today. So the board looked relaxed when skipping today would break the plan. I fixed this by adding the spare-time check, which looks at the whole week at once, plus a clear warning: "Taking today off would break the plan." I also fixed a number-input glitch (typing turned "0" into "05") and a phone layout that scrolled sideways.

## Accomplishments that I'm proud of

When the app says "no plan fits", that's a fact about your week and not a guess. EDF is optimal for this kind of problem, so the board can give a firm answer.

## What I learned

How deadline scheduling works, why EDF is optimal for one worker with splittable tasks, and that a number that's right for one item can still mislead when you look at a whole week.

## Limits and what's next

- It's only as good as your hour estimates. The buffer helps but doesn't fix this.
- Every hour counts the same. It doesn't know that you focus better on weekends, or that some work can't be split up.
- Free time repeats every week. One-off busy evenings have to be entered by changing that day's hours.

Next, I'd add one-off days off, a way to log hours you actually spent (so your buffer learns from you), and a calendar export.

## Built with and credits

React, TypeScript, Vite, Vitest, GitHub Pages, and the fonts Barlow Condensed and Atkinson Hyperlegible (via Fontsource). For the demo video: Playwright to record the screen, Kokoro text-to-speech for the narration voice, and ffmpeg. All project code was written during the hackathon (Dec 12, 2026). The MIT LICENSE text and the GitHub Pages deploy workflow were copied from an earlier project of mine. The example assignments are made up.

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI.
