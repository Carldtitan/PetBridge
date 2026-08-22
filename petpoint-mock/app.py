"""
Shelter Records Mock — a stateful, original test double for shelter-management
software UI flows (intake, medical, behavior, foster, activity records).

Not affiliated with, and does not reproduce any code, logo, or trademark from
any real commercial shelter software product. Layout, color scheme, and field
names are loosely modeled on publicly-visible shelter workflows for the
purpose of testing browser/computer-use automation against a safe, fake
dataset. Wordmark and copy are original.

All animal data is fictional, seeded at startup.
"""
import json
import sqlite3
import os
from datetime import datetime
from flask import Flask, g, render_template, request, redirect, url_for, jsonify

DB_PATH = os.path.join(os.path.dirname(__file__), "shelter.db")

app = Flask(__name__)


def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db


@app.teardown_appcontext
def close_db(_exc):
    db = g.pop("db", None)
    if db is not None:
        db.close()


SCHEMA = """
CREATE TABLE IF NOT EXISTS animals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_number TEXT UNIQUE NOT NULL,
    reference_id TEXT,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Active',
    stage TEXT DEFAULT 'Available',
    species TEXT NOT NULL,
    breed_primary TEXT,
    breed_secondary TEXT,
    purebred INTEGER DEFAULT 0,
    sex TEXT,
    age_group TEXT,
    dob TEXT,
    altered TEXT,
    size TEXT,
    weight TEXT,
    color_primary TEXT,
    color_secondary TEXT,
    color_pattern TEXT,
    bite_history TEXT DEFAULT 'No Bite History',
    danger TEXT DEFAULT 'No',
    location TEXT,
    sublocation TEXT,
    intake_date TEXT,
    general_json TEXT DEFAULT '{}',
    profile_json TEXT DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS profile_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
    author TEXT,
    entry_date TEXT NOT NULL,
    comment TEXT NOT NULL,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
    exam_date TEXT NOT NULL,
    exam_type TEXT,
    findings TEXT,
    vet_tech TEXT,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS surgeries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
    surgery_date TEXT NOT NULL,
    surgery_type TEXT,
    notes TEXT,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS behavior_tests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
    test_date TEXT NOT NULL,
    result TEXT,
    notes TEXT,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS foster_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
    foster_name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT,
    status TEXT DEFAULT 'Active',
    notes TEXT,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
    activity_date TEXT NOT NULL,
    activity_type TEXT,
    notes TEXT,
    created_at TEXT
);
"""

SEED_ANIMALS = [
    dict(animal_number="A0056702742", reference_id="", name="Lieutenant Purrito", status="Active",
         stage="Available", species="Cat", breed_primary="Domestic Shorthair", breed_secondary="Mix",
         purebred=0, sex="Male", age_group="Juvenile", dob="2024-11-05", altered="No", size="Small",
         weight="6", color_primary="Black", color_secondary="", color_pattern="",
         bite_history="No Bite History", danger="No", location="North Adoption Center - A Wing",
         sublocation="A01", intake_date="2025-01-17",
         general_json=json.dumps({
             "adoption_price": "75", "housetrained": "Unknown", "housetraining_comments": "",
             "special_needs": "No", "historical_environment": "Indoor", "recommended_environment": "Indoor",
             "service_animal": "No", "veterinarian": "", "allergies": "", "medications": "",
         }),
         profile_json=json.dumps({
             "lived_with_dogs": "Unknown", "interacted_with_dogs": "Unknown", "tested_with_dogs": "-- Select --",
             "lived_with_cats": "Playful", "interacted_with_cats": "Playful", "tested_with_cats": "-- Select --",
             "activity_level": "Moderate", "vocalization_level": "Low", "off_leash": "Unknown",
             "training_history": "Unknown", "known_commands": "",
         })),
    dict(animal_number="A0056702800", reference_id="", name="Biscuit", status="Active",
         stage="Stray Hold", species="Dog", breed_primary="Labrador Retriever", breed_secondary="Mix",
         purebred=0, sex="Female", age_group="Adult", dob="2022-06-01", altered="Yes", size="Large",
         weight="52", color_primary="Yellow", color_secondary="", color_pattern="",
         bite_history="No Bite History", danger="No", location="South Kennels - B Wing",
         sublocation="B12", intake_date="2025-02-03",
         general_json=json.dumps({
             "adoption_price": "150", "housetrained": "Yes", "housetraining_comments": "Previously lived outside",
             "special_needs": "No", "historical_environment": "Outdoor", "recommended_environment": "Outdoor",
             "service_animal": "No", "veterinarian": "", "allergies": "", "medications": "",
         }),
         profile_json=json.dumps({
             "lived_with_dogs": "Playful", "interacted_with_dogs": "Aggressive w/Toys or Treats", "tested_with_dogs": "Fearful",
             "lived_with_cats": "Unknown", "interacted_with_cats": "Fearful", "tested_with_cats": "-- Select --",
             "activity_level": "High", "vocalization_level": "Moderate", "off_leash": "Unknown",
             "training_history": "Basic Obedience", "known_commands": "\"Sit\" - reliable\n\"Stay\" - inconsistent",
         })),
    dict(animal_number="A0056702911", reference_id="", name="Nimbus", status="Active",
         stage="Evaluate", species="Cat", breed_primary="Domestic Longhair", breed_secondary="",
         purebred=0, sex="Female", age_group="Kitten", dob="2025-05-20", altered="No", size="Small",
         weight="2", color_primary="Gray", color_secondary="White", color_pattern="Tabby",
         bite_history="No Bite History", danger="No", location="Nursery - N Wing",
         sublocation="N04", intake_date="2025-03-11",
         general_json=json.dumps({
             "adoption_price": "0", "housetrained": "Partially", "housetraining_comments": "",
             "special_needs": "Yes", "historical_environment": "Indoor", "recommended_environment": "Indoor",
             "service_animal": "No", "veterinarian": "", "allergies": "", "medications": "",
         }),
         profile_json=json.dumps({
             "lived_with_dogs": "-- Select --", "interacted_with_dogs": "-- Select --", "tested_with_dogs": "-- Select --",
             "lived_with_cats": "Playful", "interacted_with_cats": "Playful", "tested_with_cats": "Playful",
             "activity_level": "High", "vocalization_level": "High", "off_leash": "Unknown",
             "training_history": "Unknown", "known_commands": "",
         })),
]

SEED_COMMENTS = {
    "A0056702800": [
        dict(author="Andrea", entry_date="2025-02-04",
             comment="While vaccinating on intake, Biscuit went after the food bowl when another dog approached. "
                     "Was able to redirect with treats. Seems food-guarding, especially around other dogs."),
    ],
}


def seed_if_empty(db):
    count = db.execute("SELECT COUNT(*) AS c FROM animals").fetchone()["c"]
    if count > 0:
        return
    for a in SEED_ANIMALS:
        db.execute(
            """INSERT INTO animals
               (animal_number, reference_id, name, status, stage, species, breed_primary, breed_secondary,
                purebred, sex, age_group, dob, altered, size, weight, color_primary,
                color_secondary, color_pattern, bite_history, danger, location, sublocation,
                intake_date, general_json, profile_json)
               VALUES (:animal_number, :reference_id, :name, :status, :stage, :species, :breed_primary, :breed_secondary,
                :purebred, :sex, :age_group, :dob, :altered, :size, :weight, :color_primary,
                :color_secondary, :color_pattern, :bite_history, :danger, :location, :sublocation,
                :intake_date, :general_json, :profile_json)""",
            a,
        )
        animal_id = db.execute("SELECT id FROM animals WHERE animal_number = ?", (a["animal_number"],)).fetchone()["id"]
        for c in SEED_COMMENTS.get(a["animal_number"], []):
            db.execute(
                "INSERT INTO profile_comments (animal_id, author, entry_date, comment, created_at) VALUES (?,?,?,?,?)",
                (animal_id, c["author"], c["entry_date"], c["comment"], now()),
            )
    db.commit()


def init_db():
    db = sqlite3.connect(DB_PATH)
    db.row_factory = sqlite3.Row
    db.executescript(SCHEMA)
    db.commit()
    seed_if_empty(db)
    db.close()


def now():
    return datetime.utcnow().isoformat(timespec="seconds")


def compute_age(dob_str):
    if not dob_str:
        return ""
    try:
        dob = datetime.strptime(dob_str, "%Y-%m-%d")
    except ValueError:
        return ""
    today = datetime.utcnow()
    years = today.year - dob.year
    months = today.month - dob.month
    if today.day < dob.day:
        months -= 1
    if months < 0:
        years -= 1
        months += 12
    return f"{years}y {months}m"


app.jinja_env.filters["age"] = compute_age


@app.route("/")
def animal_list():
    db = get_db()
    q = request.args.get("q", "").strip()
    if q:
        like = f"%{q}%"
        rows = db.execute(
            """SELECT * FROM animals
               WHERE animal_number LIKE ? OR name LIKE ? OR species LIKE ?
               ORDER BY id DESC""",
            (like, like, like),
        ).fetchall()
    else:
        rows = db.execute("SELECT * FROM animals ORDER BY id DESC").fetchall()
    return render_template("list.html", animals=rows, q=q, active_nav="care")


TABS = ["express", "details", "photos", "profile", "memos", "identifications",
        "vouchers", "holds", "stagelocation", "files"]


@app.route("/animals/<int:animal_id>")
def animal_detail(animal_id):
    db = get_db()
    animal = db.execute("SELECT * FROM animals WHERE id = ?", (animal_id,)).fetchone()
    if animal is None:
        return "Animal not found", 404
    exams = db.execute("SELECT * FROM exams WHERE animal_id = ? ORDER BY exam_date DESC", (animal_id,)).fetchall()
    surgeries = db.execute("SELECT * FROM surgeries WHERE animal_id = ? ORDER BY surgery_date DESC", (animal_id,)).fetchall()
    behavior_tests = db.execute("SELECT * FROM behavior_tests WHERE animal_id = ? ORDER BY test_date DESC", (animal_id,)).fetchall()
    fosters = db.execute("SELECT * FROM foster_records WHERE animal_id = ? ORDER BY start_date DESC", (animal_id,)).fetchall()
    activities = db.execute("SELECT * FROM activities WHERE animal_id = ? ORDER BY activity_date DESC", (animal_id,)).fetchall()
    comments = db.execute("SELECT * FROM profile_comments WHERE animal_id = ? ORDER BY entry_date DESC, id DESC", (animal_id,)).fetchall()

    tab = request.args.get("tab", "express")
    if tab not in TABS:
        tab = "express"
    care = request.args.get("care", "medical")

    general = json.loads(animal["general_json"] or "{}")
    profile = json.loads(animal["profile_json"] or "{}")

    return render_template(
        "detail.html", animal=animal, exams=exams, surgeries=surgeries,
        behavior_tests=behavior_tests, fosters=fosters, activities=activities,
        comments=comments, tab=tab, care=care, general=general, profile=profile,
        active_nav="care",
    )


def _redirect_to_tab(animal_id, tab, care=None):
    if care:
        return redirect(url_for("animal_detail", animal_id=animal_id, tab=tab, care=care))
    return redirect(url_for("animal_detail", animal_id=animal_id, tab=tab))


@app.route("/animals/<int:animal_id>/express/save", methods=["POST"])
def save_express(animal_id):
    db = get_db()
    f = request.form
    db.execute(
        """UPDATE animals SET
            reference_id=?, name=?, species=?, breed_primary=?, breed_secondary=?, purebred=?,
            age_group=?, dob=?, sex=?, altered=?, size=?, weight=?, color_primary=?,
            color_secondary=?, color_pattern=?, bite_history=?
           WHERE id=?""",
        (f.get("reference_id", ""), f.get("name", ""), f.get("species", ""),
         f.get("breed_primary", ""), f.get("breed_secondary", ""), 1 if f.get("purebred") else 0,
         f.get("age_group", ""), f.get("dob", ""), f.get("sex", ""), f.get("altered", ""),
         f.get("size", ""), f.get("weight", ""), f.get("color_primary", ""),
         f.get("color_secondary", ""), f.get("color_pattern", ""), f.get("bite_history", ""),
         animal_id),
    )
    general = {
        "adoption_price": f.get("adoption_price", ""),
        "housetrained": f.get("housetrained", ""),
        "housetraining_comments": f.get("housetraining_comments", ""),
        "special_needs": f.get("special_needs", ""),
        "historical_environment": f.get("historical_environment", ""),
        "recommended_environment": f.get("recommended_environment", ""),
        "service_animal": f.get("service_animal", ""),
        "veterinarian": f.get("veterinarian", ""),
        "allergies": f.get("allergies", ""),
        "medications": f.get("medications", ""),
    }
    db.execute("UPDATE animals SET general_json=? WHERE id=?", (json.dumps(general), animal_id))
    db.commit()
    return _redirect_to_tab(animal_id, "express")


@app.route("/animals/<int:animal_id>/profile/save", methods=["POST"])
def save_profile(animal_id):
    db = get_db()
    f = request.form
    profile = {
        "lived_with_dogs": f.get("lived_with_dogs", ""),
        "interacted_with_dogs": f.get("interacted_with_dogs", ""),
        "tested_with_dogs": f.get("tested_with_dogs", ""),
        "lived_with_cats": f.get("lived_with_cats", ""),
        "interacted_with_cats": f.get("interacted_with_cats", ""),
        "tested_with_cats": f.get("tested_with_cats", ""),
        "activity_level": f.get("activity_level", ""),
        "vocalization_level": f.get("vocalization_level", ""),
        "off_leash": f.get("off_leash", ""),
        "training_history": f.get("training_history", ""),
        "known_commands": f.get("known_commands", ""),
    }
    db.execute("UPDATE animals SET profile_json=? WHERE id=?", (json.dumps(profile), animal_id))
    db.commit()
    return _redirect_to_tab(animal_id, "profile")


@app.route("/animals/<int:animal_id>/profile/comment", methods=["POST"])
def add_profile_comment(animal_id):
    db = get_db()
    db.execute(
        "INSERT INTO profile_comments (animal_id, author, entry_date, comment, created_at) VALUES (?,?,?,?,?)",
        (animal_id, request.form.get("author", ""), request.form.get("entry_date", ""),
         request.form.get("comment", ""), now()),
    )
    db.commit()
    return _redirect_to_tab(animal_id, "profile")


PHYSICAL_SYMPTOMS = [
    "Limping / favoring a leg", "Wound, cut, or scrape", "Swelling",
    "Discharge (eyes/nose/ears)", "Vomiting or diarrhea",
    "Excessive scratching or hair loss", "Difficulty breathing", "Refused food/water",
]
BEHAVIOR_FLAGS = [
    "Growled or snapped", "Seemed fearful or hid", "Excessive barking/vocalizing",
    "Aggressive toward other animals", "Aggressive toward people", "Very low energy / unresponsive",
]


@app.route("/animals/<int:animal_id>/checkin")
def checkin_form(animal_id):
    db = get_db()
    animal = db.execute("SELECT * FROM animals WHERE id = ?", (animal_id,)).fetchone()
    if animal is None:
        return "Animal not found", 404
    return render_template(
        "checkin.html", animal=animal, active_nav="care",
        physical_symptoms=PHYSICAL_SYMPTOMS, behavior_flags=BEHAVIOR_FLAGS,
    )


@app.route("/animals/<int:animal_id>/checkin/submit", methods=["POST"])
def checkin_submit(animal_id):
    db = get_db()
    f = request.form
    today = datetime.utcnow().strftime("%Y-%m-%d")

    volunteer_name = f.get("volunteer_name", "").strip()
    activity_type = f.get("activity_type", "Walk")
    overall = f.get("overall", "Great")
    energy = f.get("energy", "Normal")
    other_notes = f.get("other_notes", "").strip()

    concern_flagged = overall in ("Some concerns", "Urgent")
    symptoms = request.form.getlist("symptoms") if concern_flagged else []
    describe = f.get("describe", "").strip() if concern_flagged else ""
    vet_urgency = f.get("vet_urgency", "") if concern_flagged else ""

    # 1. Activity record — always
    activity_notes = f"Energy: {energy}."
    if other_notes:
        activity_notes += f" {other_notes}"
    db.execute(
        "INSERT INTO activities (animal_id, activity_date, activity_type, notes, created_at) VALUES (?,?,?,?,?)",
        (animal_id, today, activity_type, activity_notes, now()),
    )

    # 2. Profile comment — always, the human-readable summary
    lines = [f"Overall: {overall}. Activity: {activity_type}. Energy: {energy}."]
    if other_notes:
        lines.append(other_notes)
    if concern_flagged:
        if symptoms:
            lines.append("Noticed: " + ", ".join(symptoms) + ".")
        if describe:
            lines.append(describe)
        if vet_urgency:
            lines.append(f"Vet attention: {vet_urgency}.")
    comment = "\n".join(lines)
    db.execute(
        "INSERT INTO profile_comments (animal_id, author, entry_date, comment, created_at) VALUES (?,?,?,?,?)",
        (animal_id, volunteer_name, today, comment, now()),
    )

    # 3. Exam record — only if a concern was actually flagged
    if concern_flagged and (symptoms or describe):
        exam_type = "Emergency" if vet_urgency == "Yes, urgent" else "Follow-up"
        findings = "[Volunteer-reported] "
        if symptoms:
            findings += ", ".join(symptoms) + ". "
        findings += describe
        db.execute(
            "INSERT INTO exams (animal_id, exam_date, exam_type, findings, vet_tech, created_at) VALUES (?,?,?,?,?,?)",
            (animal_id, today, exam_type, findings.strip(), f"{volunteer_name} (volunteer)", now()),
        )

    db.commit()
    return redirect(url_for("animal_detail", animal_id=animal_id, tab="profile"))


@app.route("/animals/<int:animal_id>/exam/add", methods=["POST"])
def add_exam(animal_id):
    db = get_db()
    db.execute(
        "INSERT INTO exams (animal_id, exam_date, exam_type, findings, vet_tech, created_at) VALUES (?,?,?,?,?,?)",
        (animal_id, request.form["exam_date"], request.form.get("exam_type", ""),
         request.form.get("findings", ""), request.form.get("vet_tech", ""), now()),
    )
    db.commit()
    return _redirect_to_tab(animal_id, "details", "medical")


@app.route("/animals/<int:animal_id>/surgery/add", methods=["POST"])
def add_surgery(animal_id):
    db = get_db()
    db.execute(
        "INSERT INTO surgeries (animal_id, surgery_date, surgery_type, notes, created_at) VALUES (?,?,?,?,?)",
        (animal_id, request.form["surgery_date"], request.form.get("surgery_type", ""),
         request.form.get("notes", ""), now()),
    )
    db.commit()
    return _redirect_to_tab(animal_id, "details", "medical")


@app.route("/animals/<int:animal_id>/behavior-test/add", methods=["POST"])
def add_behavior_test(animal_id):
    db = get_db()
    db.execute(
        "INSERT INTO behavior_tests (animal_id, test_date, result, notes, created_at) VALUES (?,?,?,?,?)",
        (animal_id, request.form["test_date"], request.form.get("result", ""),
         request.form.get("notes", ""), now()),
    )
    db.commit()
    return _redirect_to_tab(animal_id, "details", "behavior")


@app.route("/animals/<int:animal_id>/foster/add", methods=["POST"])
def add_foster(animal_id):
    db = get_db()
    db.execute(
        "INSERT INTO foster_records (animal_id, foster_name, start_date, end_date, status, notes, created_at) VALUES (?,?,?,?,?,?,?)",
        (animal_id, request.form["foster_name"], request.form["start_date"],
         request.form.get("end_date") or None, request.form.get("status", "Active"),
         request.form.get("notes", ""), now()),
    )
    db.commit()
    return _redirect_to_tab(animal_id, "details", "foster")


@app.route("/animals/<int:animal_id>/activity/add", methods=["POST"])
def add_activity(animal_id):
    db = get_db()
    db.execute(
        "INSERT INTO activities (animal_id, activity_date, activity_type, notes, created_at) VALUES (?,?,?,?,?)",
        (animal_id, request.form["activity_date"], request.form.get("activity_type", ""),
         request.form.get("notes", ""), now()),
    )
    db.commit()
    return _redirect_to_tab(animal_id, "details", "activity")


@app.route("/api/animals/<int:animal_id>")
def api_animal(animal_id):
    db = get_db()
    animal = db.execute("SELECT * FROM animals WHERE id = ?", (animal_id,)).fetchone()
    if animal is None:
        return jsonify({"error": "not found"}), 404
    data = dict(animal)
    data["general"] = json.loads(data.pop("general_json") or "{}")
    data["profile"] = json.loads(data.pop("profile_json") or "{}")
    for key, table, col in [
        ("exams", "exams", "exam_date"),
        ("surgeries", "surgeries", "surgery_date"),
        ("behavior_tests", "behavior_tests", "test_date"),
        ("foster_records", "foster_records", "start_date"),
        ("activities", "activities", "activity_date"),
        ("profile_comments", "profile_comments", "entry_date"),
    ]:
        rows = db.execute(f"SELECT * FROM {table} WHERE animal_id = ? ORDER BY {col} DESC", (animal_id,)).fetchall()
        data[key] = [dict(r) for r in rows]
    return jsonify(data)


@app.route("/api/reset", methods=["POST"])
def api_reset():
    """Wipes all data and re-seeds. Useful between automation test runs."""
    db = get_db()
    for table in ["exams", "surgeries", "behavior_tests", "foster_records", "activities",
                  "profile_comments", "animals"]:
        db.execute(f"DELETE FROM {table}")
    db.commit()
    seed_if_empty(db)
    return jsonify({"ok": True})


if __name__ == "__main__":
    init_db()
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
