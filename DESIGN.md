---
name: PetConnect
description: A calm, humane care desk grounded in current shelter records.
colors:
  ink: "#17221b"
  muted: "#67736b"
  warm-paper: "#f4f1e8"
  care-canvas: "#ebe7db"
  card: "#fffdf8"
  line: "#ded9cd"
  deep-green: "#1d6b4a"
  soft-green: "#e2f1e8"
  signal-lime: "#daf36d"
  focus-olive: "#9bb827"
  caution-orange: "#b95d2c"
  protective-red: "#a52d33"
  soft-amber: "#fff0df"
  soft-danger: "#f8dddd"
typography:
  display:
    fontFamily: "Newsreader, serif"
    fontSize: "clamp(32px, 3vw, 45px)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "25px"
    fontWeight: 700
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.62
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "10px"
    fontWeight: 900
    letterSpacing: "0.08em"
rounded:
  directional: "4px"
  badge: "7px"
  soft: "8px"
  control: "10px"
  inset: "12px"
  message: "14px"
  panel: "18px"
  pill: "999px"
spacing:
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "28px"
  xxl: "34px"
components:
  button-primary:
    backgroundColor: "{colors.deep-green}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "11px 15px"
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "11px 15px"
  button-light:
    backgroundColor: "#e9e5da"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "11px 15px"
  field:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "11px 12px"
  panel:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "20px"
  status-chip:
    backgroundColor: "#edf0ea"
    textColor: "#506057"
    rounded: "{rounded.pill}"
    padding: "6px 9px"
---

# Design System: PetConnect

## Overview

**Creative North Star: "The Humane Care Desk"**

PetConnect should feel like a well-kept care desk in a humane shelter: warm, orderly, and ready for consequential work without becoming clinical. Warm paper and cream surfaces soften dense record tasks; deep ink and shelter green establish authority; the lime family appears sparingly as a sign of focus, readiness, or connection.

The system is calm rather than decorative. Clear work zones, plain language, visible states, and authored line icons help people understand what the system knows and where human judgment begins. Newsreader adds a compassionate editorial voice at moments of orientation, while Inter keeps records, controls, and metadata crisp.

**Key Characteristics:**

- Warm paper foundations with deep green operational anchors.
- Compact, factual interface text paired with selective humane display type.
- Rounded, bordered surfaces with low, ambient depth.
- Lime used as a precise signal rather than a decorative field.
- Authored line icons with restrained weight and rounded joins.
- Responsive work zones that preserve context before collapsing into a clear vertical handoff.

## Colors

The palette is earthy and high-contrast: warm near-whites hold content, green-tinted darks establish authority, and status colors remain specific to meaning.

### Primary

- **Shelter Green** (`deep-green`): Primary actions, selected controls, focus reinforcement, and positive operational state.
- **Desk Ink** (`ink`): Main text, brand marks, dark navigation/status surfaces, and the strongest structural contrast.

### Secondary

- **Signal Lime** (`signal-lime`): Ready/connected indicators, text selection, and rare emphasis against dark green.
- **Focus Olive** (`focus-olive`): The darker lime-family outline that preserves visible keyboard focus on light surfaces.
- **Soft Shelter Green** (`soft-green`): Selected choices, supportive icon fields, and quiet positive backgrounds.

### Tertiary

- **Caution Orange** (`caution-orange`) with **Soft Amber** (`soft-amber`): Attention and follow-up states that require care without implying an emergency.
- **Protective Red** (`protective-red`) with **Soft Danger** (`soft-danger`): Errors, contradictions, destructive actions, and urgent safety escalation.

### Neutral

- **Warm Paper** (`warm-paper`): Default application background.
- **Care Canvas** (`care-canvas`): Slightly deeper warm surround for focused desk-like workspaces.
- **Cream Card** (`card`): Primary panel and reading surface.
- **Warm Line** (`line`): Dividers, field borders, and low-priority structural boundaries.
- **Record Gray-Green** (`muted`): Secondary copy, help text, and metadata.

### Named Rules

**The Quiet Signal Rule.** The lime family is reserved for selection, focus, connected/ready status, and small high-salience details; it does not become a broad fill.

**The Warm Ground Rule.** Use paper, card, and muted green neutrals before pure gray so even operational screens feel humane.

## Typography

**Display Font:** Newsreader (with serif fallback)  
**Body Font:** Inter (with system sans-serif fallbacks)  
**Label Font:** Inter (with system sans-serif fallbacks)

**Character:** Newsreader is warm, measured, and human; Inter is plain, compact, and operational. Their contrast separates compassionate framing from factual action without splitting the product into two visual identities.

### Hierarchy

- **Display** (600, fluid 32–45px, 1.02 line-height): Short care-oriented statements and high-level moments of reassurance; keep the measure tight, around 9–12 characters per line where the layout supports it.
- **Headline** (700, 25px, tight tracking): Brand naming and top-level application identity.
- **Title** (700, 20px, tight tracking): Queue, panel, and section headings in operational areas.
- **Body** (400, 15px, 1.62 line-height): Sustained guidance and conversation; cap readable passages around 67ch.
- **Label** (900, 10px, 0.08em tracking, uppercase): Message authorship, badges, compact status categories, and field metadata.

### Named Rules

**The Human Frame Rule.** Newsreader carries care framing and the opening voice; Inter carries controls, metadata, records, and sustained reading.

## Layout

PetConnect uses centered shells with generous warm margins: the staff shell tops out at 1220px, the focused care workspace at 1320px, and the intake form at 820px. Shared shell padding is 28px on desktop and 16px on narrow screens. Panels use 18px outer rounding and a spacing rhythm centered on 8px, 12px, 16px, 20px, and 28px.

Operational pages favor a single clear content column or a context-plus-workspace arrangement. On wide screens, context may occupy a bounded 285–360px rail while the primary work area absorbs the remainder. At 900px, the rail narrows and internal gutters reduce; at 720px, the focused workspace becomes a vertical sequence, removes outer rounding and shadow, and lets the composer remain reachable. Existing form and queue layouts simplify at 760px, with choice grids becoming one column by 480px. The mobile order must preserve identity and context before the active task, with provenance or state repeated near the work area when the desktop rail is no longer adjacent.

## Elevation & Depth

Depth is ambient and structural, never glossy. A major workspace or panel may lift once from warm paper; content inside that surface relies on border lines, tint changes, and spacing. The system uses no stacked card towers and no ornamental gradients.

### Shadow Vocabulary

- **Panel Ambient** (`0 16px 42px rgba(25,40,31,.09)`): Shared panels, toasts, and contained operational surfaces.
- **Workspace Ambient** (`0 20px 55px rgba(23,34,27,.12)`): The single dominant desktop workspace against the care canvas.
- **Composer Low** (`0 7px 20px rgba(24,37,29,.05)`): A subtle local lift for the active entry field.

### Named Rules

**The Anchored Surface Rule.** Major surfaces may float once against warm paper; nested content returns to borders and tonal layers instead of stacking shadows.

## Shapes

The form language is softly practical. Large panels use 18px corners, message surfaces and prominent square controls use 14px, inset callouts and dark selects use 12px, and everyday controls use 10px. Small badges use 7–8px corners; fully semantic status chips may use a 999px pill. The 4px directional corner on a user message is a purposeful exception that gives the shape a conversational tail.

Borders are thin and warm. Circles are reserved for state dots, success confirmation, and clearly circular pet or status imagery. Authored icons use open SVG paths, approximately 1.55–1.8 stroke width, no fill, and rounded caps/joins when the drawing calls for them.

## Components

### Buttons

- **Shape:** Compact, softly rounded controls (10px radius) with 11px 15px default padding and 13px/800 text.
- **Primary:** Shelter green with white text for the principal positive action; larger submission actions may increase to 13px 18px.
- **Dark:** Desk ink with white text for strong neutral actions.
- **Light:** Warm putty with ink text for lower-priority navigation and utilities.
- **Hover / Focus:** Hover lifts by 1px. Keyboard focus uses a 3px focus-olive outline with a 3px offset. Disabled controls retain their shape at 45% opacity and do not lift.

### Chips

- **Style:** Compact labels use 10px bold uppercase text with expanded tracking. A neutral status pill uses a quiet green-gray fill, while category badges use 7px rounded rectangles and semantic tints.
- **State:** Ready is lime or shelter green; caution is orange/amber; emergency, error, or destructive state is protective red. Never use the state colors as interchangeable decoration.

### Cards / Containers

- **Corner Style:** 18px for primary panels, 14px for repeated records or empty states, and 12px for inset callouts.
- **Background:** Cream card over warm paper; white may appear for fields and deeply nested record items.
- **Shadow Strategy:** One ambient shadow at the major surface level, then borders or tonal contrast inside.
- **Border:** A 1px warm line is the standard boundary.
- **Internal Padding:** 20px for compact panels; 26–30px for forms, rails, and high-focus work zones.

### Inputs / Fields

- **Style:** White fill, warm 1px border, ink text, 10px corners, and 11px 12px padding. Large conversational entry fields use 14px corners and 14px 15px padding.
- **Focus:** Shift the border to shelter green and add a 3px translucent green ring; the global focus-olive outline remains the keyboard guarantee.
- **Error / Disabled:** Error copy uses protective red and a soft warm-red field; disabled fields use a muted warm fill and reduced contrast without removing their label.

### Navigation

The brand lockup pairs a 43px ink square with 14px corners, lime initials, a tightly tracked 25px product name, and a muted 13px context line. Keep primary navigation short and text-led. Utility links are compact, bold, and underlined with a 4px offset; mobile may hide low-priority actions but must keep the route back to the adjacent workflow.

### Line Icon Tiles

Place authored no-fill SVG line icons inside soft green or dark green-tinted 34–42px tiles with 11–14px corners. Use current color for the icon so the tile can shift between shelter green and signal lime without replacing artwork.

### Guidance Messages

Assistant guidance remains on the cream reading surface with a 67ch measure. The first paragraph may use Newsreader at 20px and 1.42 line-height to establish a humane voice; subsequent copy returns to Inter. User-authored content uses a soft green bubble with 14px corners and one 4px directional corner. Safety callouts are inset 12px panels whose tint and text color communicate staff confirmation, veterinary attention, or emergency action.

## Do's and Don'ts

### Do:

- **Do** begin with warm paper, cream cards, desk ink, and shelter green before introducing another hue.
- **Do** keep the lime family rare and functional: focus, readiness, connection, and small emphasis.
- **Do** pair plain status text with color so freshness, warning, and error states remain understandable without color alone.
- **Do** use Newsreader selectively for humane orientation, then return to Inter for action and detail.
- **Do** preserve a clear mobile handoff when a desktop context rail becomes a vertical sequence.
- **Do** keep keyboard focus visible with the established 3px focus-olive outline and 3px offset.

### Don't:

- **Don't** replace the warm neutral ground with cold white or generic gray application chrome.
- **Don't** flood a screen with lime, red, or orange; each is a scarce semantic signal.
- **Don't** stack shadows on nested cards or add glossy gradients, glass effects, or decorative blur.
- **Don't** use Newsreader for dense records, metadata, controls, or long operational passages.
- **Don't** use emoji, icon fonts, or mixed icon families for interface controls when an authored line icon is appropriate.
- **Don't** collapse desktop structure on mobile without preserving the context, status, and next action in reading order.
