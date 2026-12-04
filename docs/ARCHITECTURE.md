# Journal reader and UJLP Network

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
