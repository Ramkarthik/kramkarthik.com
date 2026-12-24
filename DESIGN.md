# Design System

A light reading site: a magazine serif for the text, monospace for the small details, quiet gray headings and colorful link underlines. Minimal chrome; the text does the work.

All tokens live in `public/css/style.css` (`:root`). Components use the tokens, never raw colors. The site is light-only (`color-scheme: light`).

## Typography

Two families, each with a fixed job:

| Role | Family |
| --- | --- |
| Reading text, titles, headings, summaries | **Newsreader** (`--serif`), a variable font with optical sizes, so headlines get display shapes and body text gets sturdier text shapes |
| Header/nav, dates, the meta line, tags, footer, code, small links | **IBM Plex Mono** (`--mono`) |

```html
<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300..700;1,6..72,300..700&family=IBM+Plex+Mono:ital,wght@0,400;0,500;0,600;1,400&display=swap" rel="stylesheet">
```

- **Body**: `clamp(1.125rem → 1.25rem)` (18–20px), weight 420, line-height `1.7` (`1.65` on mobile)
- **Measure**: `--measure: 40rem` (~65–70 characters per line)
- **H1**: `2.4em`, weight 400, gray (`--heading`). Post titles use ink and weight 500
- **H2**: `1.65em`, weight 400, gray. These are the large, light section headings
- **H3**: `1.1em`, weight 600, ink
- **Mono details**: `--fs-mono-small` (`0.75em`), `--muted`. Add class `.mono` to set any element in mono
- Lists use `–` markers. Dates are ISO (`2026-03-06`) or fixed-width (`Mar 06`) in mono, so columns line up

## Color

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#f8f6f6` | background |
| `--paper-sunk` | `#efecec` | code, callouts |
| `--ink` | `#1f1e1e` | titles, bold |
| `--text` | `#2a2828` | body |
| `--heading` | `#6a6767` | h1/h2 |
| `--muted` | `#5f5b5b` | meta, quotes, summaries |
| `--rule` | `#e2dfdf` | hairlines |
| `--rule-strong` | `#a3a0a0` | `<hr>` |
| `--yellow` | `#f2c14e` | link underline |
| `--green` | `#4fb477` | link underline |
| `--blue` | `#4b9ce2` | link underline |

## Links

Link text stays the body color, with a **3px underline** offset `0.34em`. `skip-ink` breaks the underline around descenders. Underline colors rotate yellow → green → blue:

- In Markdown/MDX posts, a rehype plugin in `astro.config.mjs` adds `lc-0/1/2` classes so the rotation runs through the whole article
- Elsewhere, `a:nth-of-type()` rotates within each block
- Hover adds a 22% tint of the underline color behind the text

Navigation-style links (nav, lists, footer, meta) are not underlined until hover, when they get the same colored underline.

## Layout

- **Header**: `~/ramkarthik` (home) on the left and lowercase `blog projects lists about` on the right; the active page is underlined
- **Meta lines** (`.meta`): items separated by `/` added in CSS, so a line never starts with a separator
- **Post**: title, then one meta line (`date / category / garden stage / N min read`), then the body, a centered `<hr>` (65% width), tags, reply links, and newer/older links
- **Archive** (`/blog`): gray year headings with `Mon DD  Title` rows. Category pages show ISO dates
- **Home**: short hero (name, a few lines of intro, "more about me →", and x/email/rss links with small icons), then the latest post as a lead story (meta line, large title, summary, "read the post →") between hairlines, the next 8 posts as dated rows, projects as a compact two-column grid, and a centered "follow along" line
- **About**: the full intro, the projects list, and the writing philosophy with the Aaron Swartz quote and the digital-garden stages
- **Code**: light Prism theme (`public/css/prism.css`) on `--paper-sunk` with a hairline border
- **Footer**: copyright, `rss x top ↑`

## Principles

1. Serif for reading, mono for details; hierarchy comes from size, weight and gray
2. Generous line spacing and a ~65-character measure
3. Color only in link underlines
4. Light paper background everywhere, no gradients, shadows or animations
