# UJLP site architecture

UJLP is a React single-page application hosted on GitHub Pages. GitHub Actions builds and deploys the static site. The browser renders the journal and public pages from repository content and connects to Supabase for authentication and shared member content.

## Whole-site overview

```mermaid
flowchart TB
    Repo["UJLP source repository"] --> Actions["GitHub Actions · validate, test, build"]
    Actions --> Hosting["GitHub Pages · static deploy"]
    Hosting --> Shell["React app and route recovery"]

    Shell --> Journal["Journal · archive, issues, articles, research"]
    Shell --> People["About · staff, authors, contact, join"]
    Shell --> Announcements["Announcements · public events and meeting recaps"]
    Shell --> Account["Sign-in · profile and session"]
    Journal --> Book["Desktop book reader · PDF on mobile"]
    Account --> Shelf["My Bookshelf"]
    Account --> Network["UJLP Network"]
    Network --> Workspace["Home posts, calendar, directory, resources, tasks, notifications"]

    RepoFiles["Source-managed manuscripts, staff data, images, PDFs"] --> Journal
    RepoFiles --> People
    Book --> Browser["Account-scoped browser storage"]
    Shelf --> Browser
    Account -->|Authenticate| Auth["Supabase Auth"]
    Book --> Community["Journal follows and discussion API"]
    Shelf --> Community
    Workspace --> Portal["Portal and community APIs"]
    Announcements --> Portal
    Auth -->|Access token| Shell
    Portal --> DB["Supabase Postgres · row-level policies"]
    Community --> DB
    Portal --> Files["Supabase Storage · meeting attachments"]
```

| Area | Source and behavior |
| --- | --- |
| Public site | `src/App.js` defines routes. Journal, article, research, staff, and outreach pages render the content in `src/Data`, `src/Bios`, and `public`. |
| Accounts and member portal | `alumniApi.js` handles sign-in and profile access. `alumniPortalApi.js` loads member updates, calendar events, weekly tasks, and announcements. |
| Community and publishing | `communityApi.js` handles affiliation review, meeting recaps, and attachment access. The server enforces admin writes and only exposes files attached to published recaps. |
| Delivery and maintenance | GitHub Actions checks the build and deploys it from `main`. Separate workflows run site health checks, archive screenshots, and prepare releases. |

GitHub Pages serves the HTML, scripts, and assets. Direct links use the static 404 recovery page to return to the requested React route. Supabase Auth and database policies enforce backend permissions. Browser controls and account labels govern the interface.

For deeper diagrams, see the Wiki's [architecture overview](https://github.com/RobBundy2002/UJLP/wiki/Architecture), [data architecture](https://github.com/RobBundy2002/UJLP/wiki/Data-Architecture), [authentication workflows](https://github.com/RobBundy2002/UJLP/wiki/Authentication-and-Workflows), and [delivery architecture](https://github.com/RobBundy2002/UJLP/wiki/Delivery-Architecture).

## Reading an issue

```mermaid
flowchart LR
    Edition["Issue landing page"] --> Mobile["Complete issue PDF on mobile"]
    Edition --> Book["IssueBook"]
    Manuscripts["Article manuscripts and citations"] --> Book
    Book --> Pagination["Measured pagination"]
    Book --> Author["Author preview"]
    Book --> Passage["Passage links"]
    Book --> Library["Browser reading state"]
    Shelf["My Bookshelf"] --> Library
    Book --> Community["Journal community API"]
    Shelf --> Community
    Community --> Database["Supabase follows and discussion"]
```

The book measures the rendered manuscript at the current reader width. Search and discussion links use manuscript paragraph IDs, so changing the viewport does not change the link target. Saved issues, notes, highlights, and ribbons use account-scoped browser storage. Copying a note shares its text and issue URL. Supabase stores author follows and discussion posts, including optional passage IDs.

## Signed-in member workspace

```mermaid
flowchart LR
    Session["Signed-in network member"] --> Home["Home"]
    Home --> Posts["Member updates and post composer"]
    Home --> Upcoming["Upcoming calendar"]
    Session --> Calendar["Calendar"]
    Session --> Directory["Directory"]
    Session --> Resources["Resources"]
    Resources --> Bluebook["Bluebook Quick Reference"]
    Session --> Tasks["Weekly Tasks"]
    Session --> Notices["Notifications"]
    Posts --> PortalAPI["Member portal API"]
    Calendar --> PortalAPI
    PortalAPI --> Supabase["Supabase Auth and row-level policies"]
```

The calendar is readable to members with network access. Event editing uses the administrator controls and Supabase policies. The Bluebook guide is bundled with the member UI and uses local search and clipboard actions.

See [database setup](alumni-database-setup.md) and the [journal community schema](journal-community.sql) for backend setup.
