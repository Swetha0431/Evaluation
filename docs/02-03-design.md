# Phase 2 · First design review

**Proposal for five primary screens.** Only the first four need detailed mockups now. The fifth reserves the controls required for a paid launch. This is a design brief with text wireframes. The [core technology stack](02-01-technology-choices.md) is confirmed. Architecture remains open. Letters below refer to [Phase 1 requirements](01-planning-and-scope.md).

## What each person sees

| Screen | Primary task | Narrow screen treatment |
|---|---|---|
| 1 · Product and pricing (P) | Understand how screening works, compare published plans and contact sales. Keep Sign in visible. | One short example above pricing. Stack plans in the same field order, with price, currency, period, included credits and extra unit cost together. |
| 2 · Sign in (K) | Continue with a work account. Invitation, verification and recovery reuse the same focused layout. | One column with persistent labels, password manager support and a visible recovery link. Identify the organization only after verification. |
| 3 · Jobs (A–G) | Open or add a job, confirm criteria, attach a resume, check extracted claims and assign a reviewer. | Start with a job list. Selecting one replaces the list with its details. Show job title above every file action. Back restores filter and scroll position. |
| 4 · My reviews (F, G, M) | Filter assigned cases by job and status, inspect evidence, request a correction or finish a review. | A selected case fills the available width. Expand evidence beneath each skill. Return to the same queue position after reviewing. |
| 5 · Administration (A, L, N–Q) | Manage only the controls granted to the active role. | Start with permitted section names. Open one section at a time. Confirm consequential changes with a summary of their effects. |

The signed-in header shows organization, permitted destinations and account actions including sign out. Reviewers land directly on **My reviews**. Hide unavailable actions and enforce permissions on every request. Clear private content when the organization changes or access ends.

## Layout sketches

Illustrative content uses synthetic examples. No pricing or score scale is implied.

### Public page

```text
Desktop
Product                 How it works    Pricing    Sign in
-----------------------------------------------------------
Resume screening with evidence     | Sample assessment
Check each skill against the       | SQL · Evidence found
original resume before deciding.   | “Built SQL reports” · p. 2
[Compare plans]                    | Tableau · Not evidenced
-----------------------------------------------------------
How it works   Confirm criteria → Check evidence → Review
Pricing        Plan name | Included | Extra usage | Contact
FAQ            What counts as a credit?                   +

Mobile
Product                         Sign in
Resume screening with evidence
Check skills against the original resume.
[Compare plans]
Sample assessment
SQL · Evidence found   [Show excerpt]
Tableau · Not evidenced
How it works
Pricing
[Plan name]
Price and billing period
Included credits · Extra unit cost
[Contact sales]
FAQ
```

### Sign in

Use the same centered, single-column form on desktop and mobile. Adapt the fields to the selected identity service.

```text
Sign in to your workspace
Work email
[                         ]
[Continue                 ]
Trouble signing in?    Get help
```

### Jobs

```text
Desktop
Jobs             [+ New job] | Data analyst · Confirmed criteria
[Find a job]                 | SQL, Excel, Python     [Edit criteria]
> Data analyst               | [Upload resume]
  Product designer           | 104 · Check extracted skills
                             | [View source]  [Assign reviewer]

Mobile · job selected
‹ All jobs
Data analyst
Confirmed criteria  [Edit]
SQL, Excel, Python
[Upload resume]
104 · Check extracted skills
[View source]
[Assign reviewer]
```

For a new job, replace the resume action with **Upload job description** until criteria are confirmed. If a file fails, keep the job selected and show the reason next to **Replace file**.

### Review workspace

[View the review dashboard mockup](review-dashboard.svg)

Use **Pending**, **Needs correction** and **Reviewed** as queue filters.

```text
Desktop
North team      Jobs    My reviews                       Account
----------------------------------------------------------------
My reviews (2)           | Case 014 · Data analyst · Revision 2
[Job] [Status]           | Documented match [score]  [How calculated]
                         | SQL · Evidence found
> 014  Data analyst      | “Built SQL reports”      [Source p. 2]
  028  Product analyst   | Tableau · Not evidenced   [View criterion]
                         | Reviewer notes [                       ]
                         | [Request correction]   [Mark reviewed]

Mobile · case selected
North team                  Account
‹ My reviews (2)
Case 014 · Data analyst
Revision 2
Documented match [score]
[How calculated]
SQL · Evidence found
“Built SQL reports”   [Source p. 2]
Tableau · Not evidenced
[View criterion]
Reviewer notes
[                                 ]
[Request correction]
[Mark reviewed]
```

Keep scores out of the queue. Pair each score with its meaning and a breakdown of supporting evidence, gaps and uncertain claims. Show “Insufficient evidence” when scoring is unavailable. Separate reviewer comments from extracted text. Completing a review records who reviewed which revision and never triggers a hiring decision.

## Interaction and visual rules

- Use white work surfaces against off-white, dark navy text, teal primary buttons and underlined links. Use amber highlights for items needing correction. Show status in words with icons. Avoid score colors, decorative charts and candidate portraits.
- Start with a single column, 16 px body text, 16 px page margins and touch controls at least 44 × 44 CSS pixels. Use two panes only where both remain readable. Wrap long names, prices and translated labels.
- Give every field a visible label and hint before input. Put errors beside the field and link to them from a focused summary. Announce processing and save results to assistive technology. Preserve keyboard focus when opening evidence and restore it on close.

## Recovery states

| Condition | Visible response and safe action |
|---|---|
| Expired invitation or recovery request | Offer a fresh invitation or generic recovery confirmation without identifying registered accounts. |
| Empty jobs or reviews | Offer **Add job** to recruiters. Distinguish “No assignments yet” from “No results for these filters” with **Clear filters**. |
| Unclear job criteria or unreadable resume | Highlight unresolved criteria. For an image-only file, show “We couldn’t read this scan. Choose a PDF with selectable text.” Keep the job selection. |
| Duplicate upload or interrupted processing | Link to the existing case. Show pending, processing, ready or failed. Check status before offering a safe retry. Prevent duplicate billing. |
| Changed evidence, reassignment or failed save | Block outdated submission. Offer **Reload current version** if authorized. Keep unsaved notes in the active view only while permitted. Confirm success only after save. |
| No authorized credits | Pause before paid work. Direct recruiters to the account admin. Show estimates and approval controls only to authorized roles. |

## Administration detail before paid launch

- Organization admins invite, change roles, reassign work, revoke access and inspect read-only audit history. Prevent removal of the last administrator. Explicitly authorized staff can confirm record deletion after reviewing its scope.
- Billing admins see the current period, credits used and remaining, estimated overages and spending permissions.
- Editors preview, publish and restore public content and pricing. Validate all plan terms before publication. Keep contract changes separate.
- Operators filter sanitized events by time, type and outcome, trace failures and acknowledge alerts. Operations access grants no applicant access.

## Search visibility and release checks

Use a single canonical public URL with real links to pricing and contact. Suggested title **AI Resume Screening and Candidate Matching | [Brand]**. Suggested description **Review job requirements alongside resume evidence, flag missing details and compare plans for your HR team.** Use a single descriptive H1, meaningful section headings and readable HTML for public copy and prices. Reserve image space and avoid autoplay. Publish only verified claims.

Keep mobile and desktop public content equivalent. Use noindex on sign-in and public utility pages. Require authorization for drafts, workspaces and files. Exclude private links and candidate details from public metadata, sitemaps and analytics.

Before release, verify the following with implemented screens. No runtime tests have been performed.

- At 320, 390, 768 and 1280 CSS pixels, check long labels, zoom, keyboard visibility and absence of horizontal page scrolling. Test on mobile Safari and Chrome.
- Check WCAG 2.2 AA contrast, keyboard-only operation, focus order and screen reader announcements. Verify public search metadata and working links.
- Have a buyer locate overage terms, a recruiter replace a failed upload and a reviewer find the source for a claim without coaching. Test stale submissions, double taps and revoked access. Resolve critical defects before launch.

Reference checks follow Google’s [mobile indexing guidance](https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing) and [indexing controls](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag), plus the W3C [reflow criterion](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).

**Future scope** includes dedicated comparison, bulk intake, analytics, billing history, candidate portals and separate marketing pages. The five-screen limit concerns primary destinations. Detailed admin controls remain required before paid launch unless the release scope changes.

### Candidate details in Reviews

The selected candidate panel groups requirement coverage, its explanation and supporting counts above five tabs. Overview explains which scored requirements have resume evidence and which need verification, prioritizing required criteria in the examples. A saved AI candidate summary appears below the shortlist evidence when available. Skills shows requirement excerpts, Experience shows stated duration and extracted entries, Interview provides follow-up questions, and Resume links to the original file when available. Pending results show screening status and file access. Recruiters can open reviewer notes, shortlist a candidate and proceed to the role’s interview screen.

Rolewise uses a light color scheme, with white component surfaces on a soft neutral page and emerald for the primary action, selected tab and focus indicator. The shared tokens and form controls live in `frontend/app/globals.css`. The workspace uses the available width beside the navigation, while sign-in forms and the invitation editor retain a readable line length.

The recruitment overview counts applications per job. Its four workspace metrics precede a pipeline showing applications, completed scores and shortlist decisions on the same scale. Recent active jobs link to role-specific reviews. Create job opens the blank form directly, and quick actions lead to candidate uploads, reviews and interviews.
