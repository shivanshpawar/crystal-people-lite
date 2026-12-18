# Crystal People — Final V2 Frontend Handoff

These are the approved brand assets and visual specifications for the Crystal People (Lite) hiring assignment. The project is light-mode only. No generic placeholder UI or unrelated template designs.

## Install in the existing Next.js project

This ZIP contains the design documentation and reference images only. Extract it into a temporary directory and merge its `docs/design/` directory into the existing repository. Obtain the actual production logo and icon files from the separate approved Crystal People Brand Assets package and place its web assets in `public/brand/`. Do not overwrite application source or the project's main README. The reference images are documentation-only. No Git staging, commits or pushes are included.

From the project root in PowerShell (replace the path with the extracted documentation ZIP directory):

```powershell
$Docs = "C:\path\to\extracted-docs"
New-Item -ItemType Directory -Force docs/design | Out-Null
Copy-Item -Path "$Docs/docs/design/*" -Destination docs/design -Recurse
```

## Sources of truth

1. Existing assignment, database contracts, permissions and approved functional scope.
2. [Crystal People Design System](Crystal-People-Design-System.md) for tokens, accessibility, typography, components, responsiveness and states.
3. Figma final V2 for layout and composition.
4. [UI-style-reference.webp](UI-style-reference.webp) for inspiration only: compact metric panels, restrained hierarchy, sidebar and charts. Do not reproduce a third-party UI exactly or import its branding, content or unrelated modules.

Figma canvas verified: five V2 screens and Crystal People local components. Use the following frame links:

- [Sign in](https://www.figma.com/design/xYAWrsZyUwFM8EhWRNQdhW/Crystal-People-Final-Design-V2?node-id=4-59)
- [Overview](https://www.figma.com/design/xYAWrsZyUwFM8EhWRNQdhW/Crystal-People-Final-Design-V2?node-id=4-110)
- [Employees](https://www.figma.com/design/xYAWrsZyUwFM8EhWRNQdhW/Crystal-People-Final-Design-V2?node-id=4-394)
- [Reviews](https://www.figma.com/design/xYAWrsZyUwFM8EhWRNQdhW/Crystal-People-Final-Design-V2?node-id=4-632)
- [Crystal Insights](https://www.figma.com/design/xYAWrsZyUwFM8EhWRNQdhW/Crystal-People-Final-Design-V2?node-id=4-793) (reference only)
- [Crystal People local components](https://www.figma.com/design/xYAWrsZyUwFM8EhWRNQdhW/Crystal-People-Final-Design-V2?node-id=4-2)

Figma values and names are illustrative, not live records. Use real database queries and the current user's permissions. Replace mock ratings, dates, employee names and counts with actual values. Do not implement draft/due-soon status, deadlines, recruitment, payroll, export actions or other unsupported features merely because they appear in a mockup. Employee views must be adapted to their authorized personal performance data.

## Web asset map

| Asset | Public URL | Use |
| --- | --- | --- |
| Primary lockup | `/brand/primary-black.svg` | Login and main identity on light surfaces |
| Horizontal lockup | `/brand/horizontal-black.svg` | Desktop sidebar or compact header |
| Standalone mark | `/brand/symbol-black.svg` | Compact navigation |
| White variants | `/brand/primary-white.svg`, `/brand/symbol-white.svg` | Black surfaces only; not a dark theme |
| Stacked logo / wordmark | `/brand/stacked-black.svg`, `/brand/wordmark-black.svg` | Optional supported layout contexts |
| Favicon | `/brand/favicon.ico`, `/brand/favicon.svg` | Browser tab; white Crystal People on black |
| Apple touch icon | `/brand/apple-touch-icon.png` | Apple device shortcut |
| App icons | `/brand/square-dark-192.png`, `/brand/square-dark-512.png` | Web app metadata |
| Maskable icons | `/brand/maskable-dark-192.png`, `/brand/maskable-dark-512.png` | Adaptive web launcher metadata |
| Manifest | `/brand/site.webmanifest` | Optional manifest; does not implement offline/PWA behavior |
| Social card | `/brand/share-card-1200.png` | Optional metadata preview |

SVGs are original approved vectors. Preserve aspect ratio; use the same artwork, never redraw it with generic icons or substitute fonts. PNG fallback exports are available in the separate brand assets package for select sizes.

## Next.js App Router metadata

Merge the following fields into the existing `metadata` export in `src/app/layout.tsx`; preserve the existing title, description and other metadata. Do not create duplicate metadata exports.

```tsx
icons: {
  icon: [
    { url: '/brand/favicon.ico', sizes: '16x16 32x32 48x48 64x64' },
    { url: '/brand/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
  ],
  apple: [{ url: '/brand/apple-touch-icon.png', sizes: '180x180' }],
},
manifest: '/brand/site.webmanifest',
```

If a default `src/app/favicon.ico` or file-based `icon.*` or `apple-icon.*` is still present, inspect it and reconcile it with the approved assets so it cannot override the metadata with a generic icon. Either use the approved file-based icon or the explicit metadata path consistently. The supplied manifest uses relative icon paths and assumes deployment at the site's root.

## Styling and implementation

- Merge `tokens.reference.css` into the existing Tailwind CSS 4 global stylesheet, preserving relevant existing CSS and avoiding duplicate imports. Keep `color-scheme: light`.
- Use Inter, black primary actions, white surfaces, #F7F8FA canvas, approved semantic colors, visible focus rings and shared control/card radii.
- Build reusable components against the existing auth and API contracts; no generic placeholder screens.
- Preserve Supabase Auth, Proxy cookie refresh, role checks, RLS, and all completed database/security tests.
- Only implement functionality supported by the current milestone; don't fake data or wire inert buttons.
- Respect keyboard navigation, accessible labels, loading/empty/error states and reduced motion. Check widths 375, 768, 1024 and 1440px.
- Inspect `AGENTS.md` and existing source before coding. The user handles all Git staging, commits and pushes.
- Run the existing lint, strict lint, typecheck, format check, build, database verification and auth verification; report actual results. This pack itself does not modify or test the application.

The visual specification is preserved. This handoff provides project placement instructions and the verified V2 frame links.
