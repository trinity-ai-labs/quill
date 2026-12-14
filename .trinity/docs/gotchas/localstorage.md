# localStorage gotchas

Pitfalls of browser storage in `src/notes/store.ts`, `src/shared/theme.ts` and `index.html`.

## Keys

| Key | Holds | Written by |
| --- | --- | --- |
| `quill:v1` | JSON array of notes | `src/notes/store.ts` |
| `quill:v1:selected` | id of the open note | `src/notes/store.ts` |
| `quill:v1:backup:<timestamp>` | raw copy of damaged data | `backupDamaged` in the store |
| `quill:theme` | `light` or `dark` (absent means system) | `src/shared/theme.ts` |

## Pitfalls

- **Storage may be missing.** Reading `window.localStorage` can throw (private modes, blocked cookies). The store falls back to `null` storage, shows "Storage is unavailable. Notes are not being saved.", skips the write and sets `writeError` to `'unavailable'`. The theme code wraps every access in `try`/`catch` and still applies the choice for the page view.
- **Quota errors.** `persist()` catches a failed `setItem`; `isQuota` recognises `QuotaExceededError`, the Firefox name and codes 22 and 1014, and sets `writeError` to `quota` ("Storage is full. Recent changes are not being saved."). The in-memory notes stay correct but are not saved.
- **Bad JSON.** If `quill:v1` does not parse, is not an array, or holds invalid entries, the store copies the raw text to a `quill:v1:backup:<time>` key, keeps the valid notes and starts from those. If the backup write itself fails, writes are blocked (only in this case) so the damaged data is not overwritten.
- **Old data is normalised.** `normalise` fills missing `tags` and drops bad `starred` and `archivedAt` values, so older saved notes load.
- **Cross-tab `storage` events.** Another tab's write reloads the notes. If this tab has an unsaved edit (`pending`) to the open note, its body is kept and only starred, archived and tags are taken from the other tab. A `null` key (storage cleared) also reloads (`store.ts:229`). Events are ignored when the key is neither `quill:v1` nor `null` or another storage area fired them.
- **The theme is read before the app runs.** The inline script in `index.html` reads `quill:theme` and sets `data-theme` before any CSS paints, to avoid a flash. Keep its key and values in step with `THEME_STORAGE_KEY` in `src/shared/theme.ts`; `src/shared/prepaint.test.ts` covers it.
