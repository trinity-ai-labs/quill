# fflate gotchas

Pitfalls of the zip export in `src/notes/export.ts` (tests in `src/notes/export.test.ts`).

- **`zipSync` wants bytes.** Each note is converted with `strToU8` (UTF-8) before it goes in the archive, so non-ASCII text is fine; passing a string would not be.
- **File names come from the note's first line.** `noteFilename` strips `/ \ : * ? " < > |` and control characters, collapses whitespace, trims trailing dots and spaces, and cuts to 80 characters. An empty result becomes `Untitled.md`.
- **Names must be unique.** Two notes with one title would overwrite each other in the zip's record. `uniqueFilenames` compares case-insensitively and adds ` (2)`, ` (3)` and so on.
- **Tags become YAML front matter.** A note with tags is written as `---\ntags:\n  - "tag"\n---\n` followed by the body; `escapeYamlTag` escapes quotes, backslashes and control characters. A note with no tags is exported as its body alone.
- **Timestamps are not fixed.** `zipSync` stamps entries with the current time, so the bytes of two exports of the same notes can differ when the timestamps differ. Do not compare zips by hash.
- **The zip name uses the local date**: `quill-notes-YYYY-MM-DD.zip`.
- **Downloads go through a Blob URL.** `downloadBlob` creates an object URL, clicks a hidden `<a download>`, then calls `URL.revokeObjectURL`. happy-dom does not really download anything, so `src/notes/export.test.ts` stubs the whole `URL` global with `vi.stubGlobal('URL', { createObjectURL, revokeObjectURL })` (`export.test.ts:102`) and checks the calls.
- **`bytes as BlobPart`** in `exportAllNotes` is a cast to satisfy the Blob typing for `Uint8Array`; keep it when refactoring.
