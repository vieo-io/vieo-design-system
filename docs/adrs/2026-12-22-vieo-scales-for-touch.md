---

status: accepted
date: 2026-12-22
---

# Vieo scales its controls, icons, and text for touch

## Context

On 2026-11-22 Callum chose for Vieo to draw controls at the mockup's 36px and 32px on a coarse pointer, inside a 44px
touch area, with text and icons at their mouse sizes. A month later, using Vieo Dev on his phone, he wrote on 2026-12-22:
"On mobile, the app in general seems too small for the scale - like icon buttons and similar are too small for easy
touching. In general it feels like an unscaled mobile app."

A measurement of Vieo Dev on a phone that day found ui's buttons drawn at 32px with 16px icons, 14px text, and menus as
desktop popovers. The review is in the knowledge base at `projects/agent-chats/mobile-scale-review-2026-12-22/README.md`.
Google's Android accessibility help asks for touch targets of at least 48 by 48dp
(https://support.google.com/accessibility/android/answer/7101858), and Apple's Human Interface Guidelines are widely
cited for 44 by 44pt. WCAG 2.2's 2.5.5, at AAA, asks for 44 by 44 CSS pixels. Callum approved its recommendations the same day: "Do
your new proposed phase."

## Decision

On a coarse pointer the Vieo design draws controls at 44px, 40px small, inside a 48px touch area, with 48px rows, 20px
and 16px icons, and 16px, 15px, and 13px text. A design's coarse mode may set those sizes, not only its two control
heights, and may raise the row height and touch area but not set them under the 44px floor, which the token build
checks. On a phone, menus rise from the bottom edge as sheets.

This supersedes the coarse-pointer bullet of `2026-11-21-the-vieo-direction-is-a-new-design.md`.

## Consequences

- Every app showing the Vieo design grows on touch when it takes `@vieo-io/ui` 0.20.0: Vieo Dev, and Vieo Know (RLN) and
  Vieo Wing (Catch) for anyone who picks Vieo in their design picker. Mouse sizes don't change, and neither do the
  other designs.
- The toolbar on touch grows from 53px to 61px, since it is a control with `--space-2` above and below it.
- An `Icon` given an explicit `size` keeps that size on touch. Apps that pass one in chrome should drop it.
