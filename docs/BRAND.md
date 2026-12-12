# Provenance brand

## Idea

Provenance means the record of where work came from. The mark is a serif **P** for the platform, plus a periwinkle check for a reviewed record. The check is an accent, not a grade. That matches the system rule: a signal is advisory, and a person reviews it.

## Files

| File | Use |
| --- | --- |
| `public/brand/provenance-mark.svg` | Rounded badge. Avatars, social images, dark headers. |
| `public/brand/provenance-mark-square.svg` | Full-bleed square. App icons and maskable icons. |
| `public/brand/provenance-logo.svg` | Horizontal lockup for light surfaces. |
| `public/brand/provenance-logo-inverse.svg` | Horizontal lockup for dark navy surfaces. |
| `app/icon.svg` | Favicon. Same mark as the badge. |
| `app/apple-icon.png` | 180 × 180 iOS home-screen icon. |
| `public/brand/icon-192.png`, `icon-512.png` | Manifest icons. |
| `app/opengraph-image.png` | 1200 × 630 link preview. |

The in-app mark lives in `lib/icons.tsx` as `Mark()`. It draws the glyph only, because the `.mark` container supplies the navy tile.

## Color

| Token | Hex | Use |
| --- | --- | --- |
| Institutional navy | `#1E3A5F` | Badge, primary buttons, headings on light |
| Deep navy | `#162F4C` | Hover |
| Periwinkle | `#93B7DD` | Check accent on navy |
| Ink | `#0F172A` | Wordmark on light |
| Muted | `#5B6878` | Tagline |
| Canvas | `#F8FAFC` | Page background |

## Rules

- Keep clear space around the mark equal to the height of the P bowl.
- Minimum size: 16 px for the badge, 20 px for the glyph inside the app.
- Use the badge on navy or photography. Use the inverse lockup on dark navy.
- Do not stretch, rotate, recolor the check, add a shadow, or set the wordmark in a sans-serif face.
- Do not put the mark inside another rounded box. The badge already has its radius.
