# Night Press

Run the project check and then `arena.cmd exec -- wrangler dev --local` on Windows. Visit the displayed local address and choose Explore a sample profile. The demo lives at `/?demo`. OAuth fragments take priority. Private invitations, session controls and erasure stay on the landing page.

## Reading order

- Landing introduces the promise and offers a fictional profile. A private invitation shows the existing consent disclosure.
- Home leads with the illustrated personality and one observation. The primary action opens Quests. Progress shows the rank, level, total XP and distance to the next level. XP Breakdown explains credits. XP history lists individual days.
- Medals keeps its rarity gradients and tier controls. Quests features one goal and a calendar with expandable daily credits. Friends separates manual exchanges from the local review inbox. Profile groups the showcase, ranks, seasons and settings.
- Eight sample histories include two with insufficient evidence. [Navigation](NAVIGATION.md) documents what persists.

## Component rules

Use the original SVG artwork with a readable name in HTML. Share the XP chip for rewards and balances. Use the same segmented navigation for Quests, Profile and the two Friends modes. Single-stage medals reserve space for a tier row without adding a disabled control.

The spacing scale in `src/system.css` is 4, 8, 12, 16, 24 and 32 pixels. Controls use a 12 px radius, grouped surfaces 20 px, compact labels a monospace face and personality titles bold italic display type. Lime marks active navigation and primary actions. Amber is the optional warm accent. Lavender marks player progress and social surfaces. Paper is reserved for recaps and certificates. Prefer spacing over separators.

At phone widths the five-item dock stays at the bottom. Tablet layouts pair the weekly plan with secondary activities and use four or five medal columns. Recheck both languages at 320, 375, 390, 430, 768, 820, 1024, 1280 and 1440 CSS pixels. Test motion and reduced motion, keyboard focus after a flip, and full-size long names.

## Integration boundary

The offline demo uses synthetic histories. See [First reveal](FIRST_REVEAL.md) for private session requirements and the rollout boundary.
