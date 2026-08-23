# Volunteer Check-In Questionnaire — Spec

## Design principles

- **Additive only.** Every answer becomes a *new* record (Activity, Exam, or Profile Comment). Nothing a volunteer submits ever overwrites an authoritative field (Express core fields, Profile's Lived With/Interacted With/Tested With classifications). Those stay staff-set.
- **Per-visit, fast.** Target under 2 minutes for the common case (nothing unusual). Longer branch only appears when something's actually flagged.
- **Progressive disclosure.** 5 questions always shown. 3 more appear only if the volunteer flags a concern.
- **One submission, three possible writes.** Every check-in always creates an Activity entry and a Profile Comment. It creates an Exam entry *only* if a physical or behavioral concern was flagged.

## The questions

### Always shown (~30–45 sec)

| # | Question | Type | Notes |
|---|----------|------|-------|
| 1 | Your name | Short text, required | Identifies the volunteer for the record |
| 2 | What did you do today? | Single select: Walk / Play & Enrichment / Grooming / Training / Just fed / Other | |
| 3 | How would you rate today overall? | Single select: 🙂 Great / 😐 Okay / 😟 Some concerns / 🚨 Urgent | Drives whether Section B appears |
| 4 | Energy level | Single select: Low / Normal / High | |
| 5 | Anything else staff should know? | Free text, optional | Always folded into the narrative |

### Only shown if Q3 = "Some concerns" or "Urgent" (~1 more min)

| # | Question | Type | Notes |
|---|----------|------|-------|
| 6 | What did you notice? | Multi-select checkboxes (see list below) | |
| 7 | Describe what happened | Free text, required if any box checked in Q6 | |
| 8 | Does this need a vet to look today? | Single select: Yes, urgent / Can wait / Not sure | Sets Exam urgency |

**Checkbox list for Q6** (generic, clinically-reasonable — swap for SPCA's own vocabulary once you have it):

*Physical:* Limping / favoring a leg · Wound, cut, or scrape · Swelling · Discharge (eyes/nose/ears) · Vomiting or diarrhea · Excessive scratching or hair loss · Difficulty breathing · Refused food/water

*Behavioral:* Growled or snapped · Seemed fearful or hid · Excessive barking/vocalizing · Aggressive toward other animals · Aggressive toward people · Very low energy / unresponsive

*Other:* free text

## Field mapping → clone / PetPoint equivalent

| Question(s) | Destination | Field mapping |
|---|---|---|
| 1, 2, 4, 5 (no concern flagged) | **Activity record** (Details → Activity) | `activity_date`=today, `activity_type`=Q2, `notes`= "Energy: {Q4}. {Q5}" |
| All questions, always | **Profile Comment** (Profile tab) | `entry_date`=today, `author`=Q1, `comment`= full narrative combining every answer — this is the single human-readable summary medical staff scan first |
| 6, 7, 8 (only if concern flagged) | **Exam record** (Details → Medical) | `exam_date`=today, `exam_type`="Emergency" if Q8="Yes, urgent" else "Follow-up", `findings`=Q6 checklist + Q7 text, `vet_tech`=Q1 (labeled as volunteer-reported, not a clinical exam) |

Nothing writes to: `animals` core columns (Express tab), or `profile_json` (the Lived With/Tested With/Activity Level structured fields) — those stay staff-only.

## Why route the urgent case into Exam, not just Activity

Medical staff scanning PetPoint for things needing attention likely look at exam/medical history, not the general activity log. A volunteer-flagged concern should show up where medical staff already look, clearly labeled as volunteer-reported so it doesn't get confused with an actual vet exam — hence the `[Volunteer-reported]` prefix on `findings` and using `vet_tech` for the volunteer's name.
