# Hevy Arena

Hevy records your workouts. Arena discovers what kind of gym person you've become.

- Keep personality, progression and rewards complementary. Use stable IDs and localized, data-driven templates for personalities, missions and achievements. Use factual humor, reward returns, respect rest and simulate progression before setting XP thresholds.
- Deliver a mobile-first independent companion. Default to English (en). Support pt-PT, pt-BR, es, fr and de. Localize prose, dates, units and plurals. Aim for WCAG 2.2 AA and reduced motion. Consider Frontend Design and seek approval before establishing the visual identity.
- Keep scope changes, major dependencies, new infrastructure and costs subject to approval. Stay within included quotas. Use the existing hevy-arena Worker and OAuth app. Never expose secrets, tokens, private workouts or callback query strings in Git, logs, responses or assets.
- Limit data to the authorized user. Plan for deletion, revocation, provider safeguards and a privacy notice before account testing. No sharing without explicit Hevy approval and user authorization. No cross-user analytics or AI training.
- Start each feature or fix on a dedicated branch from current main. Preserve unrelated work. Push and verify the feature branch, then open a PR. Never commit or push directly to main.
- Routine merges, compatible forward migrations and production deployments within the existing scope are permanently authorized. Codex may merge its own PRs after essential validation, without manual PR review or release approval. Release completed permitted functionality immediately to the existing hevy-arena Worker.
- Before merging, inspect the full diff against current main, run relevant synthetic tests and verify the release build for runtime changes. Respect required GitHub checks and branch rules. If blocked, report the exact blocking rule and setting. Keep production writes separate from feature validation.
- Follow the [release procedure](README.md#routine-production-releases). Verify the merged main revision, live assets, health, bindings and affected flows. Recover safely on failure. Preserve privacy, erasure, consent, quota and data integrity safeguards. Never enable a new Hevy purpose, audience or scope without the corresponding authorization.
- Use project Node 24, inspect status and remotes, test incrementally with synthetic data, review the diff, stage intended files only, make a Conventional Commit and verify the push and deployment. Never commit generated files or credentials. Preserve unrelated work.
- Validate live OAuth, D1, signed webhook handling and reconciliation before substantial gameplay work. Measure actual Cloudflare CPU for authentication and historical sync. Request integration review as soon as the testable flow and privacy disclosures are ready.

## Strict token efficiency

- The entire existing roadmap is authorized for continuous, implementation-first development. Resolve reversible details independently, deliver working UI and backend together, and continue past external gates. Seek approval for scope expansion, new costs and new infrastructure. Keep provider permissions independent.
- Inspect only directly relevant files. Avoid repeated reads, broad searches and unnecessary tool calls. Avoid subagents and additional skills unless required.
- Preserve security, correctness and accessibility. Run only targeted tests with synthetic data. Never repeat passing tests without relevant changes. Group comprehensive validation into integration after substantial implementation.
- Update documentation only when its information materially changes.
- After UI changes, reuse the existing preview server and automatically open only the latest interactive preview in the default browser. Start a server only if needed. Verify served assets against the latest build.
- Keep generated previews in previews/, outside Git. Overwrite outdated previews. Capture screenshots only when necessary for debugging or validation. Never generate before-and-after comparisons, screenshot galleries or visual reports.
- Limit final reports to 100 words. After UI changes, include the localhost URL and standalone preview limitations. Stop once the requested acceptance criteria are met.
