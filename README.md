# BIO

Python practice for Round 1 of the British Informatics Olympiad. The course builds from Python fundamentals through simulation, search and counting, then timed mixed practice. Its techniques are grounded in the 2007–2026 papers and mark schemes. The exercise library contains runnable Python, written self-checks, and supplementary LeetCode and Codeforces links. The official papers remain available in a reference archive.

## Develop

Use Node.js 24.

```sh
npm ci
npm run dev
npm run check
npm run build
```

The SvelteKit routes are in `src/routes`. Reusable UI, the curriculum, and the Python worker live in `src/lib`. Python runs in a browser worker. Guest progress stays in the browser. Signed-in accounts sync their own progress to Firestore. Python drafts stay in the browser, scoped to the account and question.

A first accepted submission earns 1 XP. Two new solves on the same local date qualify the day, and the third earns 1 bonus XP. A Monday–Sunday week qualifies when it contains a qualifying day. Run the calendar and scoring tests with `node --test scripts/progress-activity.test.mjs`. To check keyboard indentation and undo in Chrome, start the local app and run `BIO_TEST_ORIGIN=http://localhost:5173 npm run test:editor`.

## Production

The app uses the Vercel Node adapter. Set production variables in Vercel using the names listed in `.env.example`. Enable Google in Firebase Authentication and authorize the app's domain. The server starts the redirect at `/auth/start`, exchanges the result with Firebase over REST at `/auth/continue`, and issues a signed HttpOnly session. The browser uses no Firebase SDK. Set `AUTH_SESSION_SECRET` to at least 32 random characters.

The Firestore functions can use Vercel OIDC with a production-project identity and database-scoped permissions. Application Default Credentials can be used for local Firestore development. Use a separate Firestore database for this app.

Signed-in Google users can ask questions from any page. In the editor, asking about a failed test attaches the selected input, expected and actual output, and the code used for that run. Use a server-only application key from LLM Auth scoped to the ChatGPT subscription. The default model is GPT-6.2 Sol with fast mode requested. The scenario script reports the provider model, response, and latency. Run it against a loopback development server started with the LLM Auth settings and no Firebase credentials.

```sh
node scripts/check-tutor.mjs
```
