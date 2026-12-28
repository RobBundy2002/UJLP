# Developer tooling

## Start and debug

Use Node 22.22.2+ or 24.15+ to match the test dependencies.

| Command | Use |
| --- | --- |
| `npm run ujlp -- setup` | Install from the lockfile and start the local fixture app. |
| `npm run ujlp -- dev --port 3002` | Start fixtures on a different port. |
| `npm run ujlp -- test` | Run content validation, unit tests, and generated-doc checks. |
| `npm run ujlp -- preview` | Build and serve the static site locally, with backend settings cleared. |
| `npm run test:browser` | Test mobile PDFs, permanent links, overflow, and desktop reader controls against the build. Set `BROWSER=firefox` or `BROWSER=webkit` to change engines. |
| `npm run docs:diagrams` | Render the architecture diagrams to SVG and PNG in `automation-results/diagrams/`. |
| `npm run docs:links` | Check paths, filename case, and anchors in Markdown. Pass a local Wiki checkout as the last argument to check links it points into this repo. |
| `npm run validate:publication` | Check article order, mastheads, page ranges and manuscript text against the supplied files. Compare PDFs page by page when a combined issue PDF exists. Word sources require Python 3.8+ and use the page count saved in the document. See `automation-results/editorial-inventory.md` for the paragraph review. |

The `/__dev` gallery is available in the local fixture server. Switch among guest, member, alum, and admin test accounts. The gallery links to the real reader and portal components and includes empty, loading, and error examples. It uses synthetic data in browser storage and makes no Supabase requests. Use the **Debug UJLP fixture frontend** VS Code configuration after starting the fixture server on port 3000.

## Local Supabase

Run `npm run ujlp -- db:start` with Docker running. The command generates a local bootstrap migration from the tracked database setup and community SQL, then starts Supabase. The local Studio is at `http://127.0.0.1:54323`. The CLI requests a loopback-bound Docker network. Docker Desktop can still publish the database ports on every interface. Use the stack on a trusted network and stop it when you finish.

Start the database-backed frontend with `npm run ujlp -- db:dev`. The command reads the loopback API URL and anon key from the local Supabase CLI. Create test users through the local sign-in page or Studio. Use `admin@example.test` for the test admin account. Stop the Docker services with `npm run ujlp -- db:stop`.

## Releases and screenshots

The site build publishes `/build-info.json` with the package version, checkout commit, and build timestamp. The live workflow verifies that the deployed commit is the one the deployment produced, exercises the public routes, and reports queue, build, rollout, and end-to-end verification timings.

The **Release evidence** workflow checks the tag against the package version, lockfile, and changelog heading. It captures release screenshots, SVG and PNG diagrams, browser and accessibility results, an editorial report, PDFs, and the tagged source. The ZIP includes SHA-256 checksums and is attached to the release. Run it manually with the release tag if the release bot's token did not trigger it. Use a tag that contains this workflow's supporting scripts.

The ZIP includes the refreshed README-ready images. Review them before replacing the tracked images. Day-to-day visual history still lives in the existing Actions artifacts.

## Architecture decisions

### Static hosting

GitHub Pages hosts a static React build and the journal's permanent URLs. A browser redirect shell recovers deep links. Supabase supplies shared member data and authentication. This division keeps publication independent of a custom app server.

### Reader state and mobile issues

Use stable manuscript identifiers for links and store per-account reading state in the browser. This keeps notebook and highlight edits immediate while requiring readers to copy or share the notes they want to send. On phones, the issue landing page links to the complete PDF. The paginated book is reserved for desktop where a spread has space for the text and controls.

### Fixture accounts and real authorization

Fixture accounts let developers review UI states without creating shared accounts or modifying Supabase. They are compiled out of the production build. Supabase row-level policies remain the security boundary for database-backed environments.
