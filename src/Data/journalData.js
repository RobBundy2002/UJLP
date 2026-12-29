export const issues = [
    { id: 'all', label: 'All Issues' },
    {"id": "2026-2", "label": "Volume 2 · Issue 1", "publicationDate": "December 2026", "bookSummary": "Six papers examine access to justice, environmental law, juvenile courts, digital privacy, and child welfare under Virginia law.", "volume": 2, "number": 1, "overview": "The second volume brings together six papers on public defense, expungement, environmental regulation, juvenile justice, family privacy, and child welfare.", "accent": "#497a89", "tone": "blue", "editors": []},
    { id: '2026-1', label: '2026 Issue 1', publicationDate: 'May 2026', bookSummary: 'Who gets access to education, and who gets to shape it? Our inaugural issue explores desegregation at UVA Law and the rights of parents, students, and teachers in American classrooms.', volume: 1, number: 1, pdfPath: '/ArticlePDFs/UJLP-Volume-1-Issue-1.pdf', overview: 'Two perspectives on law and education: the desegregation of the University of Virginia School of Law, and the competing rights of parents, students, and teachers in American classrooms.', accent: '#f18c62', tone: 'ember',
        editors: [
            { name: 'Will Olszewski', profile: '/author/will', article: '/unequalopportunity' },
            { name: 'Shelby Eliasek', profile: '/author/shelby', article: '/schoolhousesecrets' }
        ]
    }
];

export const articles = [
    {
        title: 'Schoolhouse Secrets: Parental Rights and Gender Identity Disclosure in the American Classroom',
        author: 'Shelby Eliasek',
        authorLink: '/author/shelby',
        category: 'Education Law',
        researchSlug: 'education-law',
        date: 'May 2026',
        issue: '2026-1',
        articleNumber: 2,
        pageRange: '15–24',
        excerpt: 'An examination of cases concerning public-school policies, gender-nonconforming names and pronouns, and the rights of parents to be informed of these changes.',
        pageLink: '/schoolhousesecrets'
    },
    {
        title: 'Unequal Opportunity: Desegregation at the University of Virginia School of Law',
        author: 'Derek Tsai',
        authorLink: '/author/derek',
        category: 'Civil Rights Law',
        researchSlug: 'civil-rights-law',
        date: 'May 2026',
        issue: '2026-1',
        articleNumber: 1,
        pageRange: '1–14',
        excerpt: 'This essay uses the experiences of Gregory Swanson and John Merchant at the University of Virginia School of Law to examine the limits of legal measures and the role of social change in achieving equal opportunity in higher education.',
        pageLink: '/unequalopportunity'
    },
    {
        "title": "Justice on the Waitlist: The Constitutional Cost of an Underfunded Public Defense System",
        "author": "Ian Gilstrap",
        "category": "Criminal Justice",
        "researchSlug": "criminal-justice",
        "date": "December 2026",
        "issue": "2026-2",
        "articleNumber": 1,
        "pageRange": "1–32",
        "excerpt": "An examination of the constitutional consequences of underfunded public defense systems and the gap between the right to counsel and access to an appointed lawyer.",
        "pageLink": "/justice-on-the-waitlist",
        "pdfPath": "/ArticlePDFs/Volume-2-Issue-1/001 Justice on the Waitlist.pdf",
        "executiveEditors": [
            "Shelby Eliasek"
        ],
        "editors": [
            "Aayush Tendulkar",
            "Monica Sarkisian",
            "Beauford Matthews"
        ]
    },
    {
        "title": "Who Gets a Clean Slate? How Location and Cost Shape Expungement and Sealing Under Virginia’s New Law",
        "author": "Ryan Arsenault",
        "category": "Criminal Law",
        "researchSlug": "criminal-justice",
        "date": "December 2026",
        "issue": "2026-2",
        "articleNumber": 2,
        "pageRange": "33–45",
        "excerpt": "A look at how geography, court procedures, and costs shape access to Virginia’s new expungement and record-sealing law.",
        "pageLink": "/who-gets-a-clean-slate-volume-2",
        "pdfPath": "/ArticlePDFs/Volume-2-Issue-1/033 Who Gets a Clean Slate-1.pdf",
        "executiveEditors": [
            "Derek Tsai"
        ],
        "editors": [
            "Max Levy",
            "Matthew Len"
        ]
    },
    {
        "title": "Redefining “Waters of the United States”: Why Congress Must Clarify the Clean Water Act’s Ambiguous Jurisdiction",
        "author": "Caroline South",
        "category": "Environmental Law",
        "researchSlug": "environmental-law",
        "date": "December 2026",
        "issue": "2026-2",
        "articleNumber": 3,
        "pageRange": "46–52",
        "excerpt": "An analysis of federal water jurisdiction after Sackett v. EPA and the case for congressional clarification of the Clean Water Act.",
        "pageLink": "/redefining-waters-of-the-united-states",
        "pdfPath": "/ArticlePDFs/Volume-2-Issue-1/046 Redefining Waters of the United States.pdf",
        "executiveEditors": [
            "Casey Pita"
        ],
        "editors": [
            "Skylar Dalil",
            "Mimi Reschly-Krasowski",
            "Eunbin Lee"
        ]
    },
    {
        "title": "The Cost of Automatic Justice: The Constitutional Deficiencies of Statutory Exclusion",
        "author": "Amy Cherian",
        "category": "Constitutional Law",
        "researchSlug": "constitutional-law",
        "date": "December 2026",
        "issue": "2026-2",
        "articleNumber": 4,
        "pageRange": "53–65",
        "excerpt": "A constitutional critique of statutory exclusion and its effect on juveniles transferred into adult court.",
        "pageLink": "/the-cost-of-automatic-justice",
        "pdfPath": "/ArticlePDFs/Volume-2-Issue-1/053 The Cost of Automatic Justice-1.pdf",
        "executiveEditors": [
            "Evan Proudkii"
        ],
        "editors": [
            "Ava Wilkins",
            "Annabelle Bragdon",
            "Yinou Zhang"
        ]
    },
    {
        "title": "The Legal Balancing Act of Sharenting",
        "author": "Alexis Chen",
        "category": "Privacy Law",
        "researchSlug": "privacy-law",
        "date": "December 2026",
        "issue": "2026-2",
        "articleNumber": 5,
        "pageRange": "66–77",
        "excerpt": "An exploration of the legal and privacy interests raised when parents create and share a child’s digital footprint.",
        "pageLink": "/the-legal-balancing-act-of-sharenting",
        "pdfPath": "/ArticlePDFs/Volume-2-Issue-1/066 The Legal Balancing Act of Sharenting-1.pdf",
        "executiveEditors": [
            "Will Olszewski"
        ],
        "editors": [
            "Rylie Reid",
            "Ava Ross"
        ]
    },
    {
        "title": "Beyond the Bruise: Emotional Harm in Child Domestic Violence Cases Under Virginia Law",
        "author": "Pauline Tsui",
        "category": "Family Law",
        "researchSlug": "family-law",
        "date": "December 2026",
        "issue": "2026-2",
        "articleNumber": 6,
        "pageRange": "78–94",
        "excerpt": "A proposal for clearer Virginia standards for identifying and evaluating emotional harm to children exposed to domestic violence.",
        "pageLink": "/beyond-the-bruise",
        "pdfPath": "/ArticlePDFs/Volume-2-Issue-1/078 Beyond the Bruise.pdf",
        "executiveEditors": [
            "Will Olszewski"
        ],
        "editors": [
            "Lindsey Dufault",
            "Catherine Ziegler"
        ]
    }
];

export const getIssueLabel = (issueId) => {
    const issue = issues.find(item => item.id === issueId);
    if (!issue || issue.id === 'all') return issue?.label || 'Latest Issue';
    const year = issue.publicationDate?.match(/\d{4}/)?.[0] || issue.id.split('-')[0];
    return `${year} · Volume ${issue.volume || 1} · Issue ${issue.number || 1}`;
};

export const researchAreas = {
    'civil-rights-law': {
        name: 'Civil Rights Law',
        kicker: 'Equality, institutions, and the unfinished work of law',
        statement: 'Research examining how doctrine, institutions, and individual action shape the practical meaning of equal protection.',
        mapPosition: { left: '27%', top: '39%' },
        axis: 'Institutions and equal protection',
        signal: 'Tracks how formal legal victories move through universities, public systems, and civic life.',
        workflow: [
            { label: 'Archive', description: 'Recover institutional records, litigation history, and first-person accounts.' },
            { label: 'Doctrine', description: 'Place the claims beside equal protection principles and civil-rights enforcement.' },
            { label: 'Institution', description: 'Test how legal change becomes policy, custom, and lived opportunity.' }
        ],
        relatedTopics: ['Equal Opportunity', 'Higher Education', 'Desegregation', 'Institutional Change'],
        topicDetails: [
            { title: 'Equal Opportunity', detail: 'How open access differs from meaningful belonging.' },
            { title: 'Higher Education', detail: 'Universities as legal actors and civic institutions.' },
            { title: 'Desegregation', detail: 'The distance between admission, integration, and power.' },
            { title: 'Institutional Change', detail: 'Where doctrine meets culture, budgets, and governance.' }
        ]
    },
    'education-law': {
        name: 'Education Law',
        kicker: 'Rights and responsibilities inside American classrooms',
        statement: 'Scholarship exploring the legal relationships among students, parents, educators, institutions, and the state.',
        mapPosition: { left: '72%', top: '35%' },
        axis: 'Classrooms, privacy, and public authority',
        signal: 'Follows disputes where family authority, student privacy, and school governance collide.',
        workflow: [
            { label: 'Conflict', description: 'Identify the school policy, disclosure rule, or constitutional claim at stake.' },
            { label: 'Stakeholders', description: 'Map students, parents, educators, administrators, and courts.' },
            { label: 'Balance', description: 'Evaluate the legal standard and the practical classroom consequences.' }
        ],
        relatedTopics: ['Parental Rights', 'Student Privacy', 'Public Schools', 'Constitutional Rights'],
        topicDetails: [
            { title: 'Parental Rights', detail: 'The scope of notice, consent, and family decision-making.' },
            { title: 'Student Privacy', detail: 'How schools handle identity, safety, and confidential information.' },
            { title: 'Public Schools', detail: 'Local policy choices inside constitutional boundaries.' },
            { title: 'Constitutional Rights', detail: 'Claims that reshape the duties of educators and the state.' }
        ]
    },
    'criminal-justice': {
        name: 'Criminal Justice',
        kicker: 'Counsel, courts, and the consequences of criminal process',
        statement: 'Research on public defense, criminal records, and the institutions that determine whether legal protections work in practice.',
        mapPosition: { left: '84%', top: '23%' },
        axis: 'Access to counsel and fair process',
        signal: 'Follows how defense resources, court procedures, and criminal records shape people’s access to justice.',
        workflow: [
            { label: 'Right', description: 'Identify the constitutional or statutory protection at stake.' },
            { label: 'Process', description: 'Trace how counsel, courts, and local procedures implement that protection.' },
            { label: 'Outcome', description: 'Measure the consequences for people navigating the criminal system.' }
        ],
        relatedTopics: ['Public Defense', 'Expungement', 'Court Access', 'Due Process'],
        topicDetails: [
            { title: 'Public Defense', detail: 'How funding and workload affect meaningful representation.' },
            { title: 'Expungement', detail: 'How record clearing works across courts and communities.' },
            { title: 'Court Access', detail: 'The practical barriers that shape a person’s path through court.' }
        ]
    },
    'environmental-law': {
        name: 'Environmental Law',
        kicker: 'Water, federal authority, and environmental protection',
        statement: 'Scholarship examining the reach of environmental statutes and the institutions responsible for protecting shared resources.',
        mapPosition: { left: '16%', top: '76%' },
        axis: 'Water jurisdiction and federal power',
        signal: 'Tracks how statutory language and court decisions define the waters protected by federal law.',
        workflow: [
            { label: 'Statute', description: 'Read the Clean Water Act’s text and structure.' },
            { label: 'Jurisdiction', description: 'Map how courts draw the boundary of federal authority.' },
            { label: 'Protection', description: 'Assess what those boundaries mean for wetlands and water quality.' }
        ],
        relatedTopics: ['Clean Water Act', 'Wetlands', 'Federalism', 'Agency Authority'],
        topicDetails: [
            { title: 'Clean Water Act', detail: 'The statute’s goals and contested jurisdictional terms.' },
            { title: 'Wetlands', detail: 'How federal protection depends on legal definitions of connection.' },
            { title: 'Federalism', detail: 'The division of environmental authority between state and federal governments.' }
        ]
    },
    'constitutional-law': {
        name: 'Constitutional Law',
        kicker: 'Constitutional limits on automatic legal consequences',
        statement: 'Research exploring how constitutional safeguards apply when statutory rules move young people into adult criminal court.',
        mapPosition: { left: '84%', top: '76%' },
        axis: 'Juvenile transfer and constitutional protection',
        signal: 'Examines how statutory exclusion interacts with the Constitution’s protections for juveniles.',
        workflow: [
            { label: 'Rule', description: 'Identify the statutory transfer mechanism and its operation.' },
            { label: 'Protection', description: 'Compare the rule with constitutional safeguards for juveniles.' },
            { label: 'Review', description: 'Evaluate the consequences of transfer and the scope of judicial review.' }
        ],
        relatedTopics: ['Juvenile Justice', 'Statutory Exclusion', 'Due Process', 'Adult Court'],
        topicDetails: [
            { title: 'Juvenile Justice', detail: 'How age and development shape legal treatment.' },
            { title: 'Statutory Exclusion', detail: 'When legislation sends a juvenile directly to adult court.' },
            { title: 'Due Process', detail: 'The constitutional safeguards that accompany transfer.' }
        ]
    },
    'privacy-law': {
        name: 'Privacy Law',
        kicker: 'Children, family choices, and digital footprints',
        statement: 'Scholarship considering the privacy interests and legal duties that arise when parents share children’s lives online.',
        mapPosition: { left: '33%', top: '87%' },
        axis: 'Family sharing and children’s privacy',
        signal: 'Explores the balance between parental expression and a child’s interest in privacy and control over personal information.',
        workflow: [
            { label: 'Footprint', description: 'Identify what information about a child is created and shared.' },
            { label: 'Interests', description: 'Consider parental speech alongside the child’s privacy and autonomy.' },
            { label: 'Safeguards', description: 'Assess legal tools that can reduce lasting harm.' }
        ],
        relatedTopics: ['Children Online', 'Digital Footprints', 'Parental Speech', 'Data Privacy'],
        topicDetails: [
            { title: 'Children Online', detail: 'How a child’s identity can be documented before adulthood.' },
            { title: 'Digital Footprints', detail: 'The lasting record created by online sharing.' },
            { title: 'Parental Speech', detail: 'The interests raised when parents publish family content.' }
        ]
    },
    'family-law': {
        name: 'Family Law',
        kicker: 'Recognizing children’s emotional safety under Virginia law',
        statement: 'Research on child welfare standards and the legal response to children exposed to domestic violence.',
        mapPosition: { left: '67%', top: '87%' },
        axis: 'Child welfare and emotional harm',
        signal: 'Considers how Virginia courts and child welfare agencies identify and evaluate emotional injury.',
        workflow: [
            { label: 'Harm', description: 'Recognize emotional injuries that may not be physically visible.' },
            { label: 'Evidence', description: 'Clarify what proof supports a finding of abuse or neglect.' },
            { label: 'Standard', description: 'Develop consistent rules that protect children and guide intervention.' }
        ],
        relatedTopics: ['Child Welfare', 'Domestic Violence', 'Emotional Abuse', 'Virginia Law'],
        topicDetails: [
            { title: 'Child Welfare', detail: 'How courts and agencies assess a child’s safety and needs.' },
            { title: 'Domestic Violence', detail: 'The effects of violence in the home on children.' },
            { title: 'Emotional Abuse', detail: 'When psychological injury meets the legal standard for intervention.' }
        ]
    }

};
