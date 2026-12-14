import { deriveTitle } from './title';
import { selectRow } from './list-select';
import type { ListCtx } from './list-context';
import type { Note } from './store';

/**
 * One list item. In select mode it is a checkbox and its label; otherwise it
 * is the open button with star, archive or restore, and delete beside it.
 * `visible` is every row on screen, which the archive handler uses to pick the
 * neighbour that takes focus.
 */
export function buildRow(
  ctx: ListCtx,
  note: Note,
  visible: readonly Note[],
  selectedId: string | null,
): HTMLLIElement {
  const { store, state, live } = ctx;
  const title = deriveTitle(note.body);
  const li = document.createElement('li');
  if (state.selectMode) {
    li.append(...selectRow(ctx, note.id, title));
    if (note.id === selectedId) li.setAttribute('aria-current', 'true');
    return li;
  }
  li.className = 'notes-row';
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'notes-item';
  open.dataset.focus = `open:${note.id}`;
  open.textContent = title;
  open.title = title;
  if (note.id === selectedId) open.setAttribute('aria-current', 'true');
  open.addEventListener('click', () => store.select(note.id));
  const kind = state.view === 'notes' ? 'archive' : 'restore';
  const move = document.createElement('button');
  move.type = 'button';
  move.className = state.view === 'notes' ? 'notes-archive' : 'notes-restore';
  move.dataset.focus = `${kind}:${note.id}`;
  move.textContent = state.view === 'notes' ? 'Archive' : 'Restore';
  move.setAttribute(
    'aria-label',
    `${state.view === 'notes' ? 'Archive' : 'Restore'} "${title}"`,
  );
  move.addEventListener('click', () => {
    const i = visible.findIndex((v) => v.id === note.id);
    const neighbour = visible[i + 1] ?? visible[i - 1];
    state.pendingFocus = neighbour
      ? `${kind}:${neighbour.id}`
      : `view:${state.view}`;
    const archiving = state.view === 'notes';
    const before = store
      .getState()
      .notes.find((n) => n.id === note.id)?.archivedAt;
    store.setArchived(note.id, archiving);
    // A no-op change notifies nobody; drop focus intent so it can't leak.
    state.pendingFocus = undefined;
    const changed = store.getState().notes.find((n) => n.id === note.id);
    if (
      changed &&
      (before !== undefined) !== (changed.archivedAt !== undefined)
    ) {
      const count = store
        .getState()
        .notes.filter((n) => n.archivedAt !== undefined).length;
      live.textContent = '';
      live.textContent = `${archiving ? 'Archived' : 'Restored'} "${title}". Archived (${count}).`;
    }
  });
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'notes-delete';
  del.dataset.focus = `delete:${note.id}`;
  del.textContent = 'Delete';
  del.setAttribute('aria-label', `Delete "${title}"`);
  del.addEventListener('click', () => {
    if (window.confirm(`Delete "${title}"? This cannot be undone.`))
      store.remove(note.id);
  });
  const starred = note.starred === true;
  const star = document.createElement('button');
  star.type = 'button';
  star.className = 'notes-star';
  star.dataset.focus = `star:${note.id}`;
  star.setAttribute('aria-pressed', String(starred));
  star.setAttribute('aria-label', `Star "${title}"`);
  const glyph = document.createElement('span');
  glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = starred ? '★' : '☆';
  star.append(glyph);
  star.addEventListener('click', () => store.setStarred(note.id, !starred));
  li.append(star, open, move, del);
  return li;
}
