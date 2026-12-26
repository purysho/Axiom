# Classroom pilot kit

A small, low-risk first trial of Axiom with a real class, plus an honest list of what one session can and cannot tell us. A pilot is **not** an efficacy study and does not replace educator review of the baseline rules.

## Before the session

- Pick one or two objectives you would teach anyway (for example `FRA.ADD.UNLIKE` and `ALG.EQ.LINEAR`). Avoid introducing new content during the trial.
- Use Axiom for **formative practice only** — not for grades, reports or summative decisions. The 11 misconception rules are baseline seed content pending educator review and are labelled review-pending in the app.
- Have a fallback: export a frozen assignment as standalone offline HTML, or print the worksheet (with its separate answer key) from Teacher Studio, so the lesson still works if devices or Wi-Fi fail.
- Devices: each browser or desktop app stores its own data locally (IndexedDB). No account or class list is needed. **Guest mode** writes nothing to the device and is recommended on shared devices.
- Do not enter students' real names into files you plan to share or export.
- Open the live web app once on each device beforehand so the service worker can cache it for offline use.

## Suggested 25–30 minute session

| Time | Step | What the teacher does |
|---|---|---|
| 0–3 min | Warm-up | Pose one problem on the board or in **Classroom Mode**; students answer on mini-whiteboards. |
| 3–8 min | Whole-class talk | Classroom Mode: show a frozen revision, reveal worked steps one at a time, ask students to predict the next line. |
| 8–20 min | Individual practice | Students open **Student** (guest mode), choose the assigned objective and level, and enter their working line by line — not just the answer. |
| 20–25 min | Probe conversations | Where the app shows a **candidate** diagnosis and a probe, students answer the probe and discuss in pairs. Remind them that a candidate is a question to test, not a verdict. |
| 25–28 min | Wrap-up | Share one or two common errors without names; collect an exit ticket on paper. |

## What to observe (record on the day)

- Objective, level, year group, number of students, device and browser (no student names).
- Did students enter working lines, or only answers? Roughly how many?
- Where did a **candidate** diagnosis or probe appear, and did students treat it as something to test?
- Did the "review pending" labels get noticed, or cause confusion?
- Technical issues: loading, offline behaviour after the first load, export, print, keyboard or screen-reader barriers, time lost.
- Anything mathematically wrong or age-inappropriate in a rule, probe, hint or worked step — quote the rule ID (for example `AX-MIS-FRA-001`) if shown.
- What you would change before using it again.

## Feedback questions

**Teacher (5 minutes, after the lesson)**

1. Which parts worked as intended, and which did not?
2. Did the candidate/probe wording lead to useful mathematical talk? Give one example.
3. Was anything mathematically incorrect or pitched at the wrong level?
4. How long did setup and troubleshooting take?
5. Would you use it again for this objective? Why or why not?

**Students (show of hands or exit slip — no names)**

1. Could you tell what the app wanted you to do next?
2. When the app said a cause was only a *candidate*, did you understand what that meant?
3. Was anything hard to read, hear, reach or use?
4. One thing to keep; one thing to change.

## Privacy and data handling

- Do not collect student names, student IDs or identifiable work in pilot notes.
- Response and assignment exports are plain JSON files. Keep them on the school device, anonymise before sharing, and delete them when the pilot is finished.
- Do not post screenshots that show student names or free-text work.

## What one pilot can and cannot tell us

- **Can:** reveal usability problems, confusing wording, device or accessibility barriers, timing, and specific mathematical or pedagogical errors in a rule, probe, hint or worked step.
- **Cannot:** show that Axiom improves attainment, that evidence states M0–M4 are calibrated, or that a rule is valid at scale. Those need educator review and a proper evaluation (see the T06 gate described in [`docs/DECISIONS.md`](DECISIONS.md)).

## Where to record the outcome

- Open an issue using the **Classroom pilot / content feedback** template, or append a short, anonymised summary to [`HANDOFF.md`](../HANDOFF.md) under "Pilot notes" (date, objective, year group, what worked, what to fix).
- If the pilot exposes a problem in a specific rule, quote its rule ID so the review pack can be updated and regenerated (`npm run review:pack`).
