Title: Last Safe Start
Tagline: Type in your homework. It tells you the last day you can start each assignment and still finish everything on time, given the free time you really have.
Built with: react, typescript, vite, vitest, github-pages, playwright, ffmpeg, kokoro-tts, claude-code
Links: https://aayush10shah-tech.github.io/last-safe-start/ , https://github.com/aayush10shah-tech/last-safe-start
Video: https://youtu.be/g8ZiX0_L-gU
---
**Suggested tracks:** App/Software Development · Support and Empower

## The educational problem

Students are told when work is **due**, but not when they have to **start** it. That date isn't on any syllabus: it depends on everything else due that week and on how much free time the student really has. Without it, the usual way to find out that a week doesn't fit is the night before a deadline, when it is too late to ask for help, cut scope or request an extension. Planning backward from deadlines is a skill that is rarely taught directly.

## The solution

You type in your assignments (a name, a finish-by date and an hour estimate) and your free time on each day of the week. Last Safe Start shows:

- **A departure board.** Every assignment is listed by its *last safe start*: the latest day you can begin it and still finish everything on time, with how many days it can wait. The most urgent is at the top.
- **Spare time.** How many hours are left over before your tightest deadline, and whether you could take today off and still finish.
- **Tonight's plan,** plus a day-by-day schedule that fits inside your free time.
- **When no plan fits,** it says so plainly, for example: "By the end of Fri, Dec 18 you need 14.5 h of work but have only 13 h free." That warning comes days early, while there is still time to act.
- **"What if I skip today?"** One checkbox shows what taking tonight off does to every date.
- **An estimate buffer.** People usually underestimate how long work takes, so you can add 25% or 50% to every estimate.

It is free, works on a phone, needs no account, and the list never leaves the browser.

## How I made it

- Work is counted in half-hour blocks, so every sum is exact.
- **Earliest deadline first (EDF).** Each day, free time goes to the unfinished assignment due soonest. For one person with work that can be split across days, EDF finishes everything on time whenever any schedule can, so if EDF runs late, no plan exists and the app can say so with confidence.
- **Last safe start.** For each assignment, the app pushes its start later one day at a time and re-runs EDF, keeping the last day where everything still finishes.
- **Spare time and shortfall.** For each finish-by date, it compares the work due by then with the free time until then. A whole-week spare-time check catches the case where every assignment "can wait a day" only if the others fill today.
- React + TypeScript + Vite on GitHub Pages; the list is saved in localStorage, and a Content-Security-Policy blocks the page from contacting other sites.

## Evaluation

What I have measured:

- **6 automated tests pass.** They cover last safe starts, assignments competing for the same days, shortfalls, the buffer and rounding, weekday hours, skipping today, and overdue work.
- **Correctness argument.** Because EDF is optimal for one worker with splittable tasks, "no plan fits" is a fact about the week as entered, not a guess.

What I have **not** measured: real use. Last Safe Start has been tried only with made-up assignments. It has not been used by real students over a real term.

**Planned learning evaluation.** Ask a small group of students to use it for three weeks. Compare, before and with the tool: how many assignments were started after their last safe start, how many were late, and how many hours were worked the night before a deadline. Also ask whether they asked for help or an extension earlier than usual.

## Challenges

Each last safe start is worked out for one assignment at a time, assuming the others follow the plan. In a week with zero spare time, every assignment said "can wait 1 day", which was true for each one alone but not for all of them together. The fix was the whole-week spare-time check and a clear warning: "Taking today off would break the plan."

## Limits

- It is only as good as the hour estimates. The buffer helps but doesn't fix this.
- Every hour counts the same; it doesn't know that some work can't be split up.
- Free time repeats every week. One-off busy evenings have to be entered by changing that day's hours.

## Future plans

One-off days off, logging the hours actually spent (so the buffer learns from the student), and a calendar export.

## Links

- Live: https://aayush10shah-tech.github.io/last-safe-start/
- Code: https://github.com/aayush10shah-tech/last-safe-start
- Video: https://youtu.be/g8ZiX0_L-gU

**Also entered in BUILD 4 ALL (Devpost), where it was built on Dec 12, 2026, and in GenHacks (Devpost, December 2026).** ConstructEd welcomes projects made before the submission period. The MIT LICENSE text and the GitHub Pages deploy workflow were copied from an earlier project. The example assignments are made up. Fonts: Barlow Condensed and Atkinson Hyperlegible (via Fontsource).

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up, slides and demo video. The app itself uses no AI. The video narration is a synthetic voice (Kokoro text-to-speech).
