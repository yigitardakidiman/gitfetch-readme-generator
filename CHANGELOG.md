# Changelog

All notable changes to GitFetch are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Existing embed URLs are treated as public API: a change that stops an existing README embed from rendering is a major version.

## [Unreleased]

### Added

- Cards copied from the Studio link to the GitFetch repository, so people who see a card can find the project. The **Link to GitFetch** button turns the link off. Existing embeds are not affected.
- Links to the site show a preview image on social media and chat apps.

## [1.4.1] - 2026-12-25

### Added

- **Clickable terminal block:** the Studio's Interactive CLI tab can now turn a short script into a `<pre>` block with aligned rows and real links, ready to paste into a README without any image.

### Changed

- Smooth scrolling uses the `lenis` package instead of the deprecated `@studio-freight/lenis`, and `lucide-react` is updated to 1.x. ([#11])

### Fixed

- The Studio's GitHub import no longer fails with a rate limit error on shared networks. Profiles are loaded through the server, which can use `GITHUB_TOKEN`; the browser asks GitHub directly only if that fails. ([#38])

## [1.4.0] - 2026-12-25

### Added

- The landing page links to the GitHub repository and shows its star count, updated every 5 minutes, in the navbar and in its own section.
- ESLint setup, and a GitHub Actions workflow that runs lint, tests and the build on every pull request. ([#10])

### Changed

- GitHub API responses are cached for 15 minutes, so repeated cards for the same user don't use up the rate limit. ([#3])
- Cards are cached by the CDN for 15 minutes instead of 24 hours, and for five minutes when GitHub was unavailable.
- Upgraded to Next.js 16 and ESLint 9. Running the project yourself now requires Node.js 20.9 or newer. ([#2])

### Fixed

- Studio cards with the untouched `username@github` title no longer load the avatar and stats of whoever owns the `username` account on GitHub. This covers existing embeds too. ([#7])
- Repos, stars, followers, following and account uptime stay live in cards made with the Studio. Existing embed URLs pick this up without changes; hand-written rows and cards with a custom title are left as they are. If GitHub is unavailable, the values saved in `config` are shown. ([#5])
- An expired or revoked `GITHUB_TOKEN` no longer breaks GitHub requests; they are retried without it.
- `/api/svg` stops waiting for an avatar after 5 seconds and skips images over 2 MB or 16 megapixels, showing the default ASCII art instead. ([#4])
- `/api/badge` labels can no longer break the SVG with characters XML doesn't allow, or end in half an emoji when shortened. ([#12])

### Security

- The unused image optimization endpoint (`/_next/image`) is turned off, and `nanoid` and `source-map-js` are updated to patched versions. Together with the Next.js upgrade, `npm audit` is clean. ([#2])

## [1.3.0] - 2026-12-20

### Added

- **Link dock:** clickable terminal-style link badges under the card, served by the new `/api/badge` endpoint, with a Studio toggle and ready-to-paste README snippets.
- **Compressed embed config:** Studio now encodes the `config` value as `z1.` + deflate-raw + base64url when that is shorter. Wide ASCII cards that used to exceed GitHub's ~4 KB image URL limit now fit (the largest card went from 14.9 KB to 1.7 KB). ([#6], [#17])
- Studio warns when the embed URL gets too long for GitHub to render. ([#17])
- Studio drafts are saved in the browser and restored on the next visit; drafts and JSON imports are sanitized.
- ASCII engine: image analysis, auto-optimize, background detection and subject cropping; image/text source tabs, paste support and a font size slider.
- Optional `GITHUB_TOKEN` support (raises the GitHub API limit from 60 to 5,000 requests per hour) and an account uptime field.
- Unit tests with `node --test` (`npm test`).
- `CONTRIBUTING.md` and a pull request template. ([#21])

### Changed

- `/api/svg` and Studio share the same card limits: `asciiWidth` is clamped to 20–140 (previously 10–200), up to 100 fields, 200 ASCII lines and 250 columns. Out-of-range values are clamped, not rejected. ([#15])
- The animated background uses a 2D canvas instead of three.js; the `three` dependency was removed.
- README split into English (`README.md`) and Turkish (`README.tr.md`), with a contributors section. ([#18])
- Links and the Studio's fallback origin now point to `gitfetch.kidiman.com`. ([#20])

### Fixed

- Studio only shows "Copied" when the clipboard write actually succeeded, and shows an error otherwise. ([#14])

### Security

- `/api/svg` hardening: username validation, config size and field limits, clamped numeric parameters, and sanitized SVG colors, fonts and themes.

## [1.2.0] - 2026-10-11

### Added

- Redesigned landing page with a live 8-theme switcher.
- Tokyo Night terminal color theme.
- Vector terminal SVG favicon.
- MIT license.

### Changed

- Refined Studio UI and responsive SVG preview.

## [1.0.0] - 2026-08-28

First public version.

### Added

- Neofetch-style SVG card generator (`/api/svg`) that turns a GitHub avatar into ASCII art next to a terminal info panel.
- ASCII engine with edge detection, dithering and custom character sets.
- Studio for editing the card, with GitHub profile import and JSON import/export.
- GitHub API module for profile and repository stats.
- Landing page with a live terminal preview.
- Languages and LinkedIn fields fetched from the GitHub profile. ([#1])

[Unreleased]: https://github.com/yigitardakidiman/gitfetch-readme-generator/compare/v1.4.1...HEAD
[1.4.1]: https://github.com/yigitardakidiman/gitfetch-readme-generator/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/yigitardakidiman/gitfetch-readme-generator/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/yigitardakidiman/gitfetch-readme-generator/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/yigitardakidiman/gitfetch-readme-generator/compare/v1.0.0...v1.2.0
[1.0.0]: https://github.com/yigitardakidiman/gitfetch-readme-generator/releases/tag/v1.0.0
[#1]: https://github.com/yigitardakidiman/gitfetch-readme-generator/pull/1
[#2]: https://github.com/yigitardakidiman/gitfetch-readme-generator/issues/2
[#3]: https://github.com/yigitardakidiman/gitfetch-readme-generator/issues/3
[#4]: https://github.com/yigitardakidiman/gitfetch-readme-generator/issues/4
[#5]: https://github.com/yigitardakidiman/gitfetch-readme-generator/issues/5
[#6]: https://github.com/yigitardakidiman/gitfetch-readme-generator/issues/6
[#7]: https://github.com/yigitardakidiman/gitfetch-readme-generator/issues/7
[#10]: https://github.com/yigitardakidiman/gitfetch-readme-generator/issues/10
[#11]: https://github.com/yigitardakidiman/gitfetch-readme-generator/issues/11
[#12]: https://github.com/yigitardakidiman/gitfetch-readme-generator/issues/12
[#14]: https://github.com/yigitardakidiman/gitfetch-readme-generator/pull/14
[#15]: https://github.com/yigitardakidiman/gitfetch-readme-generator/pull/15
[#17]: https://github.com/yigitardakidiman/gitfetch-readme-generator/pull/17
[#18]: https://github.com/yigitardakidiman/gitfetch-readme-generator/pull/18
[#20]: https://github.com/yigitardakidiman/gitfetch-readme-generator/pull/20
[#21]: https://github.com/yigitardakidiman/gitfetch-readme-generator/pull/21
[#38]: https://github.com/yigitardakidiman/gitfetch-readme-generator/pull/38
