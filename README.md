# PetBridge

PetBridge turns volunteer animal check-ins into safe shelter-record updates.

## What it does

1. A volunteer submits `/intake`.
2. Computer use reads the animal's current record from the PetPoint clone.
3. Claude labels the report as an update, concern, or contradiction.
4. Arcade MCP alerts staff in Slack.
5. Staff approves or rejects the change on `/`.
6. After approval, computer use adds an Activity and Profile Comment. A concern also adds a volunteer-reported Exam.

PetBridge only adds records. It never overwrites core animal or structured profile fields.

## Run

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

- Dashboard: `http://127.0.0.1:4111/`
- Volunteer intake: `http://127.0.0.1:4111/intake`

Add your credentials and clone URL to `.env`. The PetPoint clone is in `petpoint-mock/`.

## Check

```powershell
npm run build
```
