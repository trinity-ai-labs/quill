import { STORAGE_MESSAGES, type ListCtx } from './list-context';
import { noMatchMessage, type SearchRegion } from './list-filter';
import { buildRow } from './list-row';
import { clearSelection, exitSelect, type BulkBar } from './list-select';
import type { Actions } from './list-actions';
import type { Toast } from './list-toast';
import type { Note } from './store';

export interface RenderParts {
  alert: HTMLElement;
  viewHost: HTMLElement;
  statusHost: HTMLElement;
  listHost: HTMLElement;
  actions: Actions;
  search: SearchRegion;
  bar: BulkBar;
  toast: Toast;
}

/** The notes of the current view: archived ones newest-archived first. */
function notesInView(notes: readonly Note[], view: 'notes' | 'archived') {
  return view === 'notes'
    ? notes.filter((n) => n.archivedAt === undefined)
    : notes
        .filter((n) => n.archivedAt !== undefined)
        .sort(
          (a, b) =>
            (b.archivedAt ?? 0) - (a.archivedAt ?? 0) ||
            b.updatedAt - a.updatedAt,
        );
}

/** The Notes / Archived toggle and the Select button. */
function renderViewHost(
  ctx: ListCtx,
  viewHost: HTMLElement,
  archivedCount: number,
  viewNoteCount: number,
): void {
  const { state } = ctx;
  const group = document.createElement('div');
  group.className = 'notes-views';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Note views');
  const toggle = (key: 'notes' | 'archived', label: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'notes-view';
    b.dataset.focus = `view:${key}`;
    b.textContent = label;
    b.setAttribute('aria-pressed', String(state.view === key));
    b.addEventListener('click', () => {
      state.view = key;
      clearSelection(state);
      ctx.render();
    });
    return b;
  };
  group.append(
    toggle('notes', 'Notes'),
    toggle('archived', `Archived (${archivedCount})`),
  );
  const selectToggle = document.createElement('button');
  selectToggle.type = 'button';
  selectToggle.className = 'notes-select-toggle';
  selectToggle.dataset.focus = 'select-mode';
  selectToggle.textContent = 'Select';
  selectToggle.setAttribute('aria-pressed', String(state.selectMode));
  // While on, it stays usable as the way out even if the view empties.
  selectToggle.disabled = viewNoteCount === 0 && !state.selectMode;
  selectToggle.addEventListener('click', () => {
    if (state.selectMode) {
      exitSelect(state);
      state.pendingFocus = 'select-mode';
    } else state.selectMode = true;
    ctx.render();
  });
  viewHost.replaceChildren(group, selectToggle);
}

/** Build `render()`, which redraws the whole list from the store and state. */
export function createRenderer(ctx: ListCtx, parts: RenderParts): () => void {
  const { root, store, state } = ctx;
  const { alert, viewHost, statusHost, listHost, actions, search, bar, toast } =
    parts;

  return function render(): void {
    const active = document.activeElement;
    const activeKey =
      active instanceof HTMLElement && root.contains(active)
        ? active.dataset.focus
        : undefined;
    const focusKey = state.pendingFocus ?? activeKey;
    state.pendingFocus = undefined;
    const { notes, selectedId, writeError } = store.getState();

    actions.update(notes.length);

    const message = writeError ? STORAGE_MESSAGES[writeError] : '';
    if (alert.textContent !== message) alert.textContent = message;
    alert.hidden = message === '';

    const archivedCount = notes.filter(
      (n) => n.archivedAt !== undefined,
    ).length;
    const viewNotes = notesInView(notes, state.view);
    renderViewHost(ctx, viewHost, archivedCount, viewNotes.length);

    const visible = search.apply(notes, viewNotes);
    // The selection is always a subset of the rows on screen.
    state.visibleIds = visible.map((n) => n.id);
    const shown = new Set(state.visibleIds);
    for (const id of state.selected)
      if (!shown.has(id)) state.selected.delete(id);
    if (state.anchor !== undefined && !shown.has(state.anchor))
      state.anchor = undefined;
    bar.update();
    const frag = document.createDocumentFragment();

    if (viewNotes.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'notes-empty';
      empty.textContent =
        state.view === 'archived'
          ? 'No archived notes.'
          : 'No notes yet. Create one to get started.';
      frag.append(empty);
    } else if (visible.length === 0) {
      const none = document.createElement('p');
      none.className = 'notes-no-match';
      none.textContent = noMatchMessage(state.query, state.activeTag);
      statusHost.replaceChildren(none);
    } else {
      const ul = document.createElement('ul');
      ul.className = 'notes-list';
      for (const note of visible)
        ul.append(buildRow(ctx, note, visible, selectedId));
      frag.append(ul);
    }

    if (visible.length > 0 && state.query.trim() !== '') {
      const n = visible.length;
      const msg = `${n} ${n === 1 ? 'note matches' : 'notes match'} "${state.query.trim()}"`;
      // Skip an identical rewrite so screen readers don't re-announce it.
      if (statusHost.textContent !== msg) statusHost.textContent = msg;
    } else if (visible.length > 0 || viewNotes.length === 0) {
      statusHost.replaceChildren();
    }
    listHost.replaceChildren(frag);
    if (focusKey) {
      const all = [
        ...actions.host.querySelectorAll<HTMLElement>('[data-focus]'),
        ...viewHost.querySelectorAll<HTMLElement>('[data-focus]'),
        ...search.filterRow.querySelectorAll<HTMLElement>('[data-focus]'),
        ...bar.el.querySelectorAll<HTMLElement>('[data-focus]'),
        ...toast.el.querySelectorAll<HTMLElement>('[data-focus]'),
        ...listHost.querySelectorAll<HTMLElement>('[data-focus]'),
      ];
      // A control that is now disabled can't hold focus, so it counts as gone.
      (
        all.find(
          (el) =>
            el.dataset.focus === focusKey &&
            !(el instanceof HTMLButtonElement && el.disabled),
        ) ?? actions.host.querySelector<HTMLElement>('[data-focus="new"]')
      )?.focus();
    }
  };
}
