# PetConnect

PetConnect makes legacy shelter records useful to foster families and shelter staff. Computer use reads the current PetPoint-shaped record, so the application does not depend on direct database access.

## What it does

### Foster care companion

1. A foster family selects the animal staying with them at `/foster`.
2. They ask a pet-specific question about food, medication, activity, behavior, or routines.
3. PetConnect uses computer control to read the relevant PetPoint screens when the record is missing or no longer fresh.
4. Claude answers from that record, separates record facts from general care guidance, and escalates medical or safety concerns to a human.
5. Every answer shows whether it came from a live read, the current cache, or a stale fallback and when PetPoint was last checked.

Recently used records are cached under `.petconnect/` and refreshed in the background. The assistant is read-only: it cannot edit PetPoint, diagnose, prescribe, or replace shelter staff or a veterinarian.

### Volunteer and staff workflow

1. A volunteer selects any animal from the clone and submits `/intake`.
2. Claude plans a report-specific browser route; computer use reads the current record.
3. Claude labels the report as an update, concern, or contradiction.
4. Arcade MCP alerts staff in Slack.
5. Staff approves or rejects the change on `/`.
6. After approval, Claude chooses the write order and computer use adds an Activity and Profile Comment. A concern also adds a volunteer-reported Exam.

PetConnect only adds records. It never overwrites core animal or structured profile fields.

## Run

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

- Dashboard: `http://127.0.0.1:4111/`
- Volunteer intake: `http://127.0.0.1:4111/intake`
- Foster care companion: `http://127.0.0.1:4111/foster`

Add your credentials and clone URL to `.env`. The PetPoint clone is in `petpoint-mock/`.

Cache behavior can be tuned with `PETPOINT_CACHE_TTL_MS`, `PETPOINT_REFRESH_INTERVAL_MS`, `PETPOINT_ACTIVE_WINDOW_MS`, and `PETPOINT_MAX_STALE_MS`. The defaults use a two-minute foreground cache, refresh recently used pets every five minutes, and permit a clearly labeled stale fallback for up to one hour if PetPoint is unavailable.

## Check

```powershell
npm run build
```
