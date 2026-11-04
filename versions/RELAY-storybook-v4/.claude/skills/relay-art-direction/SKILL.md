---
name: relay-art-direction
description: Design or redesign RELAY Core Tactics artwork, home screens, and game UI with a coherent visual identity. Use for RELAY visual direction, character/card art, menus, typography, or interface styling; follow the current user brief when changing the existing aesthetic.
---

# RELAY art direction

Read the project's AGENTS.md, CLAUDE.md, and relevant sections of README-CLAUDE.md. Compare the working files with the latest GitHub main before editing; preserve both newer remote work and unrelated local changes. The project contains archived versions: work on the version named in the user's request, otherwise the active root game.

## Establish the direction

RELAY is a mobile-first, untimed hex tactics game. Its visual identity should make faction characters, cards, and the next useful action easy to recognize while supporting thoughtful, low-pressure play. The four factions are Circuit robots, Bloom aliens, Bramblefolk squirrels, and Rimebound frost creatures.

The documented existing direction is "The Backyard After Dark": a moonlit garden, outlined characters, faction materials, and expressive game controls. Treat this as context, not a restriction against a requested redesign. Read current implementation and the newest brief before choosing a palette or style; historical handoffs can describe superseded UI. The user has not selected a replacement aesthetic merely by installing these skills.

Use supplied screenshots and references to identify concrete choices: silhouettes, proportions, materials, outline weights, shading, palette roles, type scale, control shapes, and motion. When exploring a new direction, show a small representative set such as the home screen, one crew portrait, and one card so the owner can judge how the system works together. Follow an already chosen direction without asking for it again. Record selected decisions and actual reference paths in the project's design documentation when useful; distinguish approved choices from proposals.

## Home screen and interface

Use the frontend-design skill when available. Compose a game home screen around the primary play action, player/deck context, distinctive world art, and clear access to existing modes, deck building, factions, arena, and learning. Scale decorative detail around functional hierarchy and touch readability. Use real game content and names.

Create shared tokens for color roles, spacing, type, outlines, corners, and elevation; apply them across menus, cards, dialogs, and match controls. Judge consistency by whether these elements look like parts of the same game. Preserve accessible labels, keyboard focus, readable contrast, touch targets, reduced-motion/preferences behavior, and clear selected/disabled/loading states. Convey team and faction differences with shapes or symbols as well as color.

## Artwork and Higgsfield

Inspect dist/art.js, dist/card-art.js, CARD_ART.md, and the relevant assets before changing the art system. The existing SVG approach is suitable for compact icons and readable card illustrations. Keep it where it supports the chosen style; use generated bitmap assets for illustrations or backgrounds when those suit the brief.

Use the installed higgsfield-generate skill and Higgsfield CLI for requested image generation. Check `higgsfield --help`, authentication, the selected workspace, and the live model contract rather than guessing model names or flags. On Windows, use PowerShell-compatible commands or the installed .cmd launcher as needed. Higgsfield authentication is `higgsfield auth login`; Figma authentication is `claude mcp login plugin:figma:figma`. Installation alone does not prove either service is connected.

For RELAY assets, use a shared style description and approved reference images across generations. Specify the asset's role, composition, silhouette, materials, camera, lighting, background, and intended on-screen size. Keep interactive UI text in HTML/SVG so it stays editable and readable. Export source artwork separately from optimized game assets, verify required transparency, and judge portraits/cards at their actual display size. A request to generate game illustrations does not imply replacing or redeploying the game through Higgsfield's website builder.

Use Figma when the task benefits from editable mockups or the user supplies a Figma design. It is optional for direct implementation in this repository. Higgsfield brandkit, soul-id, and product-photoshoot skills are installed for their specific workflows; choose them only when they fit the requested asset.

## Implement and inspect

Runtime source is directly in dist/: vanilla JavaScript, CSS, and SVG. Extend the current architecture. Preserve engine rules, save/deck compatibility, accounts, friend rooms, tutorial spotlight, keyword explanations, hold inspection, and arena hooks while changing presentation.

Use the browser tools available in the current host, or the installed playwright-cli skill, to inspect real screens and capture visual evidence when the task calls for browser verification. Review narrow phones, a typical phone, and desktop; check text wrapping, clipping, control reachability, dialogs, and navigation with actual content. Evaluate the home screen and at least one representative downstream screen together.

Read TESTING.md and run checks relevant to the changed surfaces. For runtime/module/asset changes, follow the project's standalone builder and service-worker requirements, verify offline behavior where relevant, and rebuild both release copies. An instruction-only skill change does not require rebuilding the game. Complete the repository's commit-and-push workflow for finished project changes without including unrelated local edits.
