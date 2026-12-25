# Contributing to GitFetch

Thanks for taking the time to contribute! Bug reports, ideas, docs fixes and code are all welcome.

> 🇹🇷 Türkçe yazabilirsiniz. Issue'lar ve PR'lar Türkçe ya da İngilizce olabilir.

## Where to start

- Browse the [open issues](https://github.com/yigitardakidiman/gitfetch-readme-generator/issues). The ones labelled [`good first issue`](https://github.com/yigitardakidiman/gitfetch-readme-generator/labels/good%20first%20issue) are small and well scoped.
- Leave a comment on an issue before you start, so two people don't work on the same thing.
- For a larger change (a new feature, a new API parameter, a refactor), open an issue first and describe the idea. It saves you from writing code that may not fit.
- Found a bug? Open an issue with the embed URL or Studio steps that reproduce it, what you expected and what happened.

## Local setup

Requires **Node.js ≥ 20.9**.

```bash
git clone https://github.com/<your-username>/gitfetch-readme-generator.git
cd gitfetch-readme-generator
npm install
cp .env.example .env.local   # optional
npm run dev                  # http://localhost:3000
```

`GITHUB_TOKEN` in `.env.local` is optional. Without it `/api/svg` and the Studio import are limited to 60 GitHub API requests per hour, which is usually enough for local work. A read-only token raises it to 5,000.

Useful pages while developing:

- `http://localhost:3000/studio`: the visual editor
- `http://localhost:3000/api/svg?user=octocat&theme=matrix`: the SVG card
- `http://localhost:3000/api/badge?label=Website&theme=dracula`: a link dock badge

## Project layout

| Path | What lives there |
|---|---|
| `app/api/svg/route.js` | The `/api/svg` endpoint |
| `app/api/badge/route.js` | The `/api/badge` endpoint |
| `app/api/github-user/route.js` | Profile data for the Studio import |
| `app/studio/` | The Studio page |
| `components/` | Studio UI components |
| `lib/` | Core logic: ASCII engine, SVG exporter, config codec, limits, GitHub API |
| `tests/` | Unit tests (`node --test`) |

Most logic lives in `lib/` and can be tested without a browser.

## Before you open a pull request

```bash
npm run lint    # no ESLint errors or warnings
npm test        # all tests must pass
npm run build   # the production build must succeed
```

GitHub Actions runs the same three commands on every pull request.

Please also:

- **Keep PRs small and focused.** One fix or feature per PR is much easier to review.
- **Add or update tests** in `tests/` for changes to `lib/` or the API routes.
- **Don't break existing embeds.** People have GitFetch URLs in their READMEs. Existing query parameters and `config` values must keep rendering the same card. If you change the config format, keep decoding the old one.
- **Mind the URL length.** GitHub's image proxy rejects image URLs longer than about 4 KB, so new options should not make embed URLs much longer.
- **Update the docs** (`README.md` and `README.tr.md`) when you add or change a parameter, theme or feature. If you don't speak Turkish, update the English README and mention it in the PR; we'll handle the translation.
- For UI changes, add a screenshot or short clip to the PR.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add solarized theme
fix: clamp asciiWidth in /api/svg
docs: explain the link dock parameters
test: cover invalid badge colors
chore: bump next to 14.2.x
```

## Pull request flow

1. Fork the repo and create a branch: `git checkout -b fix/short-description`
2. Make your change, run `npm run lint`, `npm test` and `npm run build`
3. Push and open a PR against `main`, linking the issue (`Closes #12`)
4. A maintainer will review it. Small follow-up commits are fine; no need to squash.

Merged contributors are listed in the README. Thank you! 💜

## License

By contributing, you agree that your contributions are licensed under the [MIT License](./LICENSE).
