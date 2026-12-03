# BIO

Python practice for Round 1 of the British Informatics Olympiad. The curriculum draws on the 2007–2026 papers. Short exercises introduce the skills behind Q1, Q2 and Q3 before combining them in harder problems. Selected Codeforces and LeetCode problems run locally with BIO-style input, output, public examples and additional checks.

## Practice

Choose **Continue with Google** to enter. Any Google account can practise. Each exercise starts with a blank Python editor. Python runs in a browser worker. Drafts stay on the device, scoped to the account and exercise, and submissions sync to Firestore.

Text problems open in a dedicated workspace with an answer editor, Python scratchpad and Ask. A related coding problem links directly to its follow-up. The problem timer shows active time. Open it to see sessions and short interruptions. A return after at least ten minutes begins a new session.

Ask saves conversations to the signed-in account. Each exercise and written question has its own history. Other pages share a general conversation. Asking about a failed run attaches that run's code and result. New starts a separate thread, and History reopens earlier threads.

Paper practice offers a separate three-hour sitting for each year. A sitting saves the three programs and the written answers, locks Ask, and freezes answers on hand-in or expiry. The official mark scheme is available for self-marking afterwards.

The first accepted submission for each exercise earns 1 XP. Two new solves on a local date qualify the day for the streak. The third earns 1 bonus XP. A Monday–Sunday week qualifies when it contains a qualifying day.

## Activity and recommendations

The student site records signed-in practice activity, including time on screen, editor changes, run and submission outcomes, time in Ask, and interruptions. Students can record a reason when they return or skip the question. Optional reminders use browser notifications. The supervisor report reads counts and durations. Quiet time with the editor open is an estimate of thinking time. Activity records exclude source code, chat text, individual keystrokes and other sites visited.

Each signed-in submission schedules a Vercel Workflow. It uses recent attempts, Ask conversations and recorded activity to select a suitable exercise with GPT-6.2 Sol at xhigh reasoning effort. Jobs and results are stored per attempt. The interface can show an immediate curriculum-based suggestion while the analysis runs.

## Develop

Use Node.js 24.

```sh
npm ci
npm run dev
npm run check
npm run build
```

Run `npm test` with Chrome installed. The suite runs one test file at a time. To include the database and cross-device scenarios, set `FIRESTORE_EMULATOR_HOST` to a running loopback Firestore emulator. The live model comparison is enabled separately with `BIO_LIVE_RECOMMENDATION=1` and the LLM Auth settings.

SvelteKit routes live in `src/routes`. Shared UI, curriculum, Python runner and server integrations live in `src/lib`. The background job entry point is in `src/workflows`. Test scripts in `scripts` cover scoring, the browser editor, Ask, paper sittings, recommendations, activity and supervisor access. Firestore integration tests use the official emulator.

## Deploy

The two sites deploy from this repository to separate Vercel projects using Node.js 24. Both use server-side Firebase Authentication REST calls. `/auth/start` redirects to Google and `/auth/continue` completes sign-in. Each hostname must be authorized in Firebase and configured for the Google OAuth callback. Cookies are host-only.

- **andrew.eviworld.com** uses the student configuration in `.env.example`, a session signing secret of at least 32 random characters, and a Vercel OIDC identity with access to the named Firestore database. Ask and background analysis use the server-side LLM Auth application key for the ChatGPT subscription.
- **andrew-supervisor.eviworld.com** uses `SUPERVISOR_APP=1`, the Firebase web API key, and a separate Vercel OIDC identity with read-only access to the same database. The server verifies the Google/Firebase ID token and checks the email against `SUPERVISOR_EMAILS`. Set the comma-separated addresses as a sensitive production variable on this project. An empty list denies access to every account.
