# markdown-it gotchas

Pitfalls of the preview renderer in `src/preview/index.ts` (tests in `src/preview/index.test.ts`).

- **Raw HTML is escaped, not rendered.** The instance is `new MarkdownIt('commonmark', { html: false, ... })`, so a note containing `<b>x</b>` shows the text `<b>x</b>`. Do not turn `html` on: the result is assigned to `previewEl.innerHTML` in `src/editor/index.ts`, which makes this escaping the only guard against script injection.
- **Dangerous link schemes are dropped by markdown-it itself.** Its link validation refuses schemes such as `javascript:`. Do not replace `validateLink` with something looser.
- **`linkify` is off.** A bare `https://example.com` stays plain text; only `[text](url)` links become anchors.
- **`typographer` is off.** Quotes and dashes are not rewritten, so what the user types is what the preview shows.
- **Tables and strikethrough are enabled on top of CommonMark** (`.enable(['table', 'strikethrough'])`), because the `commonmark` preset does not include them.
- **Every link opens in a new tab** with `rel="noopener noreferrer"`, set by the `link_open` rule override. A new link-producing rule needs the same attributes.
- **Do not feed other strings into the same `innerHTML` sink.** Titles, tags and messages are written with `textContent`; keep it that way.
