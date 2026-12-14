import { createActions } from './list-actions';
import { createListState } from './list-context';
import { createRenderer } from './list-render';
import { createBulkBar, createRootKeydown } from './list-select';
import { createSearchRegion } from './list-filter';
import { createToast } from './list-toast';
import type { ListCtx, NoteListOptions } from './list-context';
import type { NotesStore } from './store';

export { changedArchiveIds } from './list-archive';
export type { NoteListOptions } from './list-context';

let mountSeq = 0;

export function mountNoteList(
  root: HTMLElement,
  store: NotesStore,
  options: NoteListOptions = {},
): () => void {
  const alert = document.createElement('div');
  alert.setAttribute('role', 'alert');
  alert.className = 'notes-alert';
  alert.hidden = true;
  const notice = document.createElement('div');
  notice.setAttribute('role', 'status');
  notice.className = 'notes-notice';
  const live = document.createElement('div');
  live.className = 'notes-live sr-only';
  live.setAttribute('aria-live', 'polite');
  const listHost = document.createElement('div');
  listHost.className = 'notes-list-host';
  const statusHost = document.createElement('div');
  statusHost.setAttribute('role', 'status');
  statusHost.className = 'notes-search-status';
  const viewHost = document.createElement('div');
  viewHost.className = 'notes-view-row';

  const ctx: ListCtx = {
    root,
    store,
    options,
    state: createListState(),
    live,
    idPrefix: `notes-select-${++mountSeq}-`,
    render: () => render(),
    announce: (text) => {
      live.textContent = '';
      live.textContent = text;
    },
  };

  const toast = createToast(ctx, viewHost);
  const bar = createBulkBar(ctx, toast);
  const search = createSearchRegion(ctx);
  const actions = createActions(ctx, {
    notice,
    resetFilters: () => {
      search.clearQuery();
      search.clearTag();
    },
  });
  const render = createRenderer(ctx, {
    alert,
    viewHost,
    statusHost,
    listHost,
    actions,
    search,
    bar,
    toast,
  });

  const onRootKeydown = createRootKeydown(ctx);
  root.addEventListener('keydown', onRootKeydown);
  root.replaceChildren(
    alert,
    notice,
    live,
    actions.input,
    actions.host,
    viewHost,
    search.region,
    statusHost,
    bar.el,
    toast.el,
    listHost,
  );

  render();
  const unsubscribe = store.subscribe(render);
  return () => {
    toast.stop();
    root.removeEventListener('keydown', onRootKeydown);
    unsubscribe();
  };
}
