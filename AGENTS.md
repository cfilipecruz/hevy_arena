# Hevy Arena

Hevy records your workouts. Arena discovers what kind of gym person you've become.

- Keep personality, progression and rewards complementary. Use stable IDs and localized, data-driven templates for personalities, missions and achievements. Use factual humor, reward returns, respect rest and simulate progression before setting XP thresholds.
- Deliver a mobile-first independent companion. English defaults to en with Portuguese from Portugal (pt-PT). Localize prose, dates, units and plurals. Aim for WCAG 2.2 AA and reduced motion. Consider Frontend Design and seek approval before establishing the visual identity.
- Keep scope changes, major dependencies, new infrastructure and costs subject to approval. Stay within included quotas. Use the existing hevy-arena Worker and OAuth app. Never expose secrets, tokens, private workouts or callback query strings in Git, logs, responses or assets.
- Limit data to the authorized user. Plan for deletion, revocation, provider safeguards and a privacy notice before account testing. No sharing without explicit Hevy approval and user authorization. No cross-user analytics or AI training.
- Create a dedicated branch from current main before starting each new feature or fix. Keep unrelated work separate. Push and verify the feature branch for review. Never commit or push directly to main. Keep production migrations, registration and deployment out of feature validation. Use a reviewed merge for release.
- Use project Node 24, inspect status and remotes, test incrementally with synthetic data, review the diff, update documentation, stage intended files only, make a Conventional Commit and verify the push and deployment. Never commit generated files or credentials. Preserve unrelated work.
- Validate live OAuth, D1, signed webhook handling and reconciliation before substantial gameplay work. Measure actual Cloudflare CPU for authentication and historical sync. Request integration review as soon as the testable flow and privacy disclosures are ready.

## Interactive UI review

After every UI implementation batch, refresh or start the latest interactive local preview and automatically open it in the user's default browser. Reuse the existing server whenever possible. Verify that the served assets match the latest build. Include the localhost URL and any functionality unavailable in the standalone preview in the final report. Maintain a dedicated local previews/ directory for standalone previews and visual review artifacts. Keep generated preview files out of Git. Save both directions of a card turn in previews/ when reviewing flip animations.
