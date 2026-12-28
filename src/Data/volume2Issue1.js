import waitlistPdf from './volume2Issue1/pdfs/001 Justice on the Waitlist.pdf?url';
import cleanSlatePdf from './volume2Issue1/pdfs/033 Who Gets a Clean Slate-1.pdf?url';
import watersPdf from './volume2Issue1/pdfs/046 Redefining Waters of the United States.pdf?url';
import automaticJusticePdf from './volume2Issue1/pdfs/053 The Cost of Automatic Justice-1.pdf?url';
import sharentingPdf from './volume2Issue1/pdfs/066 The Legal Balancing Act of Sharenting-1.pdf?url';
import beyondBruiseDocx from './volume2Issue1/pdfs/078-Beyond-the-Bruise.docx?url';

export const volume2Issue1 = {
    id: '2026-2',
    label: 'Volume 2 · Issue 1',
    publicationDate: 'December 2026',
    bookSummary: 'Six papers examine access to justice, environmental law, juvenile courts, digital privacy, and child welfare under Virginia law.',
    volume: 2,
    number: 1,
    overview: 'The second volume brings together six papers on public defense, expungement, environmental regulation, juvenile justice, family privacy, and child welfare.',
    accent: '#497a89',
    tone: 'blue',
    editors: []
};

export const volume2Articles = [
    {
        title: 'Justice on the Waitlist: The Constitutional Cost of an Underfunded Public Defense System',
        author: 'Ian Gilstrap',
        category: 'Criminal Justice',
        researchSlug: 'criminal-justice',
        date: 'December 2026',
        issue: '2026-2',
        articleNumber: 1,
        pageRange: '1–32',
        excerpt: 'An examination of the constitutional consequences of underfunded public defense systems and the gap between the right to counsel and access to an appointed lawyer.',
        pageLink: '/justice-on-the-waitlist',
        pdfPath: waitlistPdf
    },
    {
        title: 'Who Gets a Clean Slate? How Location and Cost Shape Expungement and Sealing Under Virginia’s New Law',
        author: 'Ryan Arsenault',
        category: 'Criminal Law',
        researchSlug: 'criminal-justice',
        date: 'December 2026',
        issue: '2026-2',
        articleNumber: 33,
        pageRange: '33–45',
        excerpt: 'A look at how geography, court procedures, and costs shape access to Virginia’s new expungement and record-sealing law.',
        pageLink: '/who-gets-a-clean-slate-volume-2',
        pdfPath: cleanSlatePdf
    },
    {
        title: 'Redefining “Waters of the United States”: Why Congress Must Clarify the Clean Water Act’s Ambiguous Jurisdiction',
        author: 'Caroline South',
        category: 'Environmental Law',
        researchSlug: 'environmental-law',
        date: 'December 2026',
        issue: '2026-2',
        articleNumber: 46,
        pageRange: '46–52',
        excerpt: 'An analysis of federal water jurisdiction after Sackett v. EPA and the case for congressional clarification of the Clean Water Act.',
        pageLink: '/redefining-waters-of-the-united-states',
        pdfPath: watersPdf
    },
    {
        title: 'The Cost of Automatic Justice: The Constitutional Deficiencies of Statutory Exclusion',
        author: 'Amy Cherian',
        category: 'Constitutional Law',
        researchSlug: 'constitutional-law',
        date: 'December 2026',
        issue: '2026-2',
        articleNumber: 53,
        pageRange: '53–65',
        excerpt: 'A constitutional critique of statutory exclusion and its effect on juveniles transferred into adult court.',
        pageLink: '/the-cost-of-automatic-justice',
        pdfPath: automaticJusticePdf
    },
    {
        title: 'The Legal Balancing Act of Sharenting',
        author: 'Alexis Chen',
        category: 'Privacy Law',
        researchSlug: 'privacy-law',
        date: 'December 2026',
        issue: '2026-2',
        articleNumber: 66,
        pageRange: '66–77',
        excerpt: 'An exploration of the legal and privacy interests raised when parents create and share a child’s digital footprint.',
        pageLink: '/the-legal-balancing-act-of-sharenting',
        pdfPath: sharentingPdf
    },
    {
        title: 'Beyond the Bruise: Emotional Harm in Child Domestic-Violence Cases Under Virginia Law',
        author: 'Pauline Tsui',
        category: 'Family Law',
        researchSlug: 'family-law',
        date: 'December 2026',
        issue: '2026-2',
        articleNumber: 78,
        pageRange: '78–',
        excerpt: 'A proposal for clearer Virginia standards for identifying and evaluating emotional harm to children exposed to domestic violence.',
        pageLink: '/beyond-the-bruise',
        pdfPath: beyondBruiseDocx
    }
];
