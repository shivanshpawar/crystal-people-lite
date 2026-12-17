# Crystal People — Brand Asset Guide
Open [Crystal-People-brand-preview.png](Crystal-People-brand-preview.png) for the export preview. The original concept and production assets are supplied separately in the approved Crystal People brand assets package. The emblem and lettering have been redrawn as vectors. Small differences in curves and spacing are intentional. No font installation is needed.

## Choose a file
- Use logos/primary-black.svg on light surfaces and primary-white.svg on dark surfaces. Both are transparent. The on-black and on-white variants include backgrounds.
- Use horizontal for wide navigation bars, stacked for centered layouts, and symbols for compact navigation. Wordmark files contain lettering only.
- Favicons have wider gaps between facets for small displays. Each ICO includes 16, 32, 48 and 64 px.
- Use rounded app icons for mockups, square icons where the platform adds its own corners and maskable icons for adaptive web launchers.
- The social share card measures 1200 × 630 px. PNG suffixes give the width in pixels.
- Preserve aspect ratio. Core colors are #0A0A0A and #FFFFFF.

## Web
Copy web/brand to public/brand. For a site hosted at the root, add the following links to your HTML head or use the equivalent framework metadata. If your app already has a manifest, merge the icon entries and adjust their paths.
```html
<link rel="icon" href="/brand/favicon.ico" sizes="16x16 32x32 48x48 64x64">
<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">
<link rel="manifest" href="/brand/site.webmanifest">
```
The sample manifest assumes a root deployment. Adjust start_url if your site uses a subdirectory.
