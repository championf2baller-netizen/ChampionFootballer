# Woodford Bourne Pro font files

These files are loaded in `src/app/layout.tsx` via `next/font/local`
(`localFont`). Do **not** edit `src/app/globals.css` to load them — the
loading lives in `layout.tsx`.

## Weights loaded (design tokens, audit 2026-12-07)

| File | Weight |
|---|---|
| `WoodfordBournePro-Light.woff2` | 300 |
| `WoodfordBournePro-Regular.woff2` | 400 |
| `WoodfordBournePro-Medium.woff2` | 500 |
| `WoodfordBournePro-SemiBold.woff2` | 600 |
| `WoodfordBournePro-Bold.woff2` | 700 |
| `WoodfordBournePro-Black.woff2` | 900 |

Every weight used anywhere in the code must have a file in this list.
If you use a weight with no file, the browser synthesises (fake-bolds) it
and the site will not match the Flutter app, which bundles the real TTFs.

## Other files in this folder

- `Thin` (100), `ExtraLight` (200), `Ultra` and all `*Italic` files exist
  on disk but are **not** loaded — no code uses them. Do not add them to
  `layout.tsx` unless a design actually needs them.
- The Flutter app uses TTF conversions of the same 6 weights
  (`assets/fonts/` in the Flutter project).

## Rules

- Use numeric weights only (`300`, `400`, `500`, `600`, `700`, `900`).
  Never use the string `'semibold'` — it is not valid CSS and is ignored.
  Never use `450` / `550` — no files exist for them.
- Keep the file names exactly as listed above; `layout.tsx` references
  them by path.
