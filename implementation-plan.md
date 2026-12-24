# Noovosoft Premier League 2027: Auction Manager Implementation Plan

Source: `company_cricket_auction_implementation_plan.pdf`. This file replaces the PDF as the working plan. Open questions are in [section 10](#10-open-questions); answers there change the rules in sections 3 and 4.

## Tournament at a glance

| Setting | Value |
| --- | --- |
| Tournament | Noovosoft Premier League 2027 |
| Teams | 4 |
| Players | about 28, not yet confirmed |
| Squad size | 6 to 8 per team, captain included (5 to 7 bought at auction) |
| Captain draw | 4 iconic players |
| Auction pool | all non-captain players (24 if there are 28) |
| Starting budget | 1,000 points per team |

## Objective

A standalone, frontend-only web app to run the player auction for the Noovosoft Premier League 2027. It runs on one laptop, works without internet after setup, keeps its data after a refresh, and needs no backend, database or hosting.

## Operating model

One laptop is the auction controller, connected to a projector or TV. The auctioneer operates the app and everyone watches the shared screen. No multi-device sync is needed.

## 1. Auction workflow

The work splits into two phases. Teams and players are set up ahead of time by the organisers. On auction day, **Start Auction** on the landing page opens the captain lucky draw, and the event runs from there.

| Phase | Step | Module | Outcome |
| --- | --- | --- | --- |
| Before auction day | 1 | Tournament setup | Team names, colours, budgets and auction rules configured. |
| Before auction day | 2 | Player registration | Player sets defined; player list, roles, sets, base prices and the four iconic players entered. |
| Auction day | 3 | Captain lucky draw | The four iconic players randomly assigned to the four teams. First thing after Start Auction. |
| Auction day | 4 | Live player auction | All non-captain players auctioned and winning bids recorded. |
| Auction day | 5 | Team formation | Squads, player counts and remaining budgets reviewed. |
| Auction day | 6 | Results and export | Final squads published; PDF, Excel and JSON backup exported. |

Setup stays reachable from the landing page through a low-key Setup link, so it does not compete with Start Auction on the projector.

## 2. Default configuration

All values are editable in Settings. None are hard-coded.

| Setting | Default |
| --- | --- |
| Tournament name | Noovosoft Premier League 2027 |
| Teams | 4 |
| Players | At least teams × minimum squad = 24; about 28 expected, not confirmed |
| Minimum squad | 6, captain included |
| Maximum squad | 8, captain included |
| Iconic players (captains) | 4, one per team |
| Auction pool | Every player who is not a captain |
| Budget per team | 1,000 points |
| Base price | Set per player; 50 points when none is given |
| Minimum bid increment | 10 points |

## 3. Functional requirements

### 3.1 Tournament setup

- **R1.1** Create and edit four teams: name and colour. Purse, minimum squad and maximum squad are set once for all teams.
- **R1.2** Configure tournament name, default base price, bid increment, iconic-player count and auction rules.
- **R1.3** Block the auction from starting until required setup is complete: all teams named, all players entered with a base price, and exactly four iconic players flagged. Start Auction shows what is missing instead of opening the draw.

### 3.2 Player management

- **R2.1** Add, edit and remove players; search and filter the list.
- **R2.2** Fields: name, employee ID (optional), role, batting and bowling details, set, base price, photo (optional), iconic-player flag. An empty base price falls back to the set's base price, then the tournament default.
- **R2.5** Players are grouped into sets (default: Marquee, Batters, Bowlers, All-rounders, Wicket-keepers). Organisers can rename, add, remove and reorder sets; the order is the auction order. Each set can carry its own base price.
- **R2.6** Every non-iconic player belongs to exactly one set before the auction can start. Iconic players are not in a set. A new player's set follows their role until someone picks a set by hand.
- **R2.3** CSV import, with validation for duplicate players and missing required fields.
- **R2.4** Exactly four iconic players are required before the captain draw.

### 3.3 Captain lucky draw

- **R3.0** The draw is the first screen after Start Auction on the landing page.
- **R3.1** Show the four iconic players (the captain pool) and the four team slots.
- **R3.2** Run an animated draw where each team in turn draws its captain from the remaining pool. *Built:* the team on the draw is shown in the spotlight; the auctioneer presses Draw captain or Space, a highlight jumps at random between the captains still in the pool (never twice in a row on the same one), slows and lands on the drawn one, who then appears in the team's slot. Teams go in list order unless the auctioneer taps another waiting team first.
- **R3.3** Each captain and each team is assigned exactly once.
- **R3.4** Each captain is added to the team's squad automatically and excluded from the regular auction.
- **R3.5** Each assignment is saved immediately. *Built:* the pick is saved before the reveal animation, so refreshing mid-draw cannot re-roll it.
- **R3.6** Reset draw clears all picks after a confirm step, for rehearsals. It is not offered once the player auction has started. Start player auction appears once every team has a captain, and the auction screen refuses to open before that.

### 3.4 Live player auction

- **R4.1** Show one player at a time: name, role, photo, base price and current highest bid.
- **R4.2** Show all four teams with remaining budget and squad capacity.
- **R4.3** Per-team bid buttons using the configured increment; optional custom bid entry by the auctioneer.
- **R4.4** A bid is valid only if it exceeds the current bid, the team can afford it, and the team is below its maximum squad.
- **R4.5** The player is assigned and the amount deducted only when the auctioneer confirms the sale.
- **R4.6** Support Sold, Unsold, skip to next player, repeated rounds for unsold players, and undo last action.
- **R4.9** Every player must be sold. Unsold players come back in the next round, round after round, until all are sold. After a round with no sales at all, the auctioneer can allocate the remaining players by draw instead (see Q1). Setup blocks the auction when the squads cannot hold every pool player or the purses cannot cover every base price.
- **R4.7** Keep a timestamped activity and bidding history.
- **R4.8** *Built:* the auction screen shows the player on the block as a trading card with the current bid, leading team and bid history; each team row shows purse, squad, its highest allowed bid and a bid button. Keys: 1 to 9 bid for that team, S sold, U unsold, N skip, Ctrl+Z undo. A sale shows a full-screen SOLD moment. Each round ends with Start next round (and Allocate by draw after a round with no sales); the auction ends with a squad summary once every player is sold.

### 3.5 Team squads and results

- **R5.1** Per team: captain, purchased players, roles, total spent and remaining budget.
- **R5.2** Show squad completion; block completion while any team is below the minimum squad.
- **R5.3** Side-by-side comparison of all four teams.
- **R5.4** Show highest-priced player, spending per team, unsold players and full purchase history.
- **R5.5** Export team squads to PDF and Excel, and the complete state to JSON.

## 4. Auction rules and safeguards

| Rule | App behaviour |
| --- | --- |
| One active player | Only one player is in the live auction at a time. |
| Opening bid | The first bid on a player is at least that player's base price. |
| Increasing bids | Each new bid must exceed the current highest bid. |
| Budget validation | Bids above the team's remaining budget are rejected. |
| Squad limit | A team at its maximum squad cannot bid. |
| Unique ownership | A player can be sold to one team only. |
| Sale confirmation | No budget deduction or player assignment until the auctioneer confirms. |
| Unsold players | Built: they come back in the next round until sold. The auction ends only when every player is sold. |
| Undo | The last action can be reversed, including budget and squad changes. |
| Reserve budget | Built, always on: a team's highest bid leaves enough for every player still to come to be sold at base price, its own minimum buys included. With plenty of room elsewhere this is the cheapest base prices for its remaining minimum buys. See Q2. |
| Fair share | Built, added during the build: a team that has reached its minimum squad may only keep buying while enough players remain for every other team to reach theirs. Without it, a test run ended 8 / 8 / 8 / 3. A held team's button reads "Held for others" and its row explains why, for example "Team 2 and Team 3 need 4 more players to reach 6; 3 left after this one." |

## 5. Technical architecture

| Layer | Choice | Purpose |
| --- | --- | --- |
| Frontend | React 19 + TypeScript + Vite 8 (scaffolded) | Standalone browser app |
| Styling | Tailwind CSS | Responsive, projector-friendly layouts |
| State | Zustand | Shared tournament and auction state |
| Persistence | LocalStorage | Restore state after refresh or browser restart |
| Backup | JSON export and import | Recover if browser storage is cleared |
| Motion | Framer Motion (optional) | Captain draw and auction animations |
| Exports | SheetJS and jsPDF | Excel and PDF reports |

### Source structure

```
src/
  components/   layout, common, auction
  features/     tournament, players, captain-draw, live-auction, teams, results
  stores/       tournament, player, auction
  services/     storage, auction, export
  types/
  utils/
  App.tsx
```

### Core data entities

- **Player set:** id, name, basePrice (optional). Its position in the list is its auction order.
- **Player:** id, name, employeeId (optional), role, setId (none for iconic players), basePrice (optional), isIconic, photo (optional).
- **Team:** id, name, colour, captainId, budget, remainingBudget, playerIds.
- **Captain pick:** teamId, playerId, drawnAt. Stored with auction-day progress, separate from setup.
- **Auction state:** status, currentPlayerId, highestBid, highestBidTeamId, soldPlayerIds, unsoldPlayerIds.
- **Auction event:** id, type, playerId, teamId, bid amount, timestamp, and the state needed to reverse it.

## 6. Persistence and recovery

- **R6.1** Auto-save every meaningful state change to LocalStorage.
- **R6.2** On startup, load and validate saved state before showing the dashboard.
- **R6.3** Persist captain assignments, current player, current bid, budgets, squads and auction history.
- **R6.4** Export Backup (JSON) and Import Backup actions.
- **R6.5** Reset Auction with a confirmation step. Resetting auction progress is separate from deleting the player and team setup. *Built:* setup is read-only while an auction is in progress, with a Reset auction action on the setup screen.
- **R6.6** Last-saved indicator; handle storage quota and corrupted-data errors without crashing.

LocalStorage belongs to one browser profile on one laptop and does not sync anywhere. Use one controller laptop throughout and keep a JSON backup in a separate location.

## 7. Development schedule

| Day | Focus | Deliverables |
| --- | --- | --- |
| 1 | Project and settings | Setup, routing, styling, tournament settings, team setup. |
| 2 | Player management | Player CRUD, roles, iconic selection, CSV import and validation. |
| 3 | Captain draw | Random assignment, animation, reveal, persistence. |
| 4 to 5 | Live auction | Bidding flow, budget validation, sold and unsold, undo, event history. |
| 6 | Squads and exports | Team views, summary, PDF and Excel exports, JSON backup and restore. |
| 7 | Testing and rehearsal | Full auction run, refresh recovery, edge cases, projector tuning. |

**MVP scope:** tournament setup, player registration, captain draw, live auction, budget validation, final squads, LocalStorage persistence and JSON backup and restore. Build and rehearse these first. Animations and extra reports come after the core flow is reliable.

## 8. Testing checklist

- [ ] Refresh during setup, captain draw and live bidding; the exact state is restored.
- [ ] Close and reopen the browser; saved data is restored.
- [ ] Bid above a team's remaining budget; rejected.
- [ ] Bid from a team at its squad limit; rejected.
- [ ] Sell the same player twice; prevented.
- [ ] Undo a confirmed sale; player status, team budget and squad are restored.
- [ ] Unsold players come back round after round; allocation by draw places the rest after a round with no bids.
- [ ] Export JSON, clear data, import the backup; everything is recovered.
- [ ] Run at projector resolution; key text is readable from the back of the room.

## 9. Auction-day preparation

- [ ] Enter and verify all player names and roles.
- [ ] Confirm the four iconic players and the team names.
- [ ] Run a full practice auction on test data, then reset.
- [ ] Export a fresh JSON backup before the start.
- [ ] Charge the laptop, connect the projector or TV, have a charger and HDMI adapter at hand.
- [ ] Close other apps and tabs; use the same browser profile throughout.
- [ ] Assign an auctioneer, a scorekeeper or observer, and a player coordinator.
- [ ] After the auction, export final squads and a second JSON backup.

## 10. Open questions

Each question has a proposed default. Unless someone objects, development goes ahead on the default.

### Auction rules

**Q1. What happens to players nobody wants?** *Decided: every player must be sold.*
Each team must buy at least 5 players (squad of 6 with the captain), so 4 teams need 20 from the pool and can take up to 28. With 28 players the pool is 24, which leaves 4 spare above the minimum. A team can still end below 6 if it stops bidding while players go unsold.
*Built:* unsold players return in the next round, with no limit on rounds. If a round ends with no sales at all, the auctioneer may instead allocate the remaining players by draw: each goes at base price to a random team that has room and can pay while keeping its reserve, teams below the minimum squad first. Drawn players are marked "draw" on the final squads and logged, and the allocation can be undone. Setup checks that the squads can hold every pool player and that the purses can pay base price for all of them in some split between the teams. The reserve rule (Q2) keeps that true after every sale, so the draw always has a home for each player.

**Q2. Should the reserve-budget rule be mandatory?**
Without it, a team can spend 980 points on two players and be unable to make its other three minimum buys. The maximum bid for a team is: remaining budget minus (minimum buys still needed after this purchase × base price). Buys beyond the minimum squad need no reserve. Because base prices differ per player, the reserve uses the lowest base price among players still in the pool. If that is 50, a team's first purchase is capped at 1,000 − 4 × 50 = **800 points**.
*Built:* mandatory, always on, and extended during the build. Reserving only for minimum buys let a team spend its whole purse with places still open; once the other squads filled, the last players had nobody who could pay and the rounds never ended. Pricing the extra buys at the cheapest base price was not enough either: with a 150-point marquee set, 19 in 2,000 simulated auctions still got stuck, and 949 in 2,000 with 600-point purses. The highest bid is now the most a team can pay while the players still to come can all be sold at base price: each team within its room, purse and minimum. A search over price groups checks this, under 10 ms per screen for realistic setups. When others have plenty of room it gives the same 800-point cap as above. `npm test` runs the simulations.

**Q3. What happens when only one team can still bid?**
Once three teams reach the maximum squad of 8, the remaining players have a single possible buyer and there is no contest.
*Proposed default:* the player goes to that team at base price, confirmed by the auctioneer.

**Q4. Does a captain cost anything against the team budget?**
The source plan does not say.
*Proposed default:* captains are free; every team starts the auction with the full 1,000 points.

**Q5. Can the current highest bidder raise its own bid?**
*Built:* no. The leading team's bid button shows Leading and is disabled.

**Q6. Is the iconic-player count tied to the team count?**
R1.2 makes it configurable, but R2.4 and R3.3 require exactly one captain per team.
*Proposed default:* iconic-player count always equals team count and is not edited separately.

**Q7. In what order are players put up for auction?**
*Built:* set by set, in the order on the Sets tab, random within each set (shuffled with the same unbiased generator when the round starts, and saved). The order stays hidden: the screen shows only how many players are left in each set, never who comes next, so teams cannot save their purse for a known player. The auctioneer can skip the current player to the end of their own set, so the set order always holds; the last player left in a set cannot be skipped.

**Q8. How are player base prices decided?**
Base price differs per player, so someone has to set each one before auction day. Base prices also eat into the purse: if they average 80 points, each team's six purchases cost at least 480 of its 1,000 points before any bidding starts.
*Built:* each set can carry a base price (for example Marquee 100, other sets 50), and a player can override it. Organisers still need to confirm the actual prices and who assigns them.

### Technical

**Q9. How is the app opened on auction day?** *Decided.*
A local server on the auction laptop: `npm run auction` builds the app and serves it at `http://localhost:5173`. This allows clean URLs (`/setup/players`, `/draw`), which need a server that falls back to `index.html`. The laptop needs Node installed, and the server must be started before the event; no internet is needed once dependencies are installed.

**Q10. How are LocalStorage origins kept stable?**
Data saved under `localhost:5173` is invisible under `localhost:5174`. A port change on the day looks like data loss.
*Done:* dev and preview both run on port 5173 with `strictPort: true`, so setup entered during development is visible on auction day and a busy port fails loudly instead of moving. Fonts and assets are bundled locally. Use `localhost`, never `127.0.0.1`: they are different origins with separate storage.

**Q11. Where are player photos stored?**
LocalStorage holds about 5 MB per origin. Twenty-eight photos stored as base64 at 200 KB each exceed that.
*Proposed default:* resize to a small square thumbnail (about 200 × 200 px, JPEG) on upload and keep them in LocalStorage. Move to IndexedDB only if that proves too small.

**Q12. How is undo implemented?**
The source plan suggests reversible deltas per event.
*Built:* every auction action saves the previous state first (up to 100 steps, kept across refreshes). Undo restores it exactly, budgets and squads included, and writes an "Undid the ..." line to the activity log.

**Q13. How do we show the draw was fair?** *Partly done.*
The captain draw picks each captain with `crypto.getRandomValues`, using rejection sampling so every captain left in the pool is exactly equally likely (checked over 200,000 draws: 24.88 to 25.12% each). Each pick is stored with its time. Still to do: the same generator for player order within a set, and showing picks in the activity log once it exists.

**Q14. Which SheetJS package?**
The `xlsx` package on the npm registry is outdated; SheetJS now publishes from `cdn.sheetjs.com`.
*Proposed default:* install from the SheetJS CDN tarball, pinned to a version.

### Optional

**Q15. Should the projector get its own audience view?**
A second browser window on the projector shows the current player, bids and team budgets, while the auctioneer works in the controller window on the laptop screen. Both windows run in the same browser, kept in sync with `BroadcastChannel`, so no backend is involved.
*Proposed default:* not in the MVP; add after Day 7 if time allows.

### Format

**Q16. Does the maximum of 8 include the captain?**
Confirmed: the minimum of 6 includes the captain. The app reads the maximum of 8 the same way, so each team buys 5 to 7 players at auction.
*Proposed default:* captain included in both. If the maximum excludes the captain, set Maximum squad to 9 on the Tournament tab; no code change is needed.
