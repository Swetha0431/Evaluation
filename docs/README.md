# Rolewise documentation

Start with the [local setup and runnable checks](../README.md). Use the table to find the document that owns each decision.

| Question | Source |
|---|---|
| How do I manage the local environment? | [Environment setup](environment-setup.md) |
| What should HR users be able to do? | [Scope, user stories, acceptance criteria and unresolved choices](01-planning-and-scope.md) |
| Which technologies are approved? | [Technology choices](02-01-technology-choices.md) |
| What runs locally and what is proposed for launch? | [System architecture](02-02-system-architecture.md) |
| Which screens and states matter? | [Design brief](02-03-design.md) and [review mockup](review-dashboard.svg) |
| How should I contribute and verify changes? | [Contribution guide](../CONTRIBUTING.md), [coding standards](engineering/coding-standards.md) and [Definition of Done](engineering/definition-of-done.md) |
| How should I handle threats and sensitive data? | [Security policy](../SECURITY.md) |
| How should agents plan and evaluate work? | [Codex](../AGENTS.md), [Claude](../CLAUDE.md), [shared workflow](collaboration/ai-agent-workflow.md) and [evaluation playbook](collaboration/evaluation-playbook.md) |

## Maintaining decisions

Update the owning document in the same change as the behavior it describes. Record the status, date, rationale, alternatives, consequences and approval for material decisions. Keep unresolved questions visible. A proposal or illustrative mockup is insufficient evidence of a shipped feature. Update the root README when setup or runnable checks change. Check relative links and examples before handoff.
