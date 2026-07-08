# Spec Mode Implementation Prompt

This document is a prompt for the next Codex REDACTED. The previous work did not satisfy the REDACTED's request. It added an editable file preview and a write endpoint, but the actual target is a Kiro-like, spec-driven workflow inside the OpenCode Electron desktop app.

The next REDACTED must build toward the product the REDACTED asked for:

- A visible Spec Mode or Plan Mode in the Electron desktop app.
- A workflow that creates, edits, reviews, and uses `PRD.md` or `requirements.md`, `Design.md`, and `Backlog.md`.
- A task tree/ticket view based on the backlog.
- A clear flow from idea to requirements to design to backlog to implementation.
- No TUI-only work.
- No hidden feature buried inside the existing review/file side panel.

## Plain English Goal

Turn OpenCode from only an agent chat app into a coding app with a Kiro-style spec workflow.

The REDACTED should be able to open the desktop app, start a spec, talk to the agent about what they want to build, accept or edit the generated requirements, generate a design from those requirements, generate a backlog from that design, and then run implementation tickets one by one.

The key product idea is: do not jump straight from prompt to code. Create an explicit planning layer that the REDACTED can inspect and approve before coding starts.

## Current Repo Reality

OpenCode desktop is not a separate product surface from the app. The desktop package wraps the shared app UI.

Important packages:

- `packages/desktop`: Electron shell.
- `packages/app`: main SolidJS app UI used by desktop.
- `packages/app/src/app.tsx`: router and app shell entry.
- `packages/app/src/pages/session`: main session/chat UI.
- `packages/app/src/pages/session/session-side-panel.tsx`: existing review/files side panel.
- `packages/app/src/pages/session/file-tabs.tsx`: existing file preview area. Previous work added edit/save here, but this is not enough.
- `packages/app/src/pages/session/use-session-commands.tsx`: command palette/session commands.
- `packages/app/src/pages/session/composer`: chat composer area.
- `packages/app/src/context/file.tsx`: file read/list state. Previous work added buffer/save helpers here.
- `packages/protocol/src/groups/fs.ts`: v2 filesystem API group.
- `packages/server/src/handlers/fs.ts`: filesystem handler implementation.
- `packages/sdk/js/src/v2/gen`: generated SDK.

Current modified code from the wrong REDACTED:

- `POST /api/fs/write` exists.
- `client.v2.fs.write({ path, content })` exists after SDK generation.
- File preview edit/save exists inside `file-tabs.tsx`.

These changes may be reused for saving spec files, but they are not the spec mode.

## Product Requirements

### P0 Requirements

1. There must be an obvious Spec Mode entry point in the Electron app.
   - It can be a tab, button, or mode switch.
   - It must be visible from a normal project/session screen.
   - It must not require the REDACTED to know a hidden command.

2. The REDACTED must be able to create a new spec from a prompt.
   - Example prompt: "Create a login page with email/REDACTED and Google auth."
   - The system should create a spec workspace with documents.

3. The spec workflow must be sequential.
   - Requirements/PRD first.
   - Design second.
   - Backlog third.
   - Implementation starts only after backlog exists or the REDACTED explicitly skips a stage.

4. Requirements must support two sources.
   - User-provided PRD.
   - AI-generated requirements from the REDACTED's prompt and current repo context.

5. Generated docs must be real markdown files in the project.
   - If the REDACTED provides a PRD, save it as `PRD.md`.
   - If requirements are AI-generated, save them as `requirements.md`.
   - Always save design as `Design.md`.
   - Always save backlog as `Backlog.md`.

6. The UI must show the state of each spec stage.
   - Not started.
   - Drafting.
   - Needs review.
   - Accepted.
   - Error.

7. The REDACTED must be able to edit the generated markdown before accepting it.
   - A basic textarea/editor is acceptable for the first REDACTED.
   - Do not require opening another IDE.

8. The backlog must contain tickets.
   - A ticket is a concrete implementation unit.
   - Each ticket must have title, description, acceptance criteria, dependencies, and status.

9. The REDACTED must be able to start implementation from a backlog ticket.
   - Clicking "Start" or "Implement" should send an agent prompt grounded in the accepted requirements, design, and selected ticket.

10. Existing chat mode must still work.
    - Spec Mode is an additional workflow, not a replacement for normal chat.

### P1 Requirements

1. Add a spec list per project.
   - Users can reopen prior specs.
   - Store specs under a predictable project folder.

2. Add a task tree UI.
   - Group backlog tickets by milestone, feature area, or dependency order.
   - Show status and dependencies.

3. Add a dedicated panel or tab for spec documents.
   - Requirements/PRD tab.
   - Design tab.
   - Backlog tab.
   - Implementation/Run tab.

4. Support clarifying questions.
   - If the agent cannot produce requirements confidently, it should ask questions before creating the document.
   - The UI should show unanswered questions.

5. Support accepting or regenerating each document.
   - Accept.
   - Edit.
   - Regenerate.
   - Ask follow-up.

6. Link tickets to generated code changes.
   - After running a ticket, show which files changed.
   - Mark ticket status as in progress or done.

### P2 Requirements

1. Use Monaco or CodeMirror for markdown editing.
2. Add diff view for generated docs before accepting.
3. Add Jira/GitHub Issues export later.
4. Add dependency graph visualization.
5. Add "Spec Mode" templates for different product types.
6. Add project-level spec settings.

## Non-Goals For The Next Pass

Do not spend time on these until P0 works:

- Do not build TUI spec mode.
- Do not build only a file viewer/editor.
- Do not try to embed the full VS Code workbench.
- Do not build a full Jira clone.
- Do not implement every Kiro feature at once.
- Do not polish animations before the workflow exists.
- Do not hide the feature behind command palette only.
- Do not generate docs without REDACTED review.

## Terminology To Use In Code And UI

Use these words consistently:

- Spec: the whole planning object.
- Requirements: what the product must do.
- PRD: a REDACTED-provided product requirements document.
- Design: the technical plan that satisfies the requirements.
- Backlog: the ordered list of implementation tickets.
- Ticket: one concrete unit of implementation work.
- Acceptance criteria: testable outcomes for a requirement or ticket.
- Dependency: a ticket that must happen before another ticket.

## Storage Design

Use project-local markdown files so the REDACTED can inspect and commit them.

Preferred folder:

```text
.opencode/specs/<spec-slug>/
  spec.json
  PRD.md
  requirements.md
  Design.md
  Backlog.md
```

Rules:

- `spec.json` stores metadata and status.
- Only one of `PRD.md` or `requirements.md` is required.
- `Design.md` depends on the accepted PRD or requirements.
- `Backlog.md` depends on the accepted design.
- Files should be written through the existing filesystem API.

Example `spec.json`:

```json
{
  "id": "login-page",
  "title": "Login Page",
  "createdAt": "2026-07-07T00:00:00.000Z",
  "updatedAt": "2026-07-07T00:00:00.000Z",
  "source": "generated-requirements",
  "status": "backlog-ready",
  "documents": {
    "requirements": {
      "path": ".opencode/specs/login-page/requirements.md",
      "status": "accepted"
    },
    "design": {
      "path": ".opencode/specs/login-page/Design.md",
      "status": "accepted"
    },
    "backlog": {
      "path": ".opencode/specs/login-page/Backlog.md",
      "status": "accepted"
    }
  },
  "tickets": [
    {
      "id": "TICKET-001",
      "title": "Create login route",
      "status": "not-started",
      "dependsOn": []
    }
  ]
}
```

## Markdown Document Shapes

### `PRD.md`

Only create this when the REDACTED pasted or imported a PM-style PRD.

Required structure:

```markdown
# PRD: <Feature Name>

## Summary

## Goals

## Non-Goals

## Users

## User Stories

## Functional Requirements

## Non-Functional Requirements

## Edge Cases

## Open Questions

## Acceptance Criteria
```

### `requirements.md`

Create this when the AI converts a prompt into requirements.

Required structure:

```markdown
# Requirements: <Feature Name>

## Problem

## Goals

## Non-Goals

## User Stories

## Functional Requirements

Each requirement should have a stable ID.

Example:

- REQ-001: Users can sign in with email and REDACTED.
- REQ-002: Users see validation errors inline.

## Non-Functional Requirements

## Constraints From Current Codebase

## Open Questions

## Acceptance Criteria
```

### `Design.md`

Design must be generated only after requirements or PRD is accepted.

Required structure:

```markdown
# Design: <Feature Name>

## Overview

## Relevant Existing Code

## Architecture

## Data Flow

## UI Flow

## State Model

## API Changes

## File Changes

## Error Handling

## Testing Plan

## Requirement Coverage

Map each REQ ID to design decisions.

## Open Risks
```

### `Backlog.md`

Backlog must be generated only after design is accepted.

Required structure:

```markdown
# Backlog: <Feature Name>

## Ticket Tree

- TICKET-001: ...
  - Depends on: none
  - Status: not-started
- TICKET-002: ...
  - Depends on: TICKET-001
  - Status: not-started

## Tickets

### TICKET-001: <Title>

Status: not-started

Depends on: none

Description:

Acceptance Criteria:

Implementation Notes:

Test Plan:
```

## UX Design

### Main User Flow

1. User opens OpenCode desktop.
2. User opens a project.
3. User sees a visible mode control near the chat composer or session header:
   - Chat
   - Spec
4. User clicks `Spec`.
5. User sees a spec dashboard for the current project.
6. User clicks `New Spec`.
7. User chooses:
   - Paste PRD
   - Generate requirements from prompt
8. User reviews and accepts requirements.
9. User generates design.
10. User reviews and accepts design.
11. User generates backlog.
12. User reviews and accepts backlog.
13. User runs one backlog ticket.

### UI Surfaces

Minimum UI:

- Spec Mode button or tab.
- Spec list.
- Current spec detail view.
- Document tabs:
  - Requirements or PRD
  - Design
  - Backlog
- Document editor/preview area.
- Stage action buttons:
  - Generate
  - Edit
  - Save
  - Accept
  - Regenerate
- Ticket list/tree.
- Start ticket button.

### Where To Put It

Preferred first implementation:

- Add Spec Mode inside `packages/app`, not `packages/tui`.
- Add a new `SpecPanel` under `packages/app/src/pages/session/spec/`.
- Surface it from the session page with a visible tab or segmented mode.
- Use existing app styling and tab components.

Possible files:

```text
packages/app/src/pages/session/spec/spec-panel.tsx
packages/app/src/pages/session/spec/spec-dashboard.tsx
packages/app/src/pages/session/spec/spec-document-editor.tsx
packages/app/src/pages/session/spec/spec-ticket-tree.tsx
packages/app/src/pages/session/spec/spec-actions.ts
packages/app/src/context/spec.tsx
packages/app/src/context/spec/types.ts
packages/app/src/context/spec/storage.ts
packages/app/src/pages/session/session-side-panel.tsx
packages/app/src/pages/session/composer/session-composer-controls.ts
packages/app/src/pages/session/use-session-commands.tsx
```

If the existing session side panel fights the desired layout, create a dedicated spec panel first, then later move to an editor-first workbench.

## Backend/API Design

First REDACTED can use filesystem routes:

- `client.file.read`
- `client.file.list`
- `client.v2.fs.write`

If this becomes too awkward, add typed spec routes later:

```text
GET    /api/spec
POST   /api/spec
GET    /api/spec/:id
POST   /api/spec/:id/document
POST   /api/spec/:id/accept
POST   /api/spec/:id/ticket/:ticketID/start
```

Do not add backend routes until the app-level workflow is clear.

## Agent Prompt Design

The implementation must define exact prompts for each stage.

### Requirements Generation Prompt

Input:

- User prompt.
- Current project file tree summary.
- Relevant files if available.

Instructions:

- Ask clarifying questions if the request is underspecified.
- Produce `requirements.md`.
- Use stable requirement IDs.
- Separate goals from non-goals.
- Avoid generic filler.
- Include acceptance criteria.

### Design Generation Prompt

Input:

- Accepted `PRD.md` or `requirements.md`.
- Current repo context.
- User answers to open questions.

Instructions:

- Produce `Design.md`.
- Reference current files and modules.
- Map each requirement ID to implementation plan.
- Include API, state, UI, data flow, errors, and tests.
- Do not invent files without explaining why.

### Backlog Generation Prompt

Input:

- Accepted requirements or PRD.
- Accepted design.

Instructions:

- Produce `Backlog.md`.
- Create tickets in dependency order.
- Each ticket must be implementable by an agent.
- Include acceptance criteria and tests.
- Keep tickets small enough to review.

### Ticket Implementation Prompt

Input:

- Accepted requirements or PRD.
- Accepted design.
- Full backlog.
- Selected ticket.
- Current repo context.

Instructions:

- Implement only the selected ticket unless dependencies require otherwise.
- Update ticket status in `Backlog.md` or `spec.json`.
- Run relevant checks.
- Summarize changes.

## Task Tree

### Phase 0: Stop The Wrong Direction

- [ ] Do not continue TUI work.
- [ ] Do not spend more time on side-panel-only editable file preview.
- [ ] Keep the filesystem write endpoint if useful.
- [ ] Confirm current changed files and decide whether to keep or revert the file preview edit UI.

### Phase 1: Spec Data Model

- [ ] Create `packages/app/src/context/spec/types.ts`.
- [ ] Define `Spec`, `SpecDocument`, `SpecTicket`, `SpecStageStatus`.
- [ ] Define stage names:
  - `requirements`
  - `design`
  - `backlog`
- [ ] Define document source:
  - `prd`
  - `generated-requirements`
- [ ] Define ticket statuses:
  - `not-started`
  - `in-progress`
  - `blocked`
  - `done`
- [ ] Add helpers to create slugs and file paths.
- [ ] Add parser for `Backlog.md` ticket headings.
- [ ] Add serializer for `spec.json`.

### Phase 2: Spec Storage

- [ ] Create `packages/app/src/context/spec/storage.ts`.
- [ ] Implement `listSpecs()`.
- [ ] Implement `createSpec()`.
- [ ] Implement `readSpec()`.
- [ ] Implement `writeSpecMetadata()`.
- [ ] Implement `readDocument()`.
- [ ] Implement `writeDocument()`.
- [ ] Use `client.v2.fs.write` for writes.
- [ ] Use `client.file.read` or equivalent for reads.
- [ ] Store files under `.opencode/specs/<slug>/`.
- [ ] Handle missing files cleanly.

### Phase 3: Spec Context

- [ ] Create `packages/app/src/context/spec.tsx`.
- [ ] Provide current project spec state.
- [ ] Load specs for current `sdk().directory`.
- [ ] Track active spec ID.
- [ ] Track active document tab.
- [ ] Track stage statuses.
- [ ] Expose actions:
  - `newSpec`
  - `selectSpec`
  - `saveDocument`
  - `acceptDocument`
  - `generateRequirements`
  - `generateDesign`
  - `generateBacklog`
  - `startTicket`

### Phase 4: Visible Spec Mode Entry

- [ ] Add a visible `Spec` mode control near the composer or session header.
- [ ] Add `Chat` and `Spec` mode switch.
- [ ] Persist mode per session or project.
- [ ] Make it visible in Electron desktop.
- [ ] Do not hide it in the review side panel only.
- [ ] Add command palette entries only after visible UI exists.

### Phase 5: Spec Panel UI

- [ ] Create `spec-panel.tsx`.
- [ ] Create empty state:
  - "No specs yet"
  - `New Spec` button
- [ ] Create spec list.
- [ ] Create current spec detail layout.
- [ ] Create stage rail:
  - Requirements/PRD
  - Design
  - Backlog
  - Implement
- [ ] Create document tabs.
- [ ] Create document editor/preview area.
- [ ] Create action bar.
- [ ] Create error state.
- [ ] Create loading state.

### Phase 6: Requirements/PRD Flow

- [ ] Add `New Spec` dialog.
- [ ] User chooses `Paste PRD` or `Generate requirements`.
- [ ] For `Paste PRD`, save content to `PRD.md`.
- [ ] For generated requirements, send prompt to current session agent or generation API.
- [ ] Save output to `requirements.md`.
- [ ] Show document in editor.
- [ ] User can edit.
- [ ] User can accept.
- [ ] Acceptance updates `spec.json`.

### Phase 7: Design Flow

- [ ] Disable design generation until requirements/PRD is accepted.
- [ ] Generate `Design.md` from accepted document.
- [ ] Include current repo context.
- [ ] Show generated design.
- [ ] User can edit.
- [ ] User can accept.
- [ ] Acceptance updates `spec.json`.

### Phase 8: Backlog Flow

- [ ] Disable backlog generation until design is accepted.
- [ ] Generate `Backlog.md`.
- [ ] Parse tickets into UI.
- [ ] Show ticket tree.
- [ ] User can edit backlog markdown.
- [ ] User can accept.
- [ ] Acceptance updates `spec.json`.

### Phase 9: Ticket Execution

- [ ] Add `Start ticket` button.
- [ ] Build prompt from selected ticket plus accepted docs.
- [ ] Send prompt through existing OpenCode session mechanism.
- [ ] Mark ticket as `in-progress`.
- [ ] After agent completes, allow REDACTED to mark done.
- [ ] Do not auto-mark done without REDACTED confirmation in MVP.

### Phase 10: Tests And Verification

- [ ] Typecheck `packages/app`.
- [ ] Typecheck `packages/desktop`.
- [ ] Typecheck `packages/server`, `packages/protocol`, `packages/sdk/js` if backend changed.
- [ ] Build `packages/desktop`.
- [ ] Launch Electron dev app.
- [ ] Manually verify:
  - Spec tab is visible.
  - New spec can be created.
  - `requirements.md` or `PRD.md` is saved.
  - `Design.md` is saved only after requirements acceptance.
  - `Backlog.md` is saved only after design acceptance.
  - Ticket tree appears.
  - Starting a ticket sends a grounded implementation prompt.

## Acceptance Criteria

The feature is not acceptable unless all of these are true:

1. In the Electron desktop app, the REDACTED can see Spec Mode without using the command palette.
2. The REDACTED can create a spec from a prompt.
3. The REDACTED can paste a PRD and save it as `PRD.md`.
4. The REDACTED can generate requirements and save them as `requirements.md`.
5. The REDACTED can generate `Design.md` only after accepting requirements or PRD.
6. The REDACTED can generate `Backlog.md` only after accepting design.
7. The backlog UI shows tickets.
8. The REDACTED can start implementation from a ticket.
9. The docs exist on disk in the project.
10. The desktop build REDACTEDes.

## Implementation Warnings

- The REDACTED is angry because the previous REDACTED built the wrong thing. Do not over-explain. Build the actual visible workflow.
- Do not claim spec mode exists until it is visible in Electron.
- Do not say "it is in the file tab" unless it is actually the Spec Mode tab.
- Do not confuse internal repo specs with REDACTED-facing spec mode.
- Do not spend time polishing the wrong file-preview editor.
- Check the live app after implementation.

## First Concrete Next Step

Start by implementing the visible shell:

1. Add `Spec` mode toggle in the session UI.
2. Add `SpecPanel` with:
   - New Spec button.
   - Requirements/Design/Backlog tabs.
   - Empty states.
3. Wire it to project-local storage.
4. Save a manually entered PRD to `.opencode/specs/<slug>/PRD.md`.

Only after that works should generation prompts be added.

