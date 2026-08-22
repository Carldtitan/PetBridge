# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

PetConnect serves foster families caring for shelter animals at home and shelter staff reviewing volunteer observations. Foster families use it when staff are unavailable and they need pet-specific care guidance grounded in the shelter record.

## Product Purpose

PetConnect makes legacy shelter records usable at the moment of care. Success means a foster family can get a clear, cautious answer about their animal without waiting for office hours, while staff remain the authority for medical, safety, and record-changing decisions.

## Positioning

PetConnect uses computer control to read the current PetPoint-shaped record through the same legacy interface staff use, then answers with visible source freshness instead of depending on a replacement database or a one-time migration.

## Operating Context

Animal facts are distributed across overview, profile, medical, behavior, activity, foster, and memo screens. The product uses a safe fictional PetPoint-shaped clone for development. Real shelter staff have limited office hours, and foster families may ask from a phone while actively caring for an animal.

## Capabilities and Constraints

- The foster assistant answers questions about a selected animal from the latest record it can retrieve.
- Computer use is the record access layer. A short-lived local cache reduces repeated legacy navigation, and recently used records are checked on a schedule.
- Every answer exposes when the record was checked and whether it came from a fresh read, a current cache entry, or a stale fallback.
- The assistant is read-only. It cannot edit PetPoint, diagnose, prescribe, or replace shelter staff or a veterinarian.
- Emergency symptoms must be escalated immediately. Medication and restriction guidance must preserve stopped/discontinued status and defer changes to shelter or veterinary staff.
- The existing volunteer intake and staff approval workflow remains available and separate.

## Brand Commitments

The product name is PetConnect. The established voice is plain, calm, factual, and protective of human authority. The existing warm paper, deep green, and lime visual identity is retained.

## Evidence on Hand

- Existing volunteer-to-record workflow and UI in `src/` and `public/`.
- Fictional PetPoint-shaped test environment in `petpoint-mock/`.
- Teammate project context in `Update.md`.
- No real shelter outcome claims, testimonials, or production PetPoint access are present and none should be fabricated.

## Product Principles

- Retrieve before answering when the record is missing or no longer fresh.
- Show provenance instead of asking families to trust an invisible integration.
- Let humans lead every consequential medical or safety decision.
- Fail safely: say what is unknown, preserve stale-data warnings, and offer a clear next contact.
- Keep the common foster question fast and usable on a phone.

## Accessibility & Inclusion

The web experience must work with keyboard navigation, screen readers, reduced motion, high text contrast, and narrow mobile viewports.
