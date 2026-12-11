# CLOCKWORK v1.0

Private manual time recording and Kentlincs A4 landscape timesheets for the owner of this Site.

## Rebuild and portability

The private ChatGPT Sites source repository contains this project. Obtain source repository access for this Site from Sites and clone the returned repository on the supplied branch. Preserve the package lock, application source, SQL migrations and Node version requirement in package.json. Export JSON from Settings separately. The Git repository holds code and schema. The native database holds employment records.

Use Node 24, install with the Sites dependency installer, and build with the Sites build helper. Run `node tests/acceptance.mjs` and `node tests/timesheet-ui.mjs` from the checkout. The first suite creates an isolated Miniflare D1 and removes its temporary test database. Results go to evidence/acceptance-results.json. The isolated test workspace on the hosted Site is available at /?test=1.

To recover into another owner-private Sites installation, obtain the new private project ID, update .openai/hosting.json for that Site, retain the DB binding and apply the committed Drizzle migrations during deployment. Set the owner email in the server-only API route to the authorised owner and confirm the native access list. Sign in and use Settings → Validate a backup. Review the counts and confirm. Previously approved PDFs remain available as original bytes. The code does not require a paid external provider.

## Storage and change control

The Worker uses a native Sites D1 binding named DB. The heads table selects the active stream and revision for an authenticated owner and workspace. The ledger table stores immutable events keyed by owner, stream and sequence, with a unique action ID in each stream. Each event contains the UTC timestamp, command, reason, changed entities, prior version pointers and old/new values. Entities cover profile, effective-dated rules, sites, sessions, daily notes and travel overrides, accommodation nights, mileage, approvals and pending revisions. Site details are captured on the session. Approval stores an immutable employer form, complete PDF bytes, frozen employment rules and the earnings estimate at the time.

D1 batches insert the new journal event and advance the expected revision together. Concurrent writes must re-read. Form edits carry an opening revision so a background refresh cannot approve an obsolete draft. Restores replay every event, validate values, relationships and original PDFs, stage into another stream and conditionally switch the active pointer. Divergent histories are protected. Test and live streams have distinct owner keys and backup realms.

## Time and payment rules

Store exact UTC instants and the recorded time zone. Compute actual elapsed time between instants. Assign the complete session to its chosen working date. For each day sum the milliseconds of completed intervals, discard the fractional minute once, then deduct the configured travel minutes once, capped at gross minutes. An open interval contributes a provisional live estimate on the dashboard. It blocks approval. Unknown times remain incomplete.

The weekly threshold uses the Monday terms. Overtime accrues in work-date order. Where a rate changes within a week, overtime minutes are priced at the terms of their assigned date. Monthly/annual results include those days’ share of each weekly calculation. A salary-equivalent hour equals annual salary divided by 52 and contracted weekly hours. Calculate with full precision and round only displayed money. Nights away use the recorded accommodation date and applicable allowance. Approved weeks retain the rates frozen on first approval. A later correction prepares the next revision for owner approval.

## Offline and recovery limits

An authenticated open tab can queue clock actions in IndexedDB. A positive server acknowledgement or matching event is required to report a synchronised write. Reconnect with the same owner and browser to drain the queue. Reopening from cold needs internet for authentication. Closed-app background synchronisation, guaranteed survival of browser storage eviction and universal home-screen installation are unavailable. Export pending actions from the status panel before clearing browser data. Exports are plain, private files to be stored by the owner. A JSON recovery request is limited to 32 MiB. Downloaded CSV has current records and complete event data, including original timestamps and archive payloads. Keep independent JSON backups and approved PDFs.

The one-page employer form rejects unsupported glyphs and entries that cannot fit readably. Private notes, earnings, rates and application labels never enter the form. The reference image and original source numbers are documented in evidence/reference-comparison.json. Waiting owner-device checks are recorded in the acceptance report.

## Owner review

The full 67-check record, browser observations, PDF evidence and outstanding handset checks are in evidence/owner-review.json. Run the tests in the isolated workspace before recording employment data.
