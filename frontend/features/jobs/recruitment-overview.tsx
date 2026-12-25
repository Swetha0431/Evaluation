import { text as copy } from "../../constants/text/recruitment-overview";
import { Spinner, PipelineBar } from "../../components/ui/indicators";
import { ButtonLink } from "../../components/ui/actions";
import { Card } from "../../components/ui/card";
import Icon from "../../components/workspace-icon";
import "./dashboard.css";

export type Dashboard = {activity?: {accepted:number; failed:number; unconfirmed:number; staged:number; scored:number};activeJobs:number; candidates:number; readyForReview:number; matched:number; screening:number; outcomes:{reviewed:number; corrections:number; shortlisted:number; screening_issues:number}; recentJobs:{id:number; title:string; resumes:number; screening:number; reviewed:number; shortlisted:number; last_upload:string|null}[]};

const actions = [
  {icon: "upload", label: copy.uploadResumes, href: "/candidates"},
  {icon: "review", label: copy.reviewCandidates, href: "/reviews"},
  {icon: "calendar", label: copy.manageInterviews, href: "/interviews"},
] as const;

export default function RecruitmentOverview({data}: {data: Dashboard}) {
  const scored = data.activity?.scored;
  const shortlisted = data.outcomes.shortlisted;
  const metrics = [
    {icon: "jobs", label: copy.activeJobs, value: data.activeJobs},
    {icon: "people", label: copy.totalCandidates, value: data.candidates, detail: copy.countedPerJobApplication},
    {icon: "spark", label: copy.aiScreenedCandidates, value: scored, detail: copy.readyCount(data.readyForReview)},
    {icon: "shortlist", label: copy.shortlistedCandidates, value: shortlisted},
  ] as const;
  const stages = [
    {label: copy.applications, value: data.candidates},
    {label: copy.aiScreened, value: scored},
    {label: copy.shortlisted, value: shortlisted},
  ];
  return <section className="dashboard">
    <header className="dash-header">
      <div><h1>{copy.recruitmentOverview}</h1><p>{copy.trackApplicationsScreeningProgressAndShortlistsAcross}</p></div>
      <ButtonLink href="/jobs?new=1"><Icon name="add"/>{copy.createJob}</ButtonLink>
    </header>
    <dl className="dash-metrics">{metrics.map(metric => <Card as="div" key={metric.label} className="dash-card">
      <dt><Icon name={metric.icon}/>{metric.label}</dt>
      <dd>{metric.value?.toLocaleString() ?? "—"}</dd>
      {"detail" in metric && <dd className="dash-detail">{metric.detail}</dd>}
    </Card>)}</dl>
    <Card className="dash-card dash-pipeline">
      <h2>{copy.hiringPipeline}</h2><p>{copy.stageTotalsAsAShareOfAll}</p>
      <ul>{stages.map(stage => <li key={stage.label}>
        <span>{stage.label}</span><PipelineBar total={data.candidates} value={stage.value}/><strong>{stage.value?.toLocaleString() ?? "—"}</strong>
      </li>)}</ul>
      <p role="status" className="dash-activity">{data.screening > 0 && <Spinner/>} {data.screening} {copy.screening}
        {data.activity && copy.awaitingCount(data.activity.staged)} · {data.outcomes.screening_issues} {copy.needAttention}</p>
    </Card>
    <div className="dash-lower">
      <Card className="dash-card"><h2>{copy.activeJobs}</h2>
        {data.recentJobs.length ? <ul className="dash-rows">{data.recentJobs.map(job =>
          <li key={job.id}><a href={`/reviews?job=${job.id}`}><Icon name="jobs"/><span><b>{job.title}</b>
            <small>{job.resumes} {job.resumes === 1 ? "application" : "applications"} · {job.shortlisted} {copy.shortlistedDetail} {job.reviewed} {copy.reviewed}</small></span><Icon name="right"/></a></li>)}</ul>
          : <p>{copy.createYourFirstJobToStartCollecting}</p>}
        <a className="dash-all" href="/jobs">{copy.viewAllJobs} <span aria-hidden="true">→</span></a>
      </Card>
      <Card className="dash-card"><h2>{copy.quickActions}</h2>
        <ul className="dash-rows">{actions.map(action => <li key={action.href}><a href={action.href}>
          <Icon name={action.icon}/><span>{action.label}</span><Icon name="right"/></a></li>)}</ul>
        {data.activity && <p className="dash-activity">{copy.invitations} {data.activity.accepted} {copy.accepted} {data.activity.failed} {copy.failed} {data.activity.unconfirmed} {copy.unconfirmed}</p>}
      </Card>
    </div>
  </section>;
}
