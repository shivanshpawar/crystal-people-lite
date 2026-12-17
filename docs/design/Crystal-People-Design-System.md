# Crystal People — Design System v1.0

> Frontend design specification for the Crystal People hiring assignment. Use this document as the single source of truth for visual implementation. Light mode only.

## 1. Product identity

Crystal People is an internal employee performance management application for Crystal Group. Design for efficient everyday work, not a marketing landing page. The approved Crystal People identity uses three geometric crystal facets to communicate people, collaboration and organizational unity.

- Brand: Crystal People
- Logo: approved Crystal People artwork; do not generate a replacement or distort its proportions.
- Primary logo: black symbol with two-line CRYSTAL PEOPLE wordmark.
- Collapsed navigation: standalone Crystal People symbol.
- Favicon: white Crystal People symbol on black.
- Direction: premium, minimal, precise, enterprise SaaS.
- Use the existing brand assets from the separate Crystal People brand assets package; verify actual filenames before importing.
- This is a proposed assignment identity, not an officially approved corporate brand system.

## 2. Non-negotiable visual rules

- Light mode exclusively. Set `color-scheme: light`; do not implement a theme toggle, dark theme provider, dark variants or automatic system-theme switching.
- Use black for primary actions, white for surfaces and cool neutral gray for hierarchy.
- Reserve semantic colors for statuses, errors, charts and AI insights.
- No decorative gradients, glassmorphism, neon, excessive shadows, oversized cards or gratuitous animation.
- Favor consistent alignment, generous but efficient whitespace, and clear information hierarchy.
- Keep the assignment's actual functionality, permissions and data model authoritative. This document does not expand product scope.

## 3. Color foundations

| Token | HEX | Usage |
|---|---|---|
| brand | #0A0A0A | Crystal People logo, primary action |
| surface | #FFFFFF | Cards, sidebar, dialogs |
| background | #F7F8FA | Application canvas |
| muted | #F0F2F5 | Hover and selected surfaces |
| border | #DFE3E8 | Decorative borders and separators |
| input-border | #858D99 | Visible control boundaries |
| foreground | #0A0A0A | Headings and primary text |
| body | #343943 | Body text |
| muted-foreground | #5C6470 | Supporting text |
| primary-hover | #292C31 | Primary action hover |
| focus | #2454AC | Keyboard focus ring |
| disabled-bg | #F0F2F5 | Disabled controls |
| disabled-fg | #5C6470 | Disabled text |

### Semantic colors

| State | Text/icon | Background |
|---|---|---|
| Completed / success | #116648 | #E4F6ED |
| Pending / due soon | #875006 | #FFF2D5 |
| Overdue / error | #AC2534 | #FFEAED |
| In progress / information | #2454AC | #EAF1FF |
| AI suggestion | #67429B | #F3EDFF |
| Draft / neutral | #343943 | #F0F2F5 |

Always pair color with a label or icon. Map these visual states to the actual backend enum values; do not invent new business states. Decorative borders are not sufficient for identifying input boundaries. Target WCAG 2.2 AA: 4.5:1 normal text, 3:1 large text and meaningful non-text controls. Verify final rendered combinations.

## 4. Typography

Use Inter with system sans-serif fallback. Keep logo lettering as supplied artwork. Use tabular numerals for metrics and aligned numeric table columns.

| Role | Size / line height | Weight |
|---|---|---|
| Display (rare) | 40 / 48 px | 700 |
| Page title | 28 / 36 px | 700 |
| Section heading | 20 / 28 px | 600 |
| Card heading | 16 / 24 px | 600 |
| Body | 14 / 22 px | 400 |
| Button / label | 14 / 20 px | 600 |
| Caption | 12 / 18 px | 500 |
| Metric | 32 / 40 px | 700 |

Use sentence case for UI labels. Avoid uppercase except the supplied logo and occasional compact metadata. Use one H1 per page.

## 5. Spacing, shape and elevation

- Base unit: 4px. Scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px.
- Page padding: 32px desktop, 24px tablet, 16px mobile.
- Section gap: 24–32px; card gap: 16–24px; form field gap: 16px.
- Card padding: 24px desktop, 16px mobile.
- Radius: 6px small elements, 10px buttons/inputs, 16px cards, 24px dialogs, full radius badges/avatars.
- Borders: 1px solid neutral; input boundaries use input-border when needed.
- Cards: no shadow by default. Dropdowns: `0 4px 16px rgb(10 10 10 / 8%)`. Dialogs: `0 16px 48px rgb(10 10 10 / 12%)`.
- Modal overlay: black at 35% opacity; this is not a dark theme.

## 6. Application shell and responsive layout

Desktop: 240px white sidebar, 64px top bar, flexible frost-white content area. Sidebar has logo at top, role-appropriate navigation in middle and account controls at bottom. Use 72px collapsed sidebar only if useful. Active navigation: muted background, black text and icon, medium weight. No oversized navigation decoration.

Top bar: breadcrumb or current section, relevant utilities and profile menu. Page header: title, concise description and contextual primary action. Main content uses a 12-column grid with 24px gutters; dense data tables may occupy full width. Keep content max width around 1440px when appropriate.

| Width | Behavior |
|---|---|
| <640px | Mobile drawer, single column, 16px padding |
| 640–1023px | Tablet drawer or compact navigation, two-column cards when space permits |
| >=1024px | Persistent sidebar, multi-column dashboard |
| >=1280px | Full desktop density and 32px padding |

Tables may scroll horizontally inside their container, never force the entire page to overflow. Forms stack on mobile. Dialogs fit viewport with scrollable content. Touch controls should be at least 44px where practical.

## 7. Component specifications

| Component | Specification |
|---|---|
| Primary button | Black fill, white text, 44px height, 16px horizontal padding, 10px radius |
| Secondary button | White fill, neutral visible border, black text |
| Ghost button | Transparent, muted hover background |
| Destructive button | Error foreground/fill with appropriate contrast; confirmation for irreversible operations |
| Icon button | 40–44px target, accessible name, tooltip when needed |
| Input/select | White, 44px height, 12px padding, 10px radius, persistent label |
| Textarea | Minimum 112px height, vertical resize |
| Card | White, 1px border, 16px radius, 24px padding |
| Badge | Semantic text and tinted background, 12px type, compact pill |
| Avatar | 32/40/48px, neutral background and initials fallback |
| Table | White surface, 44–56px rows, 12–16px cell padding, subtle separators |
| Tabs | Text with active underline or restrained muted selection |
| Dialog | White, 24px radius, 480–640px typical width, focus trap |
| Toast | White surface, status icon, short message, dismiss control |
| Skeleton | Neutral blocks matching final layout, no distracting motion |

Every interactive component must define default, hover, focus-visible, active, disabled and loading states where applicable. Inputs also need invalid and read-only states. Use inline error messages connected with `aria-describedby`. Preserve entered values on recoverable errors. Loading buttons prevent duplicate submissions.

## 8. Icons and motion

Use Lucide-style outline icons consistently, preferably lucide-react if compatible with the existing project. Standard 20px, small 16px, stroke width 1.75–2px. Icons supplement labels rather than replacing ambiguous actions. Do not mix emoji with navigation icons.

Hover transition 120ms; general UI 160–200ms; dialog 240ms maximum. Respect prefers-reduced-motion. Avoid layout-shifting animations.

## 9. Screen design direction

### Authentication
Frost-white full-page canvas, centered white form panel (approximately 420px), Crystal People logo above form, clear title, labeled fields and one primary action. Show inline validation and authentication errors. Only include authentication options actually supported by the project.

### Dashboard
Page heading and concise context, summary metric cards, relevant performance/review activity and actionable items. Use meaningful real data, not invented metrics. Prioritize information according to the signed-in user's role. Use a responsive grid; avoid large decorative hero sections.

### Employee directory
Page header with authorized action, search and relevant filters, then a white table with employee identity, relevant metadata and status. Use row actions only where permissions allow. Include result count, pagination if supported, loading, empty and error states. On narrow screens prioritize identity and key actions.

### Employee details
Identity header with avatar and relevant metadata. Organize information into sections or tabs only if supported by assignment requirements. Keep performance history and review information readable, with clear dates and statuses. Avoid exposing unauthorized employee information.

### Performance reviews
Structured form with labeled sections, rating controls and feedback text areas according to the actual review schema. Show selected ratings explicitly, validation near fields and a clear submit action. Display draft/save controls only if implemented. Distinguish editable and submitted states. Confirm consequential submission if appropriate.

### AI insights
Use a restrained purple-tinted panel or badge, labeled AI-generated. Keep generated suggestions separate from human-entered feedback. Provide loading, unavailable and retry states. Never imply AI output is a verified employee assessment; human review remains necessary. Do not introduce additional AI functionality beyond the approved scope.

### Analytics (if in scope)
Use neutral charts with semantic highlights, clear legends, units and accessible summaries. Avoid decorative charts, misleading axes and fabricated data. Provide empty states when insufficient data exists.

## 10. Data and feedback patterns

- Loading: layout-matched skeletons for pages; spinner with text for mutations.
- Empty: concise explanation and relevant authorized next action; distinguish no data from no search results.
- Error: plain-language explanation, retry where safe, no raw stack traces.
- Success: brief toast or inline confirmation; do not rely on color alone.
- Destructive actions: explicit object name and consequence, cancel option, pending state.
- Search/filter: visible active filters and reset action; preserve state where practical.
- Accessibility: keyboard navigation, visible focus, semantic landmarks, properly labeled forms, dialog focus restoration and screen-reader announcements for asynchronous feedback.

## 11. Implementation tokens (Tailwind CSS 4)

Use the following as a reference for the existing global stylesheet. Merge with existing configuration rather than replacing unrelated styles. If the project uses a different Tailwind version, adapt syntax without changing token values.

```css
@import "tailwindcss";

:root {
  color-scheme: light;
  --cp-brand: #0A0A0A;
  --cp-background: #F7F8FA;
  --cp-surface: #FFFFFF;
  --cp-muted: #F0F2F5;
  --cp-border: #DFE3E8;
  --cp-input-border: #858D99;
  --cp-foreground: #0A0A0A;
  --cp-body: #343943;
  --cp-muted-foreground: #5C6470;
  --cp-primary-hover: #292C31;
  --cp-focus: #2454AC;
  --cp-success: #116648;
  --cp-success-bg: #E4F6ED;
  --cp-warning: #875006;
  --cp-warning-bg: #FFF2D5;
  --cp-error: #AC2534;
  --cp-error-bg: #FFEAED;
  --cp-info: #2454AC;
  --cp-info-bg: #EAF1FF;
  --cp-ai: #67429B;
  --cp-ai-bg: #F3EDFF;
}

@theme inline {
  --color-brand: var(--cp-brand);
  --color-background: var(--cp-background);
  --color-surface: var(--cp-surface);
  --color-muted: var(--cp-muted);
  --color-border: var(--cp-border);
  --color-input-border: var(--cp-input-border);
  --color-foreground: var(--cp-foreground);
  --color-body: var(--cp-body);
  --color-muted-foreground: var(--cp-muted-foreground);
  --color-primary-hover: var(--cp-primary-hover);
  --color-focus: var(--cp-focus);
  --color-success: var(--cp-success);
  --color-success-bg: var(--cp-success-bg);
  --color-warning: var(--cp-warning);
  --color-warning-bg: var(--cp-warning-bg);
  --color-error: var(--cp-error);
  --color-error-bg: var(--cp-error-bg);
  --color-info: var(--cp-info);
  --color-info-bg: var(--cp-info-bg);
  --color-ai: var(--cp-ai);
  --color-ai-bg: var(--cp-ai-bg);
  --radius-control: 10px;
  --radius-card: 16px;
  --radius-dialog: 24px;
}

body {
  background: var(--cp-background);
  color: var(--cp-body);
  font-family: Inter, ui-sans-serif, system-ui, sans-serif;
  font-size: 14px;
  line-height: 1.57;
}
:focus-visible {
  outline: 2px solid var(--cp-focus);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

Example primary button utilities: `inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60`.

## 12. Instructions for the primary development chat / Codex

Treat this document as the approved visual specification. Inspect the current repository and assignment before implementation. Preserve the existing stack, routing, authentication, authorization, database contracts and completed work. Use reusable components and semantic design tokens; avoid duplicated styling and unnecessary dependencies. Import the approved Crystal People assets. Implement light mode only. Do not invent screens, roles, fields or features not required by the assignment. Prioritize functional completeness and responsive quality over ornamental polish. Do not create Git commits or push changes; the user handles Git commits manually. Report modified files, tests, remaining issues and any deviations from this specification.

## 13. Acceptance checklist

- [ ] Approved Crystal People logo and favicon appear correctly.
- [ ] Light mode remains consistent regardless of OS preference; no theme toggle.
- [ ] All pages use shared tokens, typography and spacing.
- [ ] Navigation and actions match actual permissions and requirements.
- [ ] Forms, tables, dialogs and feedback states are consistent.
- [ ] Keyboard navigation and focus are visible; semantic colors have text labels.
- [ ] Check contrast in rendered UI, including disabled and hover states where applicable.
- [ ] Test at 375, 768, 1024 and 1440px widths.
- [ ] No page-level horizontal overflow, clipped content or overlapping controls.
- [ ] AI suggestions are clearly identified and do not masquerade as verified facts.
- [ ] Existing lint, typecheck, build and relevant tests pass.
- [ ] No unauthorized Git commits or pushes.

## 14. Scope and decisions

This specification carries forward the previously selected Crystal People palette, Inter typography and component dimensions, removing dark mode entirely. Input border, focus treatment, responsive breakpoints, motion and interaction details are proposed implementation defaults. Screen descriptions are conditional on the actual assignment scope. This is a design specification, not a rendered or tested application; final visual and accessibility verification must happen during implementation.
