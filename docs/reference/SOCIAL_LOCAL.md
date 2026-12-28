# Shared inbox and cooperative quests

This candidate runs only on a local Worker at http://127.0.0.1:8787 or http://localhost:8787 with the local D1 migrations through 0010. It never uses Hevy identity, contacts, activity, XP or scores. Production API requests receive 404. Standalone previews keep the [manual exchange](FRIENDS.md). Manual contacts and shared accounts are independent.

1. Run the project build, apply the D1 migrations locally and start Wrangler on 127.0.0.1 port 8787. Use the same origin in two separate browser profiles on that machine. Local links only work against that same test server.
2. Open /?circle, choose Shared inbox and create one alias per browser. The independent random device cookie lasts 30 days. It is HTTP-only, strict same-site and limited to the social API path. D1 stores a digest. No password, recovery or link to a Hevy account exists. Use fictional names during review.
3. Enable exact-match username search in Settings, or open Use invitation code and generate a random one-use code or fragment link. Each new invitation replaces the prior code. Only its digest is stored. The recipient still needs to send a request and the owner must accept. Exact lookup accepts an optional @ and ignores ASCII letter case. A chosen alias can coincide with a Hevy name. It proves no affiliation. Confirm identities independently before accepting.
4. Challenge a contact directly to preselect them or choose one to six friends, one of three social prompts and 1, 3, 7 or 14 days. The host and each consenting participant contribute once by pressing the activity button. Prompts are voluntary self-reports. Guests see the host name and aggregate progress. No messages, names of other guests or fitness data are transmitted to guests. A rejection closes the round. Completed rounds show a decorative team pin in expandable challenge history. Hosts can invite the same team again.
5. Removing, blocking or erasing an identity removes affected rounds. Blocking also prevents further requests and group matches. Clear an account through Settings before leaving the test. Expired identities cannot sign in and are cleaned up on new registrations. The browser cookie is the only access method. Losing it loses access.

### In-app notifications

Open the shared inbox inside the demo with a valid local account to enable team updates for that visit. Until then, For you and History make no social requests. Opening the standalone /?circle page does not enable notifications in another tab.

Migration 0010 saves Quests announcements and automatic refresh preferences with the independent local identity. Settings survive browser reloads while that account is valid. Disable polling for manual refresh. Disable the board to suppress its invitation and round prompts. Reading another identity clears its prior board summary. Search, invitations, pending replies, group quests, round status and rematches remain separate from authorized personal training. No provider associations are stored.

For you shows incoming requests, invitations and the next open round. Invitations come first, followed by rounds needing a contribution, then rounds waiting on others. Earlier deadlines win ties. History shows closed rounds and earned pins. The board reads the same local account state as the inbox and keeps a summary in memory without displaying usernames. A changed or expired account clears the summary.

In the embedded inbox, Settings lets you hide team updates from Quests for the visit. A separate setting controls automatic refresh for the tab. By default the inbox and enabled board views check when opened, every 20 seconds while visible and on returning to the tab. With automatic refresh off, reopen a view or use Refresh inbox. There are no background push messages.

### Limits

Review limits include a per-minute local registration limit of 15, 80 actions per account per minute, 100 hosted rounds and a guest list of at most six. No automatic renewal, production authentication, push notifications, external directory sync or moderation service. Before a production release review the identity lifecycle, abuse controls, consent language and deletion policies, resource limits and any infrastructure changes. Shared workout data, Hevy relationship matching and competitive scores remain outside this implementation.

### Restarting the review on Windows

From the repository in PowerShell, use the pinned project runtime. The last command stays open while the local inbox is available.

```powershell
.\arena.cmd run build
.\arena.cmd exec -- wrangler d1 migrations apply DB --local
.\arena.cmd exec -- wrangler dev --local --ip 127.0.0.1 --port 8787 --show-interactive-dev-session=false
```

Open [the app](http://127.0.0.1:8787/?demo) and choose Friends → Shared inbox. For a second account use a different browser profile or private window on the same computer. Two tabs in the same profile share a cookie. The [direct inbox entry](http://127.0.0.1:8787/?circle) also supports manual codes. The standalone HTML retains manual exchange only.
