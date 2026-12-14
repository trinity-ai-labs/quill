import { archivedTotal, changedArchiveIds, plural } from './list-archive';
import type { ListCtx, ListState } from './list-context';
import type { Toast } from './list-toast';

export function clearSelection(state: ListState): void {
  state.selected.clear();
  state.anchor = undefined;
}

export function exitSelect(state: ListState): void {
  state.selectMode = false;
  clearSelection(state);
}

function rangeTo(state: ListState, id: string): void {
  const { selected, visibleIds, anchor } = state;
  const from = anchor === undefined ? -1 : visibleIds.indexOf(anchor);
  const to = visibleIds.indexOf(id);
  if (from === -1 || to === -1) {
    if (selected.has(id)) selected.delete(id);
    else selected.add(id);
  } else {
    const rows = visibleIds.slice(Math.min(from, to), Math.max(from, to) + 1);
    for (const v of rows) selected.add(v);
  }
}

function acted(ctx: ListCtx, id: string): void {
  ctx.state.anchor = id;
  ctx.state.pendingFocus = `select:${id}`;
  ctx.render();
}

export interface BulkBar {
  el: HTMLElement;
  /** Show or hide the bar and bring its count and action up to date. */
  update: () => void;
}

/** The bulk action bar is built once; `update()` only refreshes and shows it. */
export function createBulkBar(ctx: ListCtx, toast: Toast): BulkBar {
  const { store, state } = ctx;
  const bar = document.createElement('div');
  bar.className = 'notes-bulk-bar';
  bar.hidden = true;
  const count = document.createElement('span');
  count.className = 'notes-bulk-count';
  count.setAttribute('aria-live', 'polite');
  const barButton = (key: string, label: string): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'notes-bulk-button';
    b.dataset.focus = key;
    b.textContent = label;
    return b;
  };
  const selectAll = barButton('bulk-select-all', 'Select all');
  const bulkAction = barButton('bulk-action', 'Archive');
  const cancel = barButton('bulk-cancel', 'Cancel');
  bar.append(count, selectAll, bulkAction, cancel);
  selectAll.addEventListener('click', () => {
    for (const id of state.visibleIds) state.selected.add(id);
    ctx.render();
  });
  cancel.addEventListener('click', () => {
    exitSelect(state);
    state.pendingFocus = 'select-mode';
    ctx.render();
  });
  bulkAction.addEventListener('click', () => {
    const archiving = state.view === 'notes';
    const ids = state.visibleIds.filter((id) => state.selected.has(id));
    const changed = changedArchiveIds(store.getState().notes, ids, archiving);
    if (changed.length > 0) {
      const moved = new Set(changed);
      const first = state.visibleIds.find((id) => !moved.has(id));
      state.pendingFocus = first ? `select:${first}` : 'bulk-cancel';
    }
    clearSelection(state);
    store.setArchivedMany(ids, archiving);
    // A batch that changes nothing notifies nobody: keep no focus intent and
    // re-render ourselves so the cleared selection shows.
    state.pendingFocus = undefined;
    if (changed.length === 0) {
      ctx.render();
      return;
    }
    ctx.announce(
      `${archiving ? 'Archived' : 'Restored'} ${plural(changed.length)}. Archived (${archivedTotal(store)}).`,
    );
    toast.show(changed, archiving);
  });
  const update = (): void => {
    bar.hidden = !state.selectMode;
    const counted = `${state.selected.size} selected`;
    if (count.textContent !== counted) count.textContent = counted;
    bulkAction.textContent = state.view === 'notes' ? 'Archive' : 'Restore';
    bulkAction.disabled = state.selected.size === 0;
  };
  return { el: bar, update };
}

/** Esc leaves select mode. The returned handler goes on the list's root. */
export function createRootKeydown(ctx: ListCtx): (e: KeyboardEvent) => void {
  return (e) => {
    // The search box and tag filter clear themselves on Esc first and call
    // preventDefault; they keep priority.
    if (!ctx.state.selectMode || e.key !== 'Escape' || e.defaultPrevented)
      return;
    exitSelect(ctx.state);
    ctx.state.pendingFocus = 'select-mode';
    ctx.render();
  };
}

export function selectRow(
  ctx: ListCtx,
  id: string,
  title: string,
): HTMLElement[] {
  const { state } = ctx;
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.className = 'notes-select';
  box.id = `${ctx.idPrefix}${id}`;
  box.dataset.focus = `select:${id}`;
  box.checked = state.selected.has(id);
  const label = document.createElement('label');
  label.className = 'notes-select-label';
  label.htmlFor = box.id;
  label.textContent = title;
  // Mouse, label click and native Space all arrive here as a click, after
  // the browser has flipped `checked`.
  box.addEventListener('click', (e) => {
    if (e.shiftKey && state.anchor !== undefined) rangeTo(state, id);
    else if (box.checked) state.selected.add(id);
    else state.selected.delete(id);
    acted(ctx, id);
  });
  // Shift+Space: take the range ourselves and stop the native toggle, which
  // would otherwise flip the focused row back.
  box.addEventListener('keydown', (e) => {
    if (e.key !== ' ' || !e.shiftKey) return;
    e.preventDefault();
    if (e.repeat) return;
    rangeTo(state, id);
    acted(ctx, id);
  });
  // A shift-press on a row extends the range, never the page's text
  // selection. Browsers differ on which press event starts the extension
  // (pointerdown, mousedown), and on whether it starts from the label or the
  // checkbox, so each is cancelled; the click still follows.
  const keepSelectionOff = (e: MouseEvent) => {
    if (e.shiftKey) e.preventDefault();
  };
  for (const el of [box, label] as HTMLElement[]) {
    el.addEventListener('pointerdown', keepSelectionOff);
    el.addEventListener('mousedown', keepSelectionOff);
  }
  label.addEventListener('click', (e) => {
    if (!e.shiftKey) return;
    // Handle the range here rather than relying on the browser to forward
    // the modifier to the checkbox's synthetic click.
    e.preventDefault();
    rangeTo(state, id);
    acted(ctx, id);
  });
  return [box, label];
}
