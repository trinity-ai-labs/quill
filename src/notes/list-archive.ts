import type { Note, NotesStore } from './store';

export const plural = (n: number): string =>
  `${n} ${n === 1 ? 'note' : 'notes'}`;

/** How many notes are archived right now. */
export const archivedTotal = (store: NotesStore): number =>
  store.getState().notes.filter((n) => n.archivedAt !== undefined).length;

/**
 * The ids an archive change would actually move: in `ids` order, without
 * duplicates, keeping only notes that exist and are not already in the target
 * state.
 */
export function changedArchiveIds(
  notes: readonly Note[],
  ids: readonly string[],
  archived: boolean,
): string[] {
  const byId = new Map(notes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const note = byId.get(id);
    if (note && (note.archivedAt !== undefined) !== archived) out.push(id);
  }
  return out;
}
