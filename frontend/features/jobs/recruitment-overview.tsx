import Icon from "../../components/workspace-icon";
import "./dashboard.css";

export type Dashboard = {activity?: {accepted:number; failed:number; unconfirmed:number; staged:number; scored:number};activeJobs:number; candidates:number; readyForReview:number; matched:number; screening:number; outcomes:{reviewed:number; corrections:number; shortlisted:number; screening_issues:number}; recentJobs:{id:number; title:string; resumes:number; screening:number; reviewed:number; shortlisted:number; last_upload:string|null}[]};

const actions = [
  {icon: "upload", label: "Upload resumes", href: "/candidates"},
  {icon: "review", label: "Review candidates", href: "/reviews"},
  {icon: "calendar", label: "Manage interviews", href: "/interviews"},
] as const;

export default function RecruitmentOverview({data}: {data: Dashboard}) {
  const scored = data.activity?.scored;
  const shortlisted = data.outcomes.shortlisted;
  const metrics = [
    {icon: "jobs", label: "Active jobs", value: data.activeJobs},
    {icon: "people", label: "Total candidates", value: data.candidates, detail: "Counted per job application"},
    {icon: "spark", label: "AI-screened candidates", value: scored, detail: `${data.readyForReview} ready for review`},
    {icon: "shortlist", label: "Shortlisted candidates", value: shortlisted},
  ] as const;
  const stages = [
    {label: "Applications", value: data.candidates},
    {label: "AI screened", value: scored},
    {label: "Shortlisted", value: shortlisted},
  ];
  return <section className="dashboard">
    <header className="dash-header">
      <div><h1>Recruitment overview</h1><p>Track applications, screening progress, and shortlists across your open roles.</p></div>
      <a className="rw-primary" href="/jobs?new=1"><Icon name="add"/>Create job</a>
    </header>
    <dl className="dash-metrics">{metrics.map(metric => <div key={metric.label} className="dash-card">
      <dt><Icon name={metric.icon}/>{metric.label}</dt>
      <dd>{metric.value?.toLocaleString() ?? "—"}</dd>
      {"detail" in metric && <dd className="dash-detail">{metric.detail}</dd>}
    </div>)}</dl>
    <section className="dash-card dash-pipeline">
      <h2>Hiring pipeline</h2><p>Stage totals as a share of all applications.</p>
      <ul>{stages.map(stage => <li key={stage.label}>
        <span>{stage.label}</span><span aria-hidden="true" className="dash-track">
          <i style={{width: `${data.candidates && stage.value ? Math.min(100, 100 * stage.value / data.candidates) : 0}%`}}/>
        </span><strong>{stage.value?.toLocaleString() ?? "—"}</strong>
      </li>)}</ul>
      <p role="status" className="dash-activity">{data.screening > 0 && <span className="screening-spinner" aria-hidden="true"/>} {data.screening} screening
        {data.activity && ` · ${data.activity.staged} awaiting screening`} · {data.outcomes.screening_issues} need attention</p>
    </section>
    <div className="dash-lower">
      <section className="dash-card"><h2>Active jobs</h2>
        {data.recentJobs.length ? <ul className="dash-rows">{data.recentJobs.map(job =>
          <li key={job.id}><a href={`/reviews?job=${job.id}`}><Icon name="jobs"/><span><b>{job.title}</b>
            <small>{job.resumes} {job.resumes === 1 ? "application" : "applications"} · {job.shortlisted} shortlisted · {job.reviewed} reviewed</small></span><Icon name="right"/></a></li>)}</ul>
          : <p>Create your first job to start collecting applications.</p>}
        <a className="dash-all" href="/jobs">View all jobs <span aria-hidden="true">→</span></a>
      </section>
      <section className="dash-card"><h2>Quick actions</h2>
        <ul className="dash-rows">{actions.map(action => <li key={action.href}><a href={action.href}>
          <Icon name={action.icon}/><span>{action.label}</span><Icon name="right"/></a></li>)}</ul>
        {data.activity && <p className="dash-activity">Invitations · {data.activity.accepted} accepted · {data.activity.failed} failed · {data.activity.unconfirmed} unconfirmed</p>}
      </section>
    </div>
  </section>;
}
