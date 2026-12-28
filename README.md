# Undergraduate Journal of Law & Politics

> **Ideas that move the world.**

[![CI](https://github.com/RobBundy2002/UJLP/actions/workflows/ci.yml/badge.svg)](https://github.com/RobBundy2002/UJLP/actions/workflows/ci.yml)
[![Build and Deploy UJLP](https://github.com/RobBundy2002/UJLP/actions/workflows/deploy.yml/badge.svg)](https://github.com/RobBundy2002/UJLP/actions/workflows/deploy.yml)
[![Website](https://img.shields.io/badge/website-ujlawandpolitics.org-0a1728)](https://ujlawandpolitics.org/)

The Undergraduate Journal of Law & Politics (UJLP) is a University of Virginia publication dedicated to serious inquiry, open horizons, and the next generation of legal and political thinkers.

We create space for undergraduate writers to ask difficult questions, follow evidence wherever it leads, and connect legal doctrine to the larger worlds of history, philosophy, economics, public policy, and human experience. The result is scholarship that is rigorous without being narrow—and a community that believes thoughtful disagreement is part of the work.

**[Explore the journal](https://ujlawandpolitics.org/journal)** · **[Join the team](https://ujlawandpolitics.org/jointheteam)** · **[Follow us on Instagram](https://www.instagram.com/ujlawandpoliticsatuva/)**

---

## Screenshots

### Home

![UJLP home page](docs/screenshots/home-desktop.png)

### Journal

![UJLP journal page](docs/screenshots/journal-desktop.png)

### Article reader

![UJLP article page](docs/screenshots/article-desktop.png)

### Issue landing page

![UJLP issue landing page](docs/screenshots/issue-desktop.png)

### Digital book reader

![Volume 1, Issue 1 book reader](docs/screenshots/book-desktop.png)

### Meetings and events

![UJLP meeting archive, before recaps are published](docs/screenshots/announcements-desktop.png)

### Mobile

![UJLP mobile home page](docs/screenshots/home-mobile.png)

Screenshots show a dated local source snapshot. The meeting archive uses an empty fixture, not production data. See the [visual history](CHANGELOG.md#visual-history) and [snapshot manifest](docs/changelog-assets/history-screenshots/2026-12-03/manifest.json) for provenance.

## Current site features

- Open an issue cover or choose **Open book reader** for the two-page desktop book. On mobile, open or download the complete issue PDF. Includes corner page turns, search, citation previews, contributor panels, ribbons, text highlights, and comments that link to passages.
- Signed-in **My Bookshelf** with saved issues, followed authors, and per-issue notebooks. Highlights and notes are stored in the current browser. Readers can copy a note with its issue link to share it.
- Author follows and public article discussions use Supabase, with authenticated posting and owner-scoped follow records. Schema: [journal-community.sql](docs/journal-community.sql). Apply the schema for new deployments and rerun it on existing deployments to add passage links.

- Public journal, permanent issue pages, complete-issue PDF downloads, and author profiles.
- Paper-style online reading by default, with an optional original PDF view, section navigation, and 88 citation previews across the two published articles.
- Public [meeting and event recaps](https://ujlawandpolitics.org/announcements): approved recordings, slides, notes, resources, and follow-up questions, inside Announcements, with direct admin file uploads, private drafts, and publishing controls.
- Search suggestions from the publication and current-team data, topic-aware search, grid browsing, article detail and author panels, and a year-grouped issue archive.
- Browser-local saved articles, recently viewed articles, retained archive filters and back-navigation position. These preferences do not sync between devices.
- Online-reader passage links, previous/next article navigation, and public author publication lists. Articles open online in the paper theme; original PDFs remain available in the format tabs.
- Current team directory and a separate “Team year by year” section backed by `src/Data/people.js`. The archive offers 2025–26 (the current executive team without Casey, plus Richard; Will was Executive Editor) and 2024–25 (Sam Burnett, Derek Tsai, Shelby Eliasek, and Rob Bundy). The current year stays in the main team section.
- Announcement category filters and downloadable all-day calendar entries. The calendar asks for the actual event date when the announcement has no stored event date.
- UJLP Network gives signed-in members a Home feed with a post composer and upcoming calendar, plus Directory, Calendar, Resources, Weekly Tasks, and Notifications. Resources includes the searchable Bluebook Quick Reference.
- Affiliation review requests, admin confirmation/revocation, and explicit verified or self-reported labels. Backend migration is required; existing profiles are not automatically verified.

For backend setup and rollout checks, see [community features](docs/community-features.md) and the [alumni database setup](docs/alumni-database-setup.md). These repository changes do not apply migrations or publish the site automatically.

See the [v3.5.0 release notes](CHANGELOG.md) and [whole-site architecture](docs/ARCHITECTURE.md).

## Our purpose

UJLP expands opportunities for undergraduate legal research and writing at the University of Virginia. We publish long-form articles, cultivate editorial craft, and bring students together around the questions that shape institutions and public life.

Our work is grounded in a few simple convictions:

- Curiosity should be taken seriously.
- Strong arguments begin with careful research.
- Law is inseparable from politics, history, culture, and lived experience.
- Undergraduate scholarship deserves a real audience.
- Good editing is collaboration, not gatekeeping.

## What we publish

Our journal explores the intersection of law and politics across a growing range of subjects, including:

**Civil rights and constitutional law** · **Education law** · **Public policy** · **Legal history** · **Political theory** · **Criminal law** · **Economics and institutions**

Recent work includes Derek Tsai’s *Unequal Opportunity: Desegregation at the University of Virginia School of Law, 1950–1960* and Shelby Eliasek’s *Schoolhouse Secrets: Parental Rights and Gender Identity Disclosure in the American Classroom*.

Read the latest work in the [journal](https://ujlawandpolitics.org/journal), browse the [archives](https://ujlawandpolitics.org/journal/index), or visit an author’s profile to learn more about the research behind each piece.

## A student-led editorial community

UJLP is built by students who care about both ideas and the craft required to communicate them well. Writers develop original research and arguments. Editors test claims, sharpen structure, verify authorities, and help each piece reach its fullest form. Our leadership team supports the editorial process, organizes the Journal’s operations, and creates opportunities for members to learn from one another.

The Journal is a place to publish, but it is also a place to practice: close reading, source evaluation, citation, persuasive writing, constructive criticism, project management, and intellectual generosity.

## Find your place in the conversation

Whether you are developing your first research question, polishing a draft, looking for an editorial community, or simply interested in the ideas our members are pursuing, there is a place for you here.

**[Meet the team](https://ujlawandpolitics.org/about)** · **[Submit your work or apply](https://ujlawandpolitics.org/jointheteam)** · **[Contact UJLP](mailto:ujlawandpolitics@gmail.com)**

## Visit the publication

The live journal is available at **[ujlawandpolitics.org](https://ujlawandpolitics.org/)**.

You can also find UJLP on [Instagram](https://www.instagram.com/ujlawandpoliticsatuva/) and [LinkedIn](https://www.linkedin.com/company/undergraduate-journal-of-law-politics/).

---

## For contributors

This repository contains the React application that powers the UJLP website. The site includes the journal, article readers, author profiles, public meeting recaps, announcements, team information, and an authenticated member network.

### Technology

| Area | Stack |
| --- | --- |
| Frontend | React 19 |
| Routing | React Router |
| Build tooling | Vite / Vitest |
| Deployment | GitHub Pages |
| CI/CD | GitHub Actions |
| Content | Structured JavaScript metadata, extracted article text, and static PDFs |
| Member data and meeting recaps | Supabase Auth, Postgres, and Row Level Security; local preview when unconfigured |
| Domain | ujlawandpolitics.org |

### Architecture

```text
src/Data/journalData.js
        |
        |-- issues
        |-- authors
        |-- articles
        |-- research areas
        |
        v
     React UI
   /    |     \
Journal Search Article pages
                 |
                 v
            PDF assets
```

### Run locally

```bash
npm install
npm start
```

The development server runs at `http://localhost:3000`.

### Validate and build

```bash
npm run validate
npm test
npm run build
npm run test:reading
npm run test:community
```

`npm run validate` checks the journal metadata, article routes, author routes, research-area references, and PDF asset references before production builds run.

### One-command development setup

With Node and npm installed, run `npm run ujlp -- setup`. It installs the lockfile dependencies and opens a loopback-only fixture server. Visit [the developer gallery](http://127.0.0.1:3000/__dev) for account roles and component states. Pass `--port 3002` if you already have a server on port 3000.

See [developer tools and release checks](docs/DEVELOPMENT.md) for the local database, debugger, and report commands.

### Refresh screenshots and preserve history

```bash
npm run build
npm run screenshots
```

The screenshot command serves the local build automatically, refreshes `docs/screenshots/`, and saves a dated snapshot plus a source-commit/working-tree manifest under `docs/changelog-assets/history-screenshots/YYYY-MM-DD/`. Backend data is replaced with empty fixtures; private member information is not captured. Set `SCREENSHOT_DATE=YYYY-MM-DD` to label a snapshot or `SCREENSHOT_BASE_URL` to use an existing local server.

### Deployment

Production deploys are handled by GitHub Actions, not by a local `gh-pages` publish command.

Every push to `main` runs:

```text
npm ci
npm run validate
npm test
npm run build
GitHub Pages artifact upload
GitHub Pages deployment
```

Direct pushes to `main` run the standalone CI checks and the production deployment workflow. Pull requests to `main` run validation, test, and build checks without deploying.

GitHub Pages should be configured in the repository settings to use **GitHub Actions** as the Pages source. The custom domain is stored in `public/CNAME`, so Vite copies it into `build/CNAME` during production builds and the Pages artifact includes it automatically.

### Project notes

- `src/Data/journalData.js` contains shared issue, article, and research-area metadata.
- `src/ArticlePages/` contains full article views and PDF readers.
- `src/GeneralPages/` contains the primary public-facing pages.
- `src/Components/` contains reusable navigation, search, journal, and editorial components.
- `src/Styling/` contains the site’s visual system and responsive layouts.
- `scripts/validate-content.js` guards against broken journal metadata and missing PDF assets.
- `scripts/capture-screenshots.js` refreshes README screenshots and dated visual-history snapshots.
- `docs/community-features.sql` and `docs/community-storage.sql` contain the recap, protected affiliation review, and private file-bucket migrations for the existing Supabase project.
- `docs/community-features.md` documents rollout, permissions, and verification workflows.

### Repository maintenance

- Dependency update PRs are managed monthly by Dependabot.
- The `main` branch is intended to be the source of truth for production.
- Generated dependencies, local IDE files, and production build output are ignored by Git.

## Contact

For submissions, partnerships, questions, or general correspondence:

**ujlawandpolitics@gmail.com**

---

© 2026 Undergraduate Journal of Law & Politics at the University of Virginia. All rights reserved.

Website designed by [Rob Bundy](https://www.linkedin.com/in/rob-bundy-192035223/).

## Repository automation

See [automation setup and workflows](docs/REPOSITORY_AUTOMATION.md) for visual PR comparisons, database permission checks, deployed-site checks, weekly maintenance, release notes, secret scanning, and accessibility reports. The [generated repository reference](docs/REPOSITORY_REFERENCE.md) lists current commands, browser configuration names, routes, and content counts.

Stage new article text files and public PDFs before running `npm run docs:generate` so the inventory includes them and excludes local drafts. Commit the updated reference with your changes. CI checks documentation drift with `npm run docs:check`. Automation reports are workflow artifacts rather than generated commits.
