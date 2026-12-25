import { text as copy } from "../constants/text/landing";
import type { Metadata } from "next";
import { Arrow, Brand } from "../components/brand";

const title = copy.aiResumeScreeningAndCandidateMatching;
const description = copy.checkCandidateSkillsAgainstYourJobRequirements;
const site = process.env.SITE_URL;

export const metadata: Metadata = {
  title, description,
  robots: { index: true, follow: true },
  alternates: site ? { canonical: new URL("/", site) } : undefined,
  openGraph: { title: title + " | Rolewise", description, type: "website" },
};

const skills = [
  { name: "SQL", quote: copy.builtSqlReportsToTrackWeeklyCustomer, page: 2 },
  { name: copy.dataVisualization, quote: copy.designedInteractiveSalesDashboardsInTableau, page: 1 },
  { name: "Python", question: copy.askTheCandidateToDescribeAProject },
];

function Sample() {
  return (
    <aside className="rw-demo" aria-label={copy.interactiveSampleAssessment}>
      <svg className="rw-curves" viewBox="0 0 540 500" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({ length: 32 }, (_, i) =>
          <path key={i} fill="none" stroke="currentColor" d={`M${-238 + 13*i} -20 C 120 184 360 ${-100+i*8} 570 ${160+i*11} M-12 ${240+i*10} C130 ${510+i*5} 400 240 ${300+i*12} 520`} />
        )}
      </svg>
      <div className="rw-sheet">
        <div className="rw-sample-heading">
          <svg width="42" height="46" viewBox="0 0 42 46" fill="none" aria-hidden="true">
            <rect width="42" height="46" rx="10" fill="#e1f4eb" />
            <path d="M12 11h12l6 6v18H12zM24 11v7h6M16 23h10m-10 5h7" stroke="#006b57" strokeWidth="1.7" strokeLinejoin="round" />
          </svg>
          <div><small>{copy.sampleReview}</small><h2>{copy.dataAnalyst}</h2></div>
        </div>
        <div className="rw-count">{copy.skillEvidence} <span>{copy.text2Of3Found}</span></div>
        <div className="rw-bars" aria-hidden="true"><i /><i /><i /></div>
        {skills.map((skill, index) => (
          <details key={skill.name} open={index === 0}>
            <summary>
              <strong>{skill.name}</strong>
              <span className={skill.quote ? "rw-found" : "rw-check"}>
                {skill.quote ? "✓ Found" : "? Verify"}
              </span>
            </summary>
            {skill.quote ? <blockquote>“{skill.quote}”<cite>{copy.resumePage} {skill.page}</cite></blockquote> : <p>{copy.noEvidenceFound} {skill.question}</p>}
          </details>
        ))}
      </div>
    </aside>
  );
}

const steps = [
  [copy.setTheCriteria, copy.startWithAJobDescriptionConfirmWhich],
  [copy.checkTheEvidence, copy.readTheExactExcerptBehindEachMatch],
  [copy.makeYourReview, copy.addFeedbackOrRequestACorrectionYour],
];

const questions = [
  [copy.whatHappensIfASkillIsMissing, copy.aGapInTheResumeMeansTheres],
  [copy.doesRolewiseMakeHiringDecisions, copy.noRolewiseHelpsReviewersInspectTheEvidence],
  [copy.whatCountsAsACredit, copy.creditsMeasureProcessingUsageTheUnitsFor],
];

export default function Home() {
  const sales = process.env.SALES_EMAIL;
  return (
    <div className="rw-site">
      <a className="rw-skip" href="#main">{copy.skipToContent}</a>
      <header className="rw-wrap rw-nav">
        <Brand />
        <nav aria-label={copy.main}><a href="#how">{copy.howItWorks}</a><a href="#pricing">{copy.pricing}</a><a href="#faq">{copy.faq}</a></nav>
        <div className="rw-account-links">
          <a href="/login">{copy.signIn}</a>
          <a className="rw-btn rw-small" href="/signup">{copy.getStarted} <Arrow /></a>
        </div>
      </header>
      <main id="main">
        <section className="rw-wrap rw-hero">
          <div className="rw-copy">
            <div className="rw-tag">{copy.aiResumeScreening}</div>
            <h1>{copy.seeTheEvidence}<br /> <em>{copy.behindEvery}<br /> {copy.match}</em></h1>
            <p>{copy.compareResumesWithYourJobRequirementsTrace}</p>
            <div className="rw-actions"><a className="rw-btn" href="/signup">{copy.createAccount} <Arrow /></a><a href="#how">{copy.howItWorks}</a></div>
          </div>
          <Sample />
        </section>
        <section id="how" className="rw-band">
          <div className="rw-wrap rw-section">
            <div className="rw-tag">{copy.howItWorks}</div>
            <h2>{copy.fromJobDescriptionToReview}</h2>
            <ol>{steps.map(([name, body], i) => <li key={name}><span>0{i+1}</span><h3>{name}</h3><p>{body}</p></li>)}</ol>
          </div>
        </section>
        <section id="pricing" className="rw-wrap rw-section">
          <h2>{copy.comparePlans}</h2>
          <p>{copy.previewTheProposedPlansPricingAndMonthly}</p>
          <div className="rw-plans">
            {[
              {name: "Starter", audience: copy.occasionalHiring, limit: copy.text100ResumesPerMonth, features: [copy.resumeScreeningWithEvidence, copy.manualShortlist]},
              {name: "Team", audience: copy.teamsHiringAcrossSeveralRoles, limit: copy.text1000ResumesPerMonth, features: [copy.starterFeatures, copy.bulkResumeIntake, copy.jobLevelScreeningDashboard]},
              {name: "Enterprise", audience: copy.highVolumeRecruiting, limit: copy.customMonthlyAllowance, features: [copy.teamFeatures, copy.plannedAccessControls, copy.plannedAuditHistory]},
            ].map(plan => <article key={plan.name} className="rw-plan" data-featured={plan.name === "Team"}>
              <h3>{plan.name}</h3>
              <p>{plan.audience}</p>
              <strong>{plan.limit}</strong>
              <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
            </article>)}
          </div>
          {sales && <a className="rw-btn" href={`mailto:${sales}?subject=Rolewise%20pricing`}>{copy.contactSales} <Arrow /></a>}
        </section>
        <section id="faq" className="rw-wrap rw-section rw-columns">
          <div><div className="rw-tag">{copy.faq}</div><h2>{copy.commonQuestions}</h2></div>
          <div>{questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
        </section>
      </main>
      <footer>
        <div className="rw-wrap"><Brand /><nav aria-label={copy.footer}><a href="#how">{copy.howItWorks}</a><a href="#pricing">{copy.pricing}</a><a href="#faq">{copy.faq}</a><a href="/login">{copy.signIn}</a><a href="/signup">{copy.signUp}</a></nav><small>© {new Date().getFullYear()} {copy.rolewise}</small></div>
      </footer>
    </div>
  );
}
