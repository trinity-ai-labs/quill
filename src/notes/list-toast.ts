import { archivedTotal, changedArchiveIds, plural } from './list-archive';
import type { ListCtx } from './list-context';

const TOAST_MS = 5000;

export interface Toast {
  el: HTMLElement;
  show: (ids: string[], archived: boolean) => void;
  stop: () => void;
}

/**
 * The toast is visual only (not a live region): every batch is announced
 * once, through `live`. It is built once and survives every render.
 * `viewHost` is where focus falls back to when Undo changes nothing.
 */
export function createToast(ctx: ListCtx, viewHost: HTMLElement): Toast {
  const { store, state } = ctx;
  const toast = document.createElement('div');
  toast.className = 'notes-toast';
  toast.hidden = true;
  const toastText = document.createElement('span');
  toastText.className = 'notes-toast-text';
  const undo = document.createElement('button');
  undo.type = 'button';
  undo.className = 'notes-toast-undo';
  undo.dataset.focus = 'toast-undo';
  undo.textContent = 'Undo';
  let toastIds: string[] = [];
  let toastArchived = true;
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  function stopTimer(): void {
    if (toastTimer !== undefined) clearTimeout(toastTimer);
    toastTimer = undefined;
  }
  function startTimer(): void {
    stopTimer();
    toastTimer = setTimeout(hideToast, TOAST_MS);
  }
  function hideToast(): void {
    stopTimer();
    toast.hidden = true;
  }
  function showToast(ids: string[], archived: boolean): void {
    toastIds = ids;
    toastArchived = archived;
    toastText.textContent = `${plural(ids.length)} ${archived ? 'archived' : 'restored'}`;
    if (toast.firstChild !== toastText) toast.replaceChildren(toastText, undo);
    toast.hidden = false;
    startTimer();
  }
  toast.addEventListener('focusin', stopTimer);
  toast.addEventListener('focusout', (e) => {
    const next = e.relatedTarget;
    if (toast.hidden || (next instanceof Node && toast.contains(next))) return;
    startTimer();
  });
  undo.addEventListener('click', () => {
    const archived = !toastArchived;
    const eff = changedArchiveIds(store.getState().notes, toastIds, archived);
    if (eff.length > 0) state.pendingFocus = `view:${state.view}`;
    store.setArchivedMany(toastIds, archived);
    state.pendingFocus = undefined;
    const hadFocus = toast.contains(document.activeElement);
    hideToast();
    if (eff.length > 0) {
      ctx.announce(
        `Undid ${toastArchived ? 'archive' : 'restore'} of ${plural(eff.length)}. Archived (${archivedTotal(store)}).`,
      );
    } else if (hadFocus) {
      // Nothing changed, so nothing re-rendered: don't leave focus inside the
      // now-hidden toast.
      viewHost
        .querySelector<HTMLElement>(`[data-focus="view:${state.view}"]`)
        ?.focus();
    }
  });
  return { el: toast, show: showToast, stop: stopTimer };
}
