# BIO Tutor

BIO Tutor is a Python practice site for Round 1 of the British Informatics Olympiad. It includes a 20-day paper-based curriculum, an official paper and mark-scheme archive, and supplementary drills from the recovered Harness curriculum. The site links to the official papers and hosts original practice exercises with their own cases.

## Develop

Use Node.js 24.

```sh
npm ci
npm run dev
npm run check
npm run build
```

The SvelteKit routes are in `src/routes`. Reusable UI, the curriculum, and the Python worker live in `src/lib`. Python executes in a browser worker. Submissions record the outcome locally, and the app syncs progress to Firestore when a learner unlocks a configured deployment. Python drafts stay in the browser.

## Production

The app uses the Vercel Node adapter. Set production variables in Vercel using the names listed in `.env.example`. Use a named application key from LLM Auth, scoped to the ChatGPT subscription. Access to cloud progress and the tutor uses the same private learner code. Keep both secrets on the server.

The Firestore functions can use Vercel OIDC with a production-project identity and database-scoped permissions. Application Default Credentials can be used for local Firestore development. Use a separate Firestore database for this app.

The default tutor uses GPT-6 Luna with ChatGPT subscription access and fast mode requested. The scenario script checks the public tutor endpoint with the actual question context and reports model, response, and latency.

```sh
node --env-file-if-exists=.env.local scripts/check-tutor.mjs
```
