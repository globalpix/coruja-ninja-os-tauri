# Screen Specs — Coruja Alto Contraste

Implementation handoff aligned to `DESIGN.md`. Portuguese UI copy is illustrative; preserve state words, high contrast, 48px targets, and no horizontal scrolling. Layout notes describing screens are proposed composition, not additional design tokens. Reuse the named component primitives; do not invent visual states or use color as the sole signal.

## Shared implementation contract

- **Type and surfaces:** Inter (Segoe UI/system-ui fallback), body 18px, reading metadata/logs at least 16px, section titles 20px, panel title 28px. Use `surface-card` with 2px `#8C8C8C` border, 6px radius and no shadow. Spacing: 8/16/24/32px. Readable text max 65ch.
- **State:** state labels are always written. Map verified healthy/attention/broken to `state-ok`/`state-warn`/`state-broken` (`ok`/`aviso`/`erro`) with solid/dashed/double white borders; do not use green as status. Unknown/unverified is explicit text, not a fabricated badge. Errors and warnings include actionable text.
- **Actions/focus:** `button-primary` for primary action; `button-danger` for destructive stop-all. Minimum 48×48px. All links, buttons and fields receive the double 3px `focus-visible` ring (dark inner + white outer); never remove outline without equivalent. Nav uses `nav-item` icon plus visible label, with filled icon, left green bar and bold label for active state.
- **Motion:** where helpful, transitions are 150–200ms `transform`/`opacity`; never animate state changes or make motion necessary to understand status. Under `prefers-reduced-motion: reduce`, remove nonessential transitions/animation (duration effectively 0); state is conveyed immediately in text and border.
- **Accessibility:** semantic landmarks and headings; buttons for actions, links for navigation, labels associated with every input. Use `role="status"`/polite live region for non-urgent completion and loading updates; `role="alert"` for blocking errors. Keep focus visible and logical, announce changing counts/status without flooding. Icons decorative (`aria-hidden`) when adjacent text names the control; otherwise provide accessible name.
- **Responsive contract:** at 375px and 768px use one column, stacked controls, wrapping text, no horizontal scrolling. At 1024px the content remains one column per DESIGN.md. At 1440px use the desktop shell with 11rem sidebar and flexible main area; do not widen reading text beyond 65ch. Reflow tables/columns into readable stacked rows rather than shrinking text. Must remain usable at 400% zoom / 320px CSS.

## 1. Splash

**Purpose:** brief branded startup and handoff to setup or dashboard; never trap the user on a decorative screen.

- **Layout:** full-viewport flex column, centered brand mark/title and concise startup status; status/action region below, max 65ch. Avoid image-text overlays. At narrow widths add safe padding and permit vertical scrolling if needed.
- **Components:** `surface-card` only if presenting a startup/status message; `state-ok`, `state-warn`, `state-broken` for verified connection outcomes; `button-primary` for retry/continue. `nav-item` not shown.
- **States:** loading — visible “Iniciando…” and polite status; error — written reason plus retry and setup path, alert; empty — no services configured, explain next setup action; success — “Pronto” then continue to dashboard (do not rely on an unannounced timed redirect).
- **Motion:** optional logo/status entrance via opacity/transform 150–200ms. No looping spinner-only signal; label loading. Reduced-motion disables entrance and any spinner motion.
- **Accessibility:** main landmark, one h1 with product name; startup copy in `role=status`; error in `role=alert`; retry/continue are keyboard buttons with focus-visible. Mark decorative logo hidden from AT or name it once, not twice.
- **Breakpoints:** 375/768: centered single column, full-width actions; 1024: same single-column composition; 1440: centered max-width content. At 400% zoom retain readable text and visible action without clipped content.
- **Component mapping:** brand/title → typography tokens; status panel → `surface-card` + appropriate state badge; continue/retry → `button-primary`.

## 2. Auth/Config

**Purpose:** connect/authenticate a provider and configure required endpoint or credentials without exposing secrets.

- **Layout:** single-column form in `surface-card`; heading, short explanation, labeled fields, inline help, connection status, primary submit. Keep form width readable (≤65ch); place secondary options below, not beside fields at narrow widths.
- **Components:** `surface-card`, `button-primary`, `state-ok`, `state-warn`, `state-broken`; `button-danger` only for explicit disconnect/reset destructive action; `nav-item` only if inside the authenticated shell.
- **States:** loading — submit disabled with text “Conectando…” and status announcement; error — field-level text plus form-level alert, preserve entered non-secret values; empty — required fields identified and guidance shown; success — written “Conectado” with solid state badge and continue action. Never echo credential values.
- **Motion:** 150–200ms opacity/transform for inline feedback reveal only; no shaking fields, no animated state badge. Reduced-motion removes reveal transition.
- **Accessibility:** form landmark/name, `label`/`id`, `autocomplete` where appropriate, password inputs masked, show/hide control named and stateful (`aria-pressed`); errors connected with `aria-describedby`, invalid fields `aria-invalid=true`; submit feedback live region; full keyboard order and focus-visible.
- **Breakpoints:** 375: one field per row, full-width 48px buttons; 768: same narrow form; 1024: still single column; 1440: centered form with optional explanatory side content only if it does not reduce form legibility. Zoom must not cause horizontal scroll.
- **Component mapping:** form container → `surface-card`; submit/save/connect → `button-primary`; connection result → state badge; disconnect/reset → `button-danger`.

## 3. Dashboard Hermes

**Purpose:** at-a-glance health and control of Hermes services/agents.

- **Layout:** desktop shell with 11rem sidebar and main region; heading and concise summary, then compact service cards (max five visible per DESIGN.md). Cards use a responsive grid that collapses to one column below 1024px. Overflow details are spoken/available via detail action rather than squeezing additional cards.
- **Components:** `nav-item`, `surface-card`, `state-ok`, `state-warn`, `state-broken`, `button-primary`, `button-danger` for stop-all only. Each card title uses `card-title`; state word stays visible.
- **States:** loading — card skeleton is not state-only; show “Carregando serviços…” as status; error — broken badge and retry/help; empty — “Nenhum serviço configurado” and setup action; success — up to five cards with explicit service state and last update.
- **Motion:** 150–200ms transform/opacity for card focus/hover only; do not animate health changes. Reduced-motion removes transitions; focus/selection still indicated by border/weight.
- **Accessibility:** `main` and labeled navigation; heading hierarchy; service list as list, cards have headings; state text is accessible in DOM (not color-only); refresh/stop buttons named with target. Use alert for failures, polite status for refresh completion. Keyboard-operable cards/actions and visible focus.
- **Breakpoints:** 375/768: sidebar becomes labeled compact navigation or stacked nav, one card column, no card text truncation; 1024: per DESIGN.md still one content column; 1440: 11rem sidebar, flexible main, at most five cards and max 65ch reading measure.
- **Component mapping:** shell navigation → `nav-item`; service tile → `surface-card` + one state badge; refresh/selected stop → `button-primary`; stop all → `button-danger`.

## 4. Chat/Comandos

**Purpose:** send natural-language or explicit commands and review the conversation/result.

- **Layout:** vertical flex column: header/context, scrollable transcript, composer docked after transcript in normal layout (avoid overlaying content), optional command suggestions in a wrapping row. Transcript width ≤65ch; on wide screens surrounding whitespace rather than stretching lines.
- **Components:** `surface-card` for messages/command result panels; `state-ok`/`state-warn`/`state-broken` for execution result; `button-primary` for send/run; `button-danger` only for stop/cancel all; `nav-item` in shell.
- **States:** loading — visible “Processando comando…” and polite status; error — written failure and recovery/retry, alert; empty — example prompts and labeled empty transcript; success — user command and assistant/result text, execution status word and timestamp where useful.
- **Motion:** 150–200ms opacity/transform for new message appearance or composer affordance only; no animated status meaning. Reduced-motion suppresses entry animation and smooth scrolling; never steal focus on response.
- **Accessibility:** transcript labeled region with `aria-live=polite` only for new response summary (not entire historical log); composer is labeled textarea; send is button with accessible name; execution errors alert; preserve keyboard shortcuts discoverability and ordinary Tab access. Focus stays in composer after send unless user activates another control.
- **Breakpoints:** 375: composer stacked, send button full-width or adjacent only when 48px target remains; transcript wraps long code/URLs; 768: same one-column flow; 1024: single content column; 1440: transcript centered ≤65ch, optional command/help panel only outside reading measure.
- **Component mapping:** transcript/result cards → `surface-card`; execution outcome → state badge; send/run → `button-primary`; cancel/stop-all → `button-danger`; shell navigation → `nav-item`.

## 5. Kanban Board

**Purpose:** review and move tasks through workflow columns while retaining legibility at high zoom.

- **Layout:** prioritize a single readable column/list view below 1024px; at desktop use CSS grid for workflow columns only where all columns remain accessible without page-level horizontal scrolling. Otherwise show one column at a time with explicit previous/next column controls. Task cards flow vertically; do not shrink text to fit multiple columns.
- **Components:** `surface-card` for task and column containers; `state-ok`/`state-warn`/`state-broken` only for actual task/service status; `button-primary` for add/move/confirm; `button-danger` for destructive delete; `nav-item` for app navigation.
- **States:** loading — labeled “Carregando tarefas…”; error — alert with retry and preserve current view; empty — board-level “Nenhuma tarefa” plus add action, and per-column empty text; success — tasks with title, status as written text, and clearly labeled move controls. Do not communicate priority solely by color.
- **Motion:** 150–200ms transform/opacity for drag affordance/confirmation, but provide non-drag move buttons and never make motion the only feedback. Reduced-motion disables drag animation; moving task produces written confirmation. Avoid auto-scrolling that disorients.
- **Accessibility:** board region with accessible name; columns are labeled sections/headings and task lists; cards are not keyboard traps. Provide buttons/menu for moving tasks without drag-and-drop; announce move completion politely. Delete uses explicit confirmation and danger styling; focus returns to sensible task/control after move/delete.
- **Breakpoints:** 375/768: one column visible, selector or previous/next controls, task cards full width; 1024: still one column per shared layout rule unless the tested available width allows a legible grid with no horizontal scroll; 1440: multi-column grid only if titles/actions remain readable and no horizontal page scroll. Test 400% zoom at 320 CSS px.
- **Component mapping:** board/column/task surfaces → `surface-card`; task state → state badge; add/move → `button-primary`; delete → `button-danger`; app navigation → `nav-item`.

## 6. Configurações

**Purpose:** manage preferences, integrations and operational settings.

- **Layout:** single-column settings sections separated by headings; each section can be a `surface-card`, with label/help and control rows. Destructive/reset controls are isolated at the end. Do not place long descriptions beside narrow controls.
- **Components:** `surface-card`, `button-primary`, `button-danger` for reset/disconnect, state badges for saved/connection state, `nav-item` in the shell.
- **States:** loading — “Carregando configurações…”; error — explicit unsaved/save failure alert and retain edits; empty — defaults with explanation and setup path; success — “Salvo” text/state and updated timestamp if available. Do not imply saved before persistence succeeds.
- **Motion:** 150–200ms opacity/transform for disclosure expansion or save confirmation; no animating state itself. Reduced-motion removes transitions; disclosures and results work without animation.
- **Accessibility:** settings landmark/heading; native controls where possible with explicit labels; descriptions linked by `aria-describedby`; toggles expose checked state; save announcement via polite status; errors alert; reset confirmation dialog has accessible name, modal semantics, focus containment and restoration; focus-visible throughout.
- **Breakpoints:** 375/768: labels above controls, full-width controls/actions, sections stack; 1024: single column; 1440: optional secondary navigation, but setting content remains ≤65ch and no dense multi-column form.
- **Component mapping:** section panels → `surface-card`; save/apply → `button-primary`; reset/disconnect → `button-danger`; connection/save outcome → state badge; section navigation → `nav-item`.

## 7. Logs/Debug

**Purpose:** inspect recent runtime events and diagnose failures without making log text inaccessible.

- **Layout:** single-column page with heading, labeled filters/search above a vertically scrollable log list. Each entry is a `surface-card` or visually separated row using `surface-2`; preserve chronological order and wrap long messages. Avoid a wide data table; represent each entry as labeled fields in a stacked structure.
- **Components:** `surface-card`, `state-ok`/`state-warn`/`state-broken` where log severity maps to verified status, `button-primary` for refresh/export/filter apply, `nav-item`; no danger button unless a separately confirmed destructive clear operation exists.
- **States:** loading — written “Carregando logs…” and polite status; error — alert with retry; empty — “Nenhum log para este filtro” and clear-filter action; success — entries with readable timestamp, source, severity word and message. Never use severity color alone. Show only bounded recent entries and provide pagination/load-more rather than forcing huge DOM.
- **Motion:** 150–200ms transform/opacity for filter panel or new-entry reveal only; do not animate severity/status changes or continuously pulse. Reduced-motion disables transitions and auto-scroll; new logs must not steal focus.
- **Accessibility:** main landmark, labeled search/filter controls; logs as ordered list or list with each event’s accessible heading/fields; severity is written text with state border; announce only refresh summary, not every streamed log. Copy/export buttons have clear accessible names; errors alert; keyboard focus remains stable during refresh.
- **Breakpoints:** 375/768: stacked filters and event fields, long strings wrap/break safely, no horizontal scroll; 1024: still one column; 1440: filters may share a row if targets remain 48px, log text remains readable at ≤65ch, metadata can wrap below the message.
- **Component mapping:** log entry/container → `surface-card` (row hover surface `surface-2`); severity → state badge; refresh/filter/export → `button-primary`; navigation → `nav-item`.

## Handoff notes

- CSS breakpoint values are the requested review checkpoints (375, 768, 1024, 1440px), not permission to violate DESIGN.md’s single-column rule below 1024px.
- The source DESIGN.md defines the component primitives above, not a complete UI component inventory. Use semantic HTML and existing project controls to implement fields, lists, dialogs and transcripts; do not claim unlisted components are part of the design library.
- Validate keyboard-only operation, forced-colors behavior, 200–400% Windows Magnifier, and reduced-motion in implementation. State semantics and text must remain usable when motion/color are unavailable.
