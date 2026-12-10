# BIO problem content

Follow [docs/PROBLEM_FORMULATION.md](docs/PROBLEM_FORMULATION.md) when adding or editing problem statements, examples, grading tests, or source references.

# Loading and layout

- Render navigation and the page shell before independent data arrives. Keep pending, loaded, and error content in the same layout slots, sized for the text and controls they hold.
- Distinguish pending and unavailable data from a confirmed empty result. Use placeholders while loading and keep verified, account-scoped cached values available when live sync fails.
- For changes to delayed content near the top of the page, verify a full reload at narrow and desktop widths with delayed data. Use Chrome layout-shift events and check that existing navigation and controls keep their positions.

# Color and contrast

- Check every UI change in light and dark mode. Use the existing palette tokens wherever possible, choose colors that fit the surrounding page, and verify readable contrast against the actual background in both modes.
- Pair status colors with text or another visible cue so their meaning stays clear without color.

# Compatibility and migrations

- Prefer one clean implementation and remove obsolete routes, aliases, and code paths when replacing them.
- Reserve backward compatibility for changes that affect substantial existing user data. Prefer a data migration that leaves the simpler design in place and lets you remove the old code.

# BIO releases

- Keep the production version in `package.json` and `package-lock.json`. For each production release, bump it once with `npm version <major|minor|patch> --no-git-tag-version`.
- Bump PATCH for fixes and small refinements, MINOR for compatible features, and MAJOR for breaking changes to user workflows, stored data, or public APIs. Reset the lower components when bumping MINOR or MAJOR.
- Vercel deploys pushes to `main`. After verifying the production deployment, tag the exact release commit `vMAJOR.MINOR.PATCH` and push that tag to GitHub.
- Vite embeds the package version, UTC build time, and commit SHA at compilation. Use the Git SHA supplied by Vercel for deployments. The account menu shows the short SHA and copies the full SHA.
