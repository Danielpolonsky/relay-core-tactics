# Project workflow

## Live Relay version

For every authorized live update, including hotfixes and server-only changes, the release owner must fetch current main and run `node tools/stamp-release.mjs` from the repository root after preparing the changes. This assigns the next patch number from origin/main and updates Settings, package metadata, the offline cache and its test. Check the refreshed asset list and include the generated changes in the same release. Rerun after any edits or upstream changes. Test the new build, including Settings on a phone-sized display and the offline upgrade, before publishing.

After deployment, verify the exact **vX.Y.Z** shown under Settings on the live site. Include it in every live release announcement to Daniel and in the release handoff. If verification is pending, say so. Never reuse a version for a different release. This rule does not authorize a release.

- The owner wants completed work pushed to GitHub. After implementing and checking requested changes, commit and push them without asking for another confirmation.
- Compare against the latest GitHub `main` before editing and publishing. Preserve newer work and unrelated local edits; never force-push over concurrent changes.
