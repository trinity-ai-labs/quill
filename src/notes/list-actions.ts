import { exportAllNotes } from './export';
import { exitSelect } from './list-select';
import type { ListCtx } from './list-context';
import type { ImportResult } from './store';

const RESULT_MESSAGES = {
  invalid:
    'Restore failed: this is not a valid Quill backup. Nothing was changed.',
  write: 'Restore failed: notes could not be saved. Nothing was changed.',
  unreadable:
    'Restore failed: the file could not be read. Nothing was changed.',
  flush:
    'Restore cancelled: your open note could not be saved first. Nothing was changed.',
  unexpected:
    'Restore failed unexpectedly. Check your notes before trying again.',
} as const;

function backupName(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `quill-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

export interface Actions {
  /** The hidden file input that Restore opens. */
  input: HTMLInputElement;
  host: HTMLElement;
  /** Rebuild the buttons; Export all is disabled while there are no notes. */
  update: (noteCount: number) => void;
}

interface Hooks {
  /** Where the outcome of a restore is written. */
  notice: HTMLElement;
  /** Clear the search box and tag filter. */
  resetFilters: () => void;
}

/** The New note, Export all, Backup and Restore buttons and the restore file input. */
export function createActions(ctx: ListCtx, hooks: Hooks): Actions {
  const { store, options, state } = ctx;
  const { notice } = hooks;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';
  input.hidden = true;
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    notice.textContent = '';
    try {
      let text: string;
      try {
        text = await file.text();
      } catch {
        notice.textContent = RESULT_MESSAGES.unreadable;
        return;
      }
      try {
        options.beforeRestore?.();
      } catch (error) {
        console.error('Restore aborted: pre-restore flush failed', error);
        notice.textContent = RESULT_MESSAGES.flush;
        return;
      }
      let result: ImportResult;
      try {
        result = store.importBackup(text);
      } catch (error) {
        console.error('Restore failed unexpectedly', error);
        notice.textContent = RESULT_MESSAGES.unexpected;
        return;
      }
      notice.textContent = result.ok
        ? `Restore complete: added ${result.added}, updated ${result.updated}, unchanged ${result.unchanged}.`
        : RESULT_MESSAGES[result.reason];
    } finally {
      input.value = '';
    }
  });

  function backup(): void {
    const blob = new Blob([store.exportBackup()], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupName();
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const host = document.createElement('div');
  function update(noteCount: number): void {
    const actions = document.createElement('div');
    actions.className = 'notes-actions';
    const action = (
      key: string,
      label: string,
      cls: string,
      onClick: () => void,
    ): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.dataset.focus = key;
      b.textContent = label;
      b.addEventListener('click', onClick);
      return b;
    };
    const exportAll = action('export', 'Export all', 'notes-export', () => {
      options?.beforeExport?.();
      exportAllNotes(store.getState().notes);
    });
    exportAll.setAttribute('aria-label', 'Export all notes as .zip');
    exportAll.disabled = noteCount === 0;
    actions.append(
      action('new', 'New note', 'notes-new', () => {
        hooks.resetFilters();
        exitSelect(state);
        state.view = 'notes';
        store.create();
      }),
      exportAll,
      action('backup', 'Backup', 'notes-secondary', backup),
      action('restore', 'Restore', 'notes-secondary', () => input.click()),
    );
    host.replaceChildren(actions);
  }
  return { input, host, update };
}
