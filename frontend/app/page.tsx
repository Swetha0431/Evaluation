import type { Metadata } from "next";
import { Arrow, Brand } from "../components/brand";

const title = "AI Resume Screening and Candidate Matching";
const description = "Check candidate skills against your job requirements, review supporting resume excerpts and identify questions for your next interview with Rolewise.";
const site = process.env.SITE_URL;

export const metadata: Metadata = {
  title, description,
  robots: { index: true, follow: true },
  alternates: site ? { canonical: new URL("/", site) } : undefined,
  openGraph: { title: title + " | Rolewise", description, type: "website" },
};

const skills = [
  { name: "SQL", quote: "Built SQL reports to track weekly customer retention.", page: 2 },
  { name: "Data visualization", quote: "Designed interactive sales dashboards in Tableau.", page: 1 },
  { name: "Python", question: "Ask the candidate to describe a project where they used Python." },
];

function Sample() {
  return (
    <aside className="rw-demo" aria-label="Interactive sample assessment">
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
          <div><small>Sample review</small><h2>Data analyst</h2></div>
        </div>
        <div className="rw-count">Skill evidence <span>2 of 3 found</span></div>
        <div className="rw-bars" aria-hidden="true"><i /><i /><i /></div>
        {skills.map((skill, index) => (
          <details key={skill.name} open={index === 0}>
            <summary>
              <strong>{skill.name}</strong>
              <span className={skill.quote ? "rw-found" : "rw-check"}>
                {skill.quote ? "✓ Found" : "? Verify"}
              </span>
            </summary>
            {skill.quote ? <blockquote>“{skill.quote}”<cite>Resume · Page {skill.page}</cite></blockquote> : <p>No evidence found. {skill.question}</p>}
          </details>
        ))}
      </div>
    </aside>
  );
}

const steps = [
  ["Set the criteria", "Start with a job description. Confirm which skills matter for the role before screening a resume."],
  ["Check the evidence", "Read the exact excerpt behind each match. See which requirements still need clarification."],
  ["Make your review", "Add feedback or request a correction. Your hiring team makes the final decision."],
];

const questions = [
  ["What happens if a skill is missing?", "A gap in the resume means there’s something to verify. Ask a follow-up question before drawing conclusions about the candidate’s experience."],
  ["Does Rolewise make hiring decisions?", "No. Rolewise helps reviewers inspect the evidence. It does not automatically hire or reject candidates."],
  ["What counts as a credit?", "Credits measure processing usage. The units for a new resume or a reassessment will be published with the plan terms before paid use."],
];

export default function Home() {
  const sales = process.env.SALES_EMAIL;
  return (
    <div className="rw-site">
      <a className="rw-skip" href="#main">Skip to content</a>
      <header className="rw-wrap rw-nav">
        <Brand />
        <nav aria-label="Main"><a href="#how">How it works</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a></nav>
        <div className="rw-account-links">
          <a href="/login">Sign in</a>
          <a className="rw-btn rw-small" href="/signup">Get started <Arrow /></a>
        </div>
      </header>
      <main id="main">
        <section className="rw-wrap rw-hero">
          <div className="rw-copy">
            <div className="rw-tag">AI resume screening</div>
            <h1>See the evidence<br /> <em>behind every<br /> match.</em></h1>
            <p>Compare resumes with your job requirements. Trace each skill to its source and see what to ask next.</p>
            <div className="rw-actions"><a className="rw-btn" href="/signup">Create account <Arrow /></a><a href="#how">How it works</a></div>
          </div>
          <Sample />
        </section>
        <section id="how" className="rw-band">
          <div className="rw-wrap rw-section">
            <div className="rw-tag">How it works</div>
            <h2>From job description to review</h2>
            <ol>{steps.map(([name, body], i) => <li key={name}><span>0{i+1}</span><h3>{name}</h3><p>{body}</p></li>)}</ol>
          </div>
        </section>
        <section id="pricing" className="rw-wrap rw-section">
          <h2>Compare plans</h2>
          <p>Preview the proposed plans. Pricing and monthly limits will be confirmed before launch.</p>
          <div className="rw-plans">
            {[
              {name: "Starter", audience: "Occasional hiring", limit: "100 resumes per month", features: ["Resume screening with evidence", "Manual shortlist"]},
              {name: "Team", audience: "Teams hiring across several roles", limit: "1,000 resumes per month", features: ["Starter features", "Bulk resume intake", "Job-level screening dashboard"]},
              {name: "Enterprise", audience: "High-volume recruiting", limit: "Custom monthly allowance", features: ["Team features", "Planned access controls", "Planned audit history"]},
            ].map(plan => <article key={plan.name} className="rw-plan" data-featured={plan.name === "Team"}>
              <h3>{plan.name}</h3>
              <p>{plan.audience}</p>
              <strong>{plan.limit}</strong>
              <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
            </article>)}
          </div>
          {sales && <a className="rw-btn" href={`mailto:${sales}?subject=Rolewise%20pricing`}>Contact sales <Arrow /></a>}
        </section>
        <section id="faq" className="rw-wrap rw-section rw-columns">
          <div><div className="rw-tag">FAQ</div><h2>Common questions</h2></div>
          <div>{questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
        </section>
      </main>
      <footer>
        <div className="rw-wrap"><Brand /><nav aria-label="Footer"><a href="#how">How it works</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a><a href="/login">Sign in</a><a href="/signup">Sign up</a></nav><small>© {new Date().getFullYear()} Rolewise</small></div>
      </footer>
    </div>
  );
}
