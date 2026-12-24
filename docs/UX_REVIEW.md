# Night Press · first-visit walkthrough

Scope is the local candidate. This is a task-based expert walkthrough and browser regression report, not a usability study with recruited participants or an accessibility conformance certificate.

## Product treatment

Keep the opening promise. Use independent and guided entry for histories with four or more distinct training days. Short histories go straight to an explanation of what counts and the remaining days. No fabricated identity. The optional guide links actual destinations and can be exited from navigation. The same journey can be replayed. Keep four destinations, put evidence and history behind contextual summaries and put a concrete goal on Home.

No design plugin was installed. The previously reviewed [Frontend Design guidance](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) informed the illustrative direction, typography and visual hierarchy. The candidate uses React, original inline SVG and CSS. No hosted assets, tracking or new dependencies.

## Tasks and observations

- Start from the landing page in English, try the example, choose the guided route, explain why the personality was assigned, inspect the first earned pin, close with Escape, visit the weekly goal and find the card. The guide hands off to the real collection rather than a static tutorial. Test keyboard focus on close and when moving between destinations.
- Repeat as an experienced visitor, go straight to Home, find the next objective, XP history and next unlock. Replay the guide without changing credits. The original home confused the weekly total with the next award. The revised home separates these and places the objective before the ledger in reading order.
- Check alternate samples and short histories. A synthetic sample with eleven daytime starts and one at 18:00 now earns Day Shift. The old fallback could joke about an irregular schedule even when daytime dominated. Weekend wins a tie with daytime. A change to this classification can also change historical portraits and Plot Twist evidence after recomputation.
- Try Portuguese with the guide, browse a set, find a locked requirement, inspect a secret, and review a previous card. Long translations and keeping both guide actions reachable on small screens are the main layout risks.
- Next moderated test should use unfamiliar participants and fictional profiles. Ask them to explain the purpose, identify the evidence, say when a mission ends, choose a collectible, describe how to earn it and name a reason to return. Record wrong turns, mistaken XP expectations and whether the jokes feel accurate. No claims of delight or retention from automated coverage.

## Ten usability heuristics

Using [Nielsen Norman Group’s ten heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/).

| Principle | Evaluation and remaining risk |
|---|---|
| System status | Active destination, weekly credits, numeric progress, earned dates and expiry visible. The snapshot cannot predict live changes. |
| Real-world language | Explain XP and training days. Distinguish week totals from the next credit. Verify that people connect pins with medals. |
| Control | Direct entry, end guide, replay, Escape and profile controls. Browser Back does not traverse internal views. |
| Consistency | One pin component with tier marks, status words and set counts. Monitor illustration readability at thumbnail scale. |
| Error prevention | No award write on replay. Private deletion requires confirmation. Missing evidence withholds the portrait. |
| Recognition | Visible requirements, next unlock and set filters reduce recall. Secret conditions intentionally withheld. |
| Efficiency | Direct path and ledger filters. Short histories bypass the full reveal. |
| Minimalism | Compact portrait, prominent goal and progression, recent and upcoming pin strip. Review dense mission tabs on small screens. |
| Recovery | Retry for sync, translated failures, removable filters and empty states. No refresh recovery for intentionally ephemeral private review. |
| Help | Contextual evidence, mission reasons and replay. Recheck comprehension with outside testers. |

## Accessibility and release

[WCAG 2.2](https://www.w3.org/TR/WCAG22/) AA target. Reviewed reflow at small phone, tablet and desktop widths, keyboard access to the language selector, dialog dismissal and return focus, heading hierarchy, programmatic button labels, status text, non-color tier and progress cues and reduced motion. A decorative SVG is hidden from assistive technology and the button supplies the name and requirement. Remaining work includes screen-reader testing of guide changes, manual zoom and spacing, high contrast and complete contrast and keyboard audits. Current walkthrough does not clear production release gates.
