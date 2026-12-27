# Night Press · first-visit walkthrough

Scope is the local candidate. This is a task-based expert walkthrough and browser regression report, not a usability study with recruited participants or an accessibility conformance certificate.

## Product treatment

Keep the opening promise. Use independent and guided entry for histories with four or more distinct training days. Short histories go straight to an explanation of what counts and the remaining days. No fabricated identity. The optional guide links actual destinations and can be exited from navigation. The same journey can be replayed. Keep five destinations, put evidence and history behind contextual summaries and put a concrete goal on Home.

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
| System status | The XP chip distinguishes a gain from a balance. Completed days have a tick and a numeric credit. Session status reports when the browser checked. |
| Real-world language | Filters, Sort by, XP Breakdown and History have direct equivalents in European Portuguese. Humor stays in the collectible names and observations. |
| User control | Undo a profile choice by selecting the automatic option. Stop tracking, clear a planned day or replay onboarding. Browser Back restores the main destination. |
| Consistency | One set of spacing and surface tokens, accessible segmented buttons, aligned front regions and the same tier controls on both faces. |
| Error prevention | Offer only earned display items. Keep scoring boundaries fixed. The inbox requires an explicit visit and deletion still needs confirmation. |
| Recognition | Show the medal art and next unlock on Home. Mark the current tier and label days. Small tier targets should still be tried on physical devices. |
| Efficiency | Go straight from Profile settings to the appropriate friend controls. Skip onboarding without losing an explicitly saved tip preference. |
| Minimalism | A single prominent quest replaces repeated progress displays. Calendar credits expand individually. Monthly bars lead to the full history. |
| Recovery | Clear filters resets sorting and category. Invalid invitations show an error and accept another code. A private snapshot cannot be recovered after closure. |
| Help | Eligibility, XP allocation, profile choices and code safety stay close to the relevant action. Test understanding of the two invitation modes with unfamiliar users. |

### Rendered review

The phone review found uneven medal art and title positions, repeated weekly progress and a misaligned statistics row when labels wrapped. The refinement reserves card regions, makes milestones expandable and anchors values above their labels. The tablet review checked the two-column player layout and calendar alongside quest shortcuts. Desktop review covered filters, long titles, density and the revealed card back. Browser checks cover both languages and the nine sizes listed in [Night Press](../DESIGN_SYSTEM.md).

## Accessibility and release

[WCAG 2.2](https://www.w3.org/TR/WCAG22/) AA target. Reviewed reflow at small phone, tablet and desktop widths, keyboard access to the language selector, dialog dismissal and return focus, heading hierarchy, programmatic button labels, status text, non-color tier and progress cues and reduced motion. A decorative SVG is hidden from assistive technology and the button supplies the name and requirement. Remaining work includes screen-reader testing of guide changes, manual zoom and spacing, high contrast and complete contrast and keyboard audits. Current walkthrough does not clear production release gates.
