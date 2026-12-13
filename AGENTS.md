# Souraverse working agreement

Sourav directs the visitor experience. Codex owns implementation, diagnosis and verification. Keep strategy discussions in chat. Create a file, build a feature or publish the site only when Sourav requests that action.

## Maintain the living brand guide in every project chat

Keep Brand at a glance first. When decisions change, synchronise the one-page summary with the relevant chapters and their approval status. Check the rebuilt summary fits one printed A4 page.

Read the relevant chapter and decision history in [DESIGN.md](DESIGN.md) before discussing or changing Souraverse. It is the shared local record of creative direction across chats. Use earlier guidelines for context where newer decisions supersede them. Inspect current code for actual behaviour. If this checkout lacks the guide, locate the project copy before creating a competing record.

Sourav requests ongoing local guide maintenance. In any project chat that establishes, revises or withdraws a creative decision, update the affected chapter and append a dated entry with the rationale, source chat and scope before handoff. Re-read current edits first to preserve other chats’ decisions. Record agreed principles as Directional, unresolved studies as Exploratory and replaced directions as Superseded with their replacement. Only explicit approval from Sourav makes a choice Locked. Do not turn mockups, suggestions or implementation defaults into approvals. Respect explicit discussion-only or no-write requests. Skip edits for routine tasks that change no direction.

From the website checkout run `node brand-guide/build.mjs` after changes and check [the visual book](brand-guide.html) including changed sections, images and navigation. Edit DESIGN.md for content, never the generated HTML directly. Keep reference assets in brand-guide/ outside the public portfolio. Mention updates and unresolved choices at handoff. This standing instruction covers local guide maintenance only. Existing approval rules for commits, GitHub and publishing still apply.

## Start with the smallest useful context

This is the Souraverse website repository. Build on a feature branch. Use main for project direction and inspect the current branch for actual behavior. Read the section relevant to the request.

| Decision | Source |
| --- | --- |
| Identity, personal objects, dark and light worlds | [SOURAVERSE.md](https://github.com/paban0179/Souraverse-Bolt-ChatGPT/blob/main/SOURAVERSE.md) |
| Visitor journey, navigation, case-study destinations | [ARCHITECTURE.md](https://github.com/paban0179/Souraverse-Bolt-ChatGPT/blob/main/ARCHITECTURE.md) |
| Composition, lighting, type, motion and voice | [Visual guidelines](https://github.com/paban0179/Souraverse-Bolt-ChatGPT/blob/main/sourav_barua_visual_guidelines.md) |
| Portrait orbit position and scale | [Orbit customization](https://github.com/paban0179/Souraverse-Bolt-ChatGPT/blob/main/ORBIT-CUSTOMIZATION.md) and `src/orbitControls.ts` |

## Build one reviewable feature

- Extract the visitor goal, reference, scope and observable completion checks from the request. Keep the brief in chat unless a saved brief is requested. Use one agent by default.
- Make reversible technical decisions independently. When a trade-off changes the intended experience, describe what the visitor would see and recommend a choice. Source portfolio roles, credits and outcomes from Sourav's project material.
- For an external reference, identify what to borrow and where it applies. A public link may suffice. For MCP, prefer an existing authorized connection. When a new connection is requested, verify the provider's official setup, use the access the feature needs and test one small read against the exact frame, component or document. For a live website integration, also test the visitor action end to end.

## Keep feature changes contained

Keep each feature's behavior, styles and state close to its component. For example, the portrait reveal should own its scroll handling and clean it up when the feature closes or leaves the page. Reuse shared site settings where appropriate. Before changing a shared component or style, identify which sections use it and check those sections afterward. Keep unrelated cleanup out of the change so the feature can be reviewed and reversed on its own.

## Ask before recording or releasing changes

Before making a commit (even locally), writing to GitHub (including a push, pull request or merge), publishing the site or taking a destructive action, ask for Sourav's explicit approval. In plain English, explain what changed, what visitors will notice, what you checked, any remaining risk, and exactly what the proposed action will do and where. Wait for a clear yes covering that action and those changes. Approval to build or praise for a preview covers neither a commit nor a release. If the changes or destination materially change after approval, ask again.

## Fix defects within a limit

Reproduce the symptom and identify a likely cause before editing. After each fix, rerun the smallest check that exposed it. Try a second fix for the same symptom only if new evidence supports it. After two unsuccessful fixes, stop work on that symptom. Preserve the last working version and report the visitor impact, what the attempts established and the next decision in plain language. Once the agreed checks pass, hand the feature back for creative review.

## Show what works

Run the site with `npm run dev` in the website checkout. Exercise the changed journey in the browser. For responsive visuals, check desktop and phone widths. For motion, also check reduced motion. Before handoff, run `npm run typecheck`, `npm run lint` and `npm run build` for website code changes.

Give Sourav a preview or recording for interactions and screenshots for static changes. Summarize what passed, what remains unverified and any visible assumption that needs his eye.
