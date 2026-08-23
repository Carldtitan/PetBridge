"""Build the PetConnect hackathon pitch deck with python-pptx."""
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.oxml.ns import qn
import copy

# ---------- palette ----------
NAVY = RGBColor(0x12, 0x28, 0x3A)      # dominant dark
TEAL = RGBColor(0x1C, 0x72, 0x93)      # secondary
AMBER = RGBColor(0xF4, 0xA3, 0x00)     # accent
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
OFFWHITE = RGBColor(0xF7, 0xF8, 0xF9)
TEXT_DARK = RGBColor(0x1B, 0x25, 0x30)
TEXT_MUTED = RGBColor(0x5B, 0x67, 0x72)
CARD_BG = RGBColor(0xFF, 0xFF, 0xFF)
CARD_BORDER = RGBColor(0xE3, 0xE7, 0xEA)
NAVY_TINT = RGBColor(0xE9, 0xEF, 0xF2)
PAIN = RGBColor(0xB0, 0x40, 0x2E)      # muted terracotta — "today" / pain markers
PAIN_TINT = RGBColor(0xFB, 0xEF, 0xEC)
GOOD_TINT = RGBColor(0xEA, 0xF4, 0xF0)

FONT_HEAD = "Cambria"
FONT_BODY = "Calibri"

SLIDE_W = Inches(13.333)
SLIDE_H = Inches(7.5)

prs = Presentation()
prs.slide_width = SLIDE_W
prs.slide_height = SLIDE_H
BLANK = prs.slide_layouts[6]


def add_slide(bg=WHITE):
    s = prs.slides.add_slide(BLANK)
    rect = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, SLIDE_W, SLIDE_H)
    rect.fill.solid()
    rect.fill.fore_color.rgb = bg
    rect.line.fill.background()
    rect.shadow.inherit = False
    # send to back
    sp = rect._element
    sp.getparent().remove(sp)
    s.shapes._spTree.insert(2, sp)
    return s


def no_shadow(shape):
    shape.shadow.inherit = False


def textbox(slide, x, y, w, h, text, size=14, color=TEXT_DARK, bold=False,
            font=FONT_BODY, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP,
            italic=False, line_spacing=1.0, space_after=0):
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    lines = text.split("\n")
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        p.space_after = Pt(space_after)
        r = p.add_run()
        r.text = line
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.italic = italic
        r.font.name = font
        r.font.color.rgb = color
    return tb


def multi_run_para(tf, runs, align=PP_ALIGN.LEFT, space_after=0, line_spacing=1.0, first=False):
    p = tf.paragraphs[0] if first else tf.add_paragraph()
    p.alignment = align
    p.space_after = Pt(space_after)
    p.line_spacing = line_spacing
    for text, size, color, bold, font in runs:
        r = p.add_run()
        r.text = text
        r.font.size = Pt(size)
        r.font.color.rgb = color
        r.font.bold = bold
        r.font.name = font
    return p


def rounded_rect(slide, x, y, w, h, fill=CARD_BG, line=CARD_BORDER, radius=0.08):
    shp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, w, h)
    try:
        shp.adjustments[0] = radius
    except Exception:
        pass
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line
        shp.line.width = Pt(0.75)
    no_shadow(shp)
    return shp


def circle_badge(slide, cx, cy, d, text, bg=NAVY, fg=WHITE, size=16):
    shp = slide.shapes.add_shape(MSO_SHAPE.OVAL, cx, cy, d, d)
    shp.fill.solid()
    shp.fill.fore_color.rgb = bg
    shp.line.fill.background()
    no_shadow(shp)
    tf = shp.text_frame
    tf.word_wrap = False
    tf.margin_left = 0; tf.margin_right = 0; tf.margin_top = 0; tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    r.font.size = Pt(size)
    r.font.bold = True
    r.font.color.rgb = fg
    r.font.name = FONT_BODY
    return shp


def arrow(slide, x, y, w, h, color=TEAL):
    shp = slide.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, x, y, w, h)
    shp.fill.solid()
    shp.fill.fore_color.rgb = color
    shp.line.fill.background()
    no_shadow(shp)
    return shp


def small_dot_row(slide, x, y, color=AMBER, n=3, gap=Inches(0.16), size=Inches(0.09)):
    for i in range(n):
        d = slide.shapes.add_shape(MSO_SHAPE.OVAL, x + i * gap, y, size, size)
        d.fill.solid()
        d.fill.fore_color.rgb = color
        d.line.fill.background()
        no_shadow(d)


def footer(slide, label, dark=False):
    color = RGBColor(0xCF, 0xD8, 0xDF) if dark else TEXT_MUTED
    textbox(slide, Inches(0.6), Inches(7.12), Inches(6), Inches(0.3),
            "PetConnect — AI Valley × Pet Zen Hackathon", size=9, color=color, font=FONT_BODY)
    textbox(slide, Inches(11.5), Inches(7.12), Inches(1.5), Inches(0.3),
            label, size=9, color=color, align=PP_ALIGN.RIGHT, font=FONT_BODY)


# ============================================================ SLIDE 1 — TITLE
s = add_slide(bg=NAVY)
# decorative corner circles
big = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(10.8), Inches(-1.6), Inches(4.2), Inches(4.2))
big.fill.solid(); big.fill.fore_color.rgb = RGBColor(0x1A, 0x3A, 0x50); big.line.fill.background(); no_shadow(big)
small = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(11.9), Inches(5.6), Inches(1.6), Inches(1.6))
small.fill.solid(); small.fill.fore_color.rgb = RGBColor(0x1A, 0x3A, 0x50); small.line.fill.background(); no_shadow(small)

textbox(s, Inches(0.9), Inches(0.75), Inches(6), Inches(0.4),
        "AI VALLEY × PET ZEN HACKATHON", size=12, color=AMBER, bold=True, font=FONT_BODY)

tb = s.shapes.add_textbox(Inches(0.85), Inches(2.5), Inches(9.5), Inches(1.6))
tf = tb.text_frame; tf.word_wrap = True
tf.margin_left = 0; tf.margin_top = 0
p = tf.paragraphs[0]
p.alignment = PP_ALIGN.LEFT
r1 = p.add_run(); r1.text = "Pet"; r1.font.size = Pt(64); r1.font.bold = True; r1.font.name = FONT_HEAD; r1.font.color.rgb = WHITE
r2 = p.add_run(); r2.text = "Connect"; r2.font.size = Pt(64); r2.font.bold = True; r2.font.name = FONT_HEAD; r2.font.color.rgb = AMBER

textbox(s, Inches(0.9), Inches(3.75), Inches(8.6), Inches(0.9),
        "The bridge that finally gets volunteers' medical notes into\nPetPoint — built and tested with PetPoint's permission.",
        size=17, color=RGBColor(0xD9, 0xE2, 0xE8), font=FONT_BODY, line_spacing=1.15)

small_dot_row(s, Inches(0.92), Inches(4.85))

textbox(s, Inches(0.9), Inches(6.35), Inches(5), Inches(0.4),
        "Bryan Chen  ·  Carl", size=14, color=WHITE, bold=True, font=FONT_BODY)
textbox(s, Inches(0.9), Inches(6.72), Inches(6), Inches(0.35),
        "Team submission — hackathon prototype", size=11, color=RGBColor(0x9F, 0xB1, 0xBE), font=FONT_BODY)


# ============================================================ SLIDE 2 — PROBLEM
s = add_slide(bg=WHITE)
textbox(s, Inches(0.7), Inches(0.55), Inches(1.6), Inches(0.35), "THE PROBLEM", size=12, bold=True, color=TEAL, font=FONT_BODY)
textbox(s, Inches(0.7), Inches(0.9), Inches(11), Inches(1.15),
        "Shelters run on PetPoint. Volunteers can't reach it.",
        size=30, bold=True, color=NAVY, font=FONT_HEAD, line_spacing=1.05)
textbox(s, Inches(0.7), Inches(2.15), Inches(7.6), Inches(0.6),
        "PetPoint is the system of record for intake, medical, foster, and adoption data — but volunteers\nhave no way to feed what they see in the field back into it.",
        size=13, color=TEXT_MUTED, font=FONT_BODY, line_spacing=1.2)

problems = [
    ("Inaccessible data", "Intake, medical, foster, and adoption records live behind a system volunteers never see."),
    ("No path back in", "A volunteer who notices a limp or a wound on a walk has nowhere to put that — it just doesn't reach medical staff."),
    ("Manual, slow updates", "Staff re-key what volunteers tell them by hand, if it reaches them at all."),
    ("Hard to scale", "As SPCA grows its foster and volunteer program, this gap only gets bigger."),
]
card_w = Inches(5.75)
card_h = Inches(1.28)
gap = Inches(0.28)
start_x = Inches(0.7)
start_y = Inches(2.95)
for i, (title, body) in enumerate(problems):
    col = i % 2
    row = i // 2
    x = start_x + col * (card_w + gap)
    y = start_y + row * (card_h + gap)
    rounded_rect(s, x, y, card_w, card_h, fill=OFFWHITE, line=CARD_BORDER, radius=0.12)
    circle_badge(s, x + Inches(0.22), y + Inches(0.24), Inches(0.55), str(i + 1), bg=NAVY, fg=WHITE, size=16)
    textbox(s, x + Inches(0.95), y + Inches(0.16), card_w - Inches(1.15), Inches(0.35), title, size=15, bold=True, color=NAVY, font=FONT_BODY)
    textbox(s, x + Inches(0.95), y + Inches(0.52), card_w - Inches(1.15), Inches(0.7), body, size=11, color=TEXT_MUTED, font=FONT_BODY, line_spacing=1.1)
footer(s, "02")


# ============================================================ SLIDE 3 — JOURNEY (TODAY vs WITH PETCONNECT)
s = add_slide(bg=WHITE)
textbox(s, Inches(0.7), Inches(0.5), Inches(3), Inches(0.35), "THE VOLUNTEER-TO-MEDICAL JOURNEY", size=12, bold=True, color=TEAL, font=FONT_BODY)
textbox(s, Inches(0.7), Inches(0.86), Inches(11.5), Inches(0.6),
        "A dog's limp shouldn't take days to reach the medical team", size=25, bold=True, color=NAVY, font=FONT_HEAD)

lane_x0 = Inches(0.7)
lane_w_total = Inches(11.9)
n_steps = 5
step_gap = Inches(0.18)
step_w = Emu(int((lane_w_total - step_gap * (n_steps - 1)) / n_steps))
step_h = Inches(1.55)

today_steps = [
    ("Walk ends", None),
    ("Opens Salesforce", "Long, open-ended questions"),
    ("Submits report", "No link to past logs"),
    ("Sits in Salesforce", "PetPoint can't see it"),
    ("Staff re-key by hand", "Manual reconciliation"),
]
pc_steps = [
    ("Walk ends", None),
    ("Quick check-in", "Under 2 min, standardized"),
    ("Connector reads it", "Matched to animal history"),
    ("Writes into PetPoint", "No re-keying, no delay"),
    ("Medical team sees it", "Right where they already look"),
]


def journey_lane(slide, label, label_color, steps, y, badge_bg, tint):
    textbox(slide, lane_x0, y, Inches(3), Inches(0.3), label, size=12, bold=True, color=label_color, font=FONT_BODY)
    row_y = y + Inches(0.38)
    for i, (title, tag) in enumerate(steps):
        x = lane_x0 + i * (step_w + step_gap)
        rounded_rect(slide, x, row_y, step_w, step_h, fill=tint, line=CARD_BORDER, radius=0.12)
        circle_badge(slide, x + Inches(0.14), row_y + Inches(0.14), Inches(0.36), str(i + 1), bg=badge_bg, fg=WHITE, size=12)
        textbox(slide, x + Inches(0.14), row_y + Inches(0.6), step_w - Inches(0.28), Inches(0.5),
                title, size=11.5, bold=True, color=NAVY, font=FONT_BODY, line_spacing=1.05)
        if tag:
            textbox(slide, x + Inches(0.14), row_y + Inches(1.12), step_w - Inches(0.28), Inches(0.4),
                    tag, size=9, italic=True, color=label_color, font=FONT_BODY, line_spacing=1.05)
        if i < n_steps - 1:
            ax = x + step_w + Inches(0.005)
            arrow(slide, ax, row_y + step_h / 2 - Inches(0.09), step_gap - Inches(0.01), Inches(0.18), color=CARD_BORDER)


journey_lane(s, "TODAY — VIA SALESFORCE", PAIN, today_steps, Inches(1.75), PAIN, PAIN_TINT)
journey_lane(s, "WITH PETCONNECT", TEAL, pc_steps, Inches(4.15), TEAL, GOOD_TINT)

textbox(s, Inches(0.7), Inches(6.55), Inches(11.9), Inches(0.5),
        "Same field observation. Today it's slow, open-ended, and disconnected from history — and still has to be\nmanually reconciled into PetPoint by the medical team. PetConnect collapses that into one direct write.",
        size=11.5, color=TEXT_MUTED, font=FONT_BODY, line_spacing=1.2)
footer(s, "03")


# ============================================================ SLIDE 4 — SOLUTION FLOW
s = add_slide(bg=NAVY_TINT)
textbox(s, Inches(0.7), Inches(0.55), Inches(1.9), Inches(0.35), "OUR SOLUTION", size=12, bold=True, color=TEAL, font=FONT_BODY)
textbox(s, Inches(0.7), Inches(0.92), Inches(11.5), Inches(0.9),
        "A volunteer check-in, a stand-in for PetPoint, and a connector\nthat drives it like a person would.",
        size=28, bold=True, color=NAVY, font=FONT_HEAD, line_spacing=1.1)

box_w = Inches(3.35)
box_h = Inches(2.35)
box_y = Inches(3.15)
xs = [Inches(0.75), Inches(4.95), Inches(9.15)]
labels = [
    ("1", "Volunteer Check-In", "A 60-second questionnaire volunteers fill out after a walk or care session — plain language, mostly taps."),
    ("2", "Computer-Use Connector", "Reads the check-in and drives PetPoint's own screens directly — clicking, typing, navigating — because PetPoint has no write API."),
    ("3", "PetPoint", "The medical team sees the update where they already look, without any new system to learn."),
]
for i, (num, title, body) in enumerate(labels):
    x = xs[i]
    rounded_rect(s, x, box_y, box_w, box_h, fill=WHITE, line=CARD_BORDER, radius=0.08)
    circle_badge(s, x + Inches(0.24), box_y + Inches(0.24), Inches(0.5), num, bg=AMBER if i == 1 else TEAL, fg=WHITE, size=15)
    textbox(s, x + Inches(0.24), box_y + Inches(0.9), box_w - Inches(0.48), Inches(0.5), title, size=15, bold=True, color=NAVY, font=FONT_BODY)
    textbox(s, x + Inches(0.24), box_y + Inches(1.35), box_w - Inches(0.48), Inches(0.95), body, size=10.5, color=TEXT_MUTED, font=FONT_BODY, line_spacing=1.12)
    if i < 2:
        ax = x + box_w + Inches(0.02)
        arrow(s, ax, box_y + box_h/2 - Inches(0.16), Inches(0.5), Inches(0.32), color=AMBER)

textbox(s, Inches(0.75), Inches(5.9), Inches(11.5), Inches(0.5),
        "Built and tested in a permissioned PetPoint sandbox, so the full pipeline can be demoed safely\nbefore going live against SPCA's production system.",
        size=12, italic=True, color=TEXT_MUTED, font=FONT_BODY, line_spacing=1.15)
footer(s, "04")


# ============================================================ SLIDE 5 — HOW IT WORKS / ARCHITECTURE
s = add_slide(bg=WHITE)
textbox(s, Inches(0.7), Inches(0.55), Inches(2.4), Inches(0.35), "UNDER THE HOOD", size=12, bold=True, color=TEAL, font=FONT_BODY)
textbox(s, Inches(0.7), Inches(0.92), Inches(10.5), Inches(0.7),
        "Three pieces, built and working today", size=30, bold=True, color=NAVY, font=FONT_HEAD)

pieces = [
    ("PetPoint Sandbox", "A Flask + SQLite app, built with PetPoint's permission, that mirrors its real information architecture — animal search, Express/Profile/Medical/Behavior/Foster/Activity tabs — real, clickable, and stateful."),
    ("Check-In Questionnaire", "5 quick questions every visit; 3 more only appear if something's actually flagged — additive only, so it never overwrites staff-authored records."),
    ("Computer-Use Connector", "Drives the UI directly, the same way a person would — the only option when the target system has no API, which describes most shelter software."),
]
cx = Inches(0.7)
cy = Inches(2.05)
cw = Inches(11.9)
ch = Inches(1.35)
gap = Inches(0.22)
for i, (title, body) in enumerate(pieces):
    y = cy + i * (ch + gap)
    rounded_rect(s, cx, y, cw, ch, fill=OFFWHITE, line=CARD_BORDER, radius=0.1)
    circle_badge(s, cx + Inches(0.28), y + ch/2 - Inches(0.32), Inches(0.64), str(i + 1), bg=NAVY, fg=WHITE, size=18)
    textbox(s, cx + Inches(1.25), y + Inches(0.2), Inches(3.1), Inches(0.9), title, size=16, bold=True, color=NAVY, font=FONT_BODY, anchor=MSO_ANCHOR.MIDDLE)
    textbox(s, cx + Inches(4.55), y + Inches(0.18), cw - Inches(4.85), ch - Inches(0.36), body, size=12, color=TEXT_MUTED, font=FONT_BODY, line_spacing=1.18, anchor=MSO_ANCHOR.MIDDLE)
footer(s, "05")


# ============================================================ SLIDE 6 — DEMO MOCKUP
s = add_slide(bg=NAVY)
textbox(s, Inches(0.7), Inches(0.55), Inches(2), Inches(0.35), "LIVE DEMO", size=12, bold=True, color=AMBER, font=FONT_BODY)
textbox(s, Inches(0.7), Inches(0.92), Inches(8), Inches(0.7), "See it live", size=32, bold=True, color=WHITE, font=FONT_HEAD)

# Fake browser window mockup of the actual app's real color scheme
win_x, win_y, win_w, win_h = Inches(0.9), Inches(1.85), Inches(7.7), Inches(5.0)
rounded_rect(s, win_x, win_y, win_w, win_h, fill=WHITE, line=None, radius=0.02)
chrome = rounded_rect(s, win_x, win_y, win_w, Inches(0.42), fill=RGBColor(0xE9, 0xEC, 0xEF), line=None, radius=0.02)
for i, c in enumerate([RGBColor(0xE0, 0x5D, 0x5D), RGBColor(0xE8, 0xB4, 0x39), RGBColor(0x5C, 0xB8, 0x5C)]):
    d = s.shapes.add_shape(MSO_SHAPE.OVAL, win_x + Inches(0.18 + i * 0.22), win_y + Inches(0.14), Inches(0.14), Inches(0.14))
    d.fill.solid(); d.fill.fore_color.rgb = c; d.line.fill.background(); no_shadow(d)
navbar = rounded_rect(s, win_x, win_y + Inches(0.42), win_w, Inches(0.5), fill=TEAL, line=None, radius=0.0)
textbox(s, win_x + Inches(0.25), win_y + Inches(0.52), Inches(4), Inches(0.32), "Care  |  Intake  |  Outcome  |  Edit", size=10, color=WHITE, font=FONT_BODY)
green_hdr = rounded_rect(s, win_x + Inches(0.35), win_y + Inches(1.15), win_w - Inches(0.7), Inches(0.5), fill=RGBColor(0x4A, 0x8A, 0x3A), line=None, radius=0.06)
textbox(s, win_x + Inches(0.55), win_y + Inches(1.25), Inches(4), Inches(0.32), "Edit — Animal", size=13, bold=True, color=WHITE, font=FONT_BODY)
row_y = win_y + Inches(1.9)
for i in range(4):
    ry = row_y + Emu(int(Inches(0.55)) * i)
    fill = OFFWHITE if i % 2 == 0 else WHITE
    r = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, win_x + Inches(0.35), ry, win_w - Inches(0.7), Inches(0.5))
    r.fill.solid(); r.fill.fore_color.rgb = fill; r.line.color.rgb = CARD_BORDER; r.line.width = Pt(0.5); no_shadow(r)
    textbox(s, win_x + Inches(0.5), ry + Inches(0.12), Inches(2.2), Inches(0.3), f"A00567027{i}2", size=9, color=TEXT_DARK, font=FONT_BODY)
    textbox(s, win_x + Inches(3.0), ry + Inches(0.12), Inches(2.0), Inches(0.3), ["Lieutenant Purrito", "Biscuit", "Nimbus", "Rex"][i], size=9, color=TEXT_DARK, font=FONT_BODY)
    textbox(s, win_x + Inches(5.3), ry + Inches(0.12), Inches(1.5), Inches(0.3), ["Cat", "Dog", "Cat", "Dog"][i], size=9, color=TEXT_MUTED, font=FONT_BODY)

callouts = [
    "Real, clickable UI — not a mockup",
    "Every entry persists to a live database",
    "Mirrors PetPoint's actual screens & fields",
    "Public URL — try it yourself right now",
]
cy0 = Inches(2.1)
for i, c in enumerate(callouts):
    y = cy0 + i * Inches(0.95)
    circle_badge(s, Inches(9.1), y, Inches(0.4), "✓", bg=AMBER, fg=NAVY, size=16)
    textbox(s, Inches(9.7), y + Inches(0.02), Inches(3.0), Inches(0.8), c, size=13, color=WHITE, font=FONT_BODY, line_spacing=1.15)
footer(s, "06", dark=True)


# ============================================================ SLIDE 7 — RUBRIC ALIGNMENT
s = add_slide(bg=WHITE)
textbox(s, Inches(0.7), Inches(0.55), Inches(3), Inches(0.35), "JUDGING RUBRIC", size=12, bold=True, color=TEAL, font=FONT_BODY)
textbox(s, Inches(0.7), Inches(0.92), Inches(10.5), Inches(0.7), "Built with the rubric in mind", size=30, bold=True, color=NAVY, font=FONT_HEAD)

rubric = [
    ("Approach & Idea", "Targets a real, specific bottleneck at a real SPCA workflow — volunteer field notes that currently have nowhere to go."),
    ("Technical Execution", "A working end-to-end pipeline today: live public app, functioning check-in form, data landing exactly where designed."),
    ("Presentation", "This deck plus a live, clickable demo — judges can drive it themselves, not just watch a video."),
    ("Design", "UI modeled closely on PetPoint's real information architecture; the volunteer form is mobile-first and under 2 minutes."),
    ("X-Factor", "The computer-use connector isn't PetPoint-specific — it works against any UI-only system with no API, which is most shelter software."),
]
rx = Inches(0.7)
ry0 = Inches(2.0)
rw = Inches(11.9)
rh = Inches(0.92)
gap = Inches(0.1)
for i, (title, body) in enumerate(rubric):
    y = ry0 + i * (rh + gap)
    rounded_rect(s, rx, y, rw, rh, fill=OFFWHITE if i % 2 == 0 else WHITE, line=CARD_BORDER, radius=0.1)
    circle_badge(s, rx + Inches(0.2), y + rh/2 - Inches(0.26), Inches(0.52), f"0{i+1}", bg=AMBER if title == "X-Factor" else NAVY, fg=NAVY if title == "X-Factor" else WHITE, size=13)
    textbox(s, rx + Inches(1.0), y + Inches(0.12), Inches(2.5), rh - Inches(0.24), title, size=14, bold=True, color=NAVY, font=FONT_BODY, anchor=MSO_ANCHOR.MIDDLE)
    textbox(s, rx + Inches(3.65), y + Inches(0.1), rw - Inches(3.9), rh - Inches(0.2), body, size=11.5, color=TEXT_MUTED, font=FONT_BODY, line_spacing=1.15, anchor=MSO_ANCHOR.MIDDLE)
footer(s, "07")


# ============================================================ SLIDE 8 — THE NUMBERS (quantitative, pending SPCA confirmation)
s = add_slide(bg=WHITE)
textbox(s, Inches(0.7), Inches(0.55), Inches(3), Inches(0.35), "THE NUMBERS", size=12, bold=True, color=TEAL, font=FONT_BODY)
textbox(s, Inches(0.7), Inches(0.92), Inches(10.5), Inches(0.7), "What this is worth, in SPCA's own terms", size=29, bold=True, color=NAVY, font=FONT_HEAD)
textbox(s, Inches(0.7), Inches(1.62), Inches(10.8), Inches(0.5),
        "Placeholders below — we're confirming each figure directly with SPCA's shelter medicine team before the final pitch.",
        size=12, italic=True, color=TEXT_MUTED, font=FONT_BODY)

metrics = [
    ("Time per report", "[ __ ] min", "under 2 min", "to fill out and reconcile one volunteer report today, vs. a standardized PetConnect check-in"),
    ("Reports per week", "[ __ ]", "same volume,\nzero re-keying", "volunteer walk/care reports SPCA's medical team currently processes by hand"),
    ("Turnaround time", "[ __ ] hrs/days", "near real-time", "from a volunteer noticing something to it appearing in PetPoint"),
    ("Missed follow-ups", "[ __ ]%", "caught earlier", "of flagged concerns that currently require a follow-up call because the report wasn't standardized"),
]
mw = Inches(2.85)
mh = Inches(3.55)
mgap = Inches(0.2)
mx0 = Inches(0.7)
my = Inches(2.35)
for i, (label, today_val, pc_val, note) in enumerate(metrics):
    x = mx0 + i * (mw + mgap)
    rounded_rect(s, x, my, mw, mh, fill=OFFWHITE, line=CARD_BORDER, radius=0.08)
    textbox(s, x + Inches(0.22), my + Inches(0.2), mw - Inches(0.44), Inches(0.4), label.upper(), size=10.5, bold=True, color=TEAL, font=FONT_BODY)
    textbox(s, x + Inches(0.22), my + Inches(0.65), mw - Inches(0.44), Inches(0.55), today_val, size=22, bold=True, color=PAIN, font=FONT_HEAD)
    textbox(s, x + Inches(0.22), my + Inches(1.18), mw - Inches(0.44), Inches(0.3), "today, via Salesforce", size=9, italic=True, color=TEXT_MUTED, font=FONT_BODY)
    arrow(s, x + mw/2 - Inches(0.22), my + Inches(1.55), Inches(0.44), Inches(0.22), color=CARD_BORDER)
    textbox(s, x + Inches(0.22), my + Inches(1.9), mw - Inches(0.44), Inches(0.55), pc_val, size=18, bold=True, color=TEAL, font=FONT_HEAD, line_spacing=1.0)
    textbox(s, x + Inches(0.22), my + Inches(2.55), mw - Inches(0.44), Inches(0.9), note, size=9.5, color=TEXT_MUTED, font=FONT_BODY, line_spacing=1.15)
footer(s, "08")


# ============================================================ SLIDE 9 — IMPACT
s = add_slide(bg=NAVY_TINT)
textbox(s, Inches(0.7), Inches(0.55), Inches(2), Inches(0.35), "WHY IT MATTERS", size=12, bold=True, color=TEAL, font=FONT_BODY)
textbox(s, Inches(0.7), Inches(0.92), Inches(10.5), Inches(0.9),
        "Built for how SPCA actually scales", size=30, bold=True, color=NAVY, font=FONT_HEAD)

stats = [
    ("0", "new logins needed —\nno PetPoint access\nrequired for volunteers"),
    ("Minutes", "not days, for a field\nobservation to reach\nthe medical team"),
    ("Any UI", "the connector approach\ngeneralizes beyond\nPetPoint entirely"),
]
sw = Inches(3.65)
sh = Inches(2.3)
sy = Inches(2.35)
sxs = [Inches(0.85), Inches(4.85), Inches(8.85)]
for i, (num, label) in enumerate(stats):
    x = sxs[i]
    rounded_rect(s, x, sy, sw, sh, fill=WHITE, line=CARD_BORDER, radius=0.1)
    textbox(s, x + Inches(0.3), sy + Inches(0.35), sw - Inches(0.6), Inches(0.9), num, size=40, bold=True, color=AMBER if i == 1 else NAVY, font=FONT_HEAD)
    textbox(s, x + Inches(0.3), sy + Inches(1.25), sw - Inches(0.6), Inches(0.95), label, size=13, color=TEXT_MUTED, font=FONT_BODY, line_spacing=1.2)

textbox(s, Inches(0.85), Inches(5.15), Inches(11.5), Inches(1.2),
        "As SPCA grows its foster and volunteer programs, the bottleneck isn't willingness — it's the gap\nbetween what volunteers see in the field and what the record shows. PetConnect closes that gap\nwithout asking SPCA to change the system it already runs on.",
        size=13, color=TEXT_DARK, font=FONT_BODY, line_spacing=1.3)
footer(s, "09")


# ============================================================ SLIDE 10 — THANK YOU / NEXT STEPS
s = add_slide(bg=NAVY)
big = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(-1.4), Inches(4.3), Inches(4.0), Inches(4.0))
big.fill.solid(); big.fill.fore_color.rgb = RGBColor(0x1A, 0x3A, 0x50); big.line.fill.background(); no_shadow(big)

textbox(s, Inches(0.9), Inches(0.9), Inches(3), Inches(0.4), "THANK YOU", size=12, bold=True, color=AMBER, font=FONT_BODY)
textbox(s, Inches(0.85), Inches(1.3), Inches(9), Inches(1.0), "What's next", size=42, bold=True, color=WHITE, font=FONT_HEAD)

next_steps = [
    "Move from PetPoint sandbox to a live pilot integration",
    "Pilot the volunteer check-in with SPCA's foster program",
    "Extend the questionnaire pattern to intake and outcome workflows",
]
ny = Inches(3.0)
for i, step in enumerate(next_steps):
    y = ny + i * Inches(0.85)
    circle_badge(s, Inches(0.9), y, Inches(0.46), str(i + 1), bg=AMBER, fg=NAVY, size=15)
    textbox(s, Inches(1.6), y + Inches(0.03), Inches(9.5), Inches(0.6), step, size=15, color=WHITE, font=FONT_BODY, anchor=MSO_ANCHOR.MIDDLE)

textbox(s, Inches(0.9), Inches(6.15), Inches(6), Inches(0.4), "Bryan Chen  ·  Carl", size=14, bold=True, color=WHITE, font=FONT_BODY)
textbox(s, Inches(0.9), Inches(6.55), Inches(6), Inches(0.35), "PetConnect — AI Valley × Pet Zen Hackathon", size=11, color=RGBColor(0x9F, 0xB1, 0xBE), font=FONT_BODY)


prs.save("PetConnect_Pitch_Deck.pptx")
print("done")
