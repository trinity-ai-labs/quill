# Exporting and backing up

Your notes live in this browser only, so export them if you want a copy.

## One note

Open a note and choose **Export** above the editor. You get a Markdown file named after the note's first line. If the note has tags, they are written at the top of the file.

## All notes

Choose **Export all** in the list. You get a single `.zip` named `quill-notes-` and today's date, holding one Markdown file per note. Notes with the same title get a number added, such as "Ideas (2)". The button is disabled when there are no notes.

## Backup and restore

**Backup** saves a `.json` file of all notes, including stars, tags and archived state. **Restore** reads such a file back: new notes are added, and notes that are newer in the file replace the older ones here. Notes that are newer in your browser are left alone. Quill reports how many were added, updated and unchanged. A file that is not a Quill backup is refused and nothing changes.
