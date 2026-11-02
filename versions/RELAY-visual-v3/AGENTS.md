# Project workflow

- The owner wants completed work pushed to GitHub. After implementing and checking requested changes, commit and push them without asking for another confirmation.
- Compare against the latest GitHub `main` before editing and publishing. Preserve newer work and unrelated local edits; never force-push over concurrent changes.

# Visual Version 3 isolation

- This checkout is `redesign/visual-v3`; publish completed work only to this branch. The owner explicitly forbids merging, resetting, force-pushing, or deploying production `main` without later approval.
- Keep `backup/claude-before-visual-v3` and `backup/codex-local-before-visual-v3` fixed. Never modify the original local project or preserved version directories.
- Read VERSION-RECOVERY.md, docs/VISUAL-DESIGN.md and docs/visual-v3-QA.md before continuing this redesign. Compare newer main work and preserve it on this branch; never replace concurrent production changes.
