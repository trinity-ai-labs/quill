import type { NotesStore } from './store';

export interface NoteListOptions {
  beforeExport?: () => void;
  beforeRestore?: () => void;
}

/**
 * The list's mutable state. Select mode and its selection live only here,
 * never in storage. Every module reads and writes the one object in place.
 */
export interface ListState {
  query: string;
  activeTag: string;
  view: 'notes' | 'archived';
  pendingFocus: string | undefined;
  selectMode: boolean;
  selected: Set<string>;
  anchor: string | undefined;
  visibleIds: string[];
}

/** What every list module shares: the host, the store, the state, and re-render. */
export interface ListCtx {
  root: HTMLElement;
  store: NotesStore;
  options: NoteListOptions;
  state: ListState;
  live: HTMLElement;
  /** Prefix that keeps this mount's checkbox ids unique on the page. */
  idPrefix: string;
  render: () => void;
  announce: (text: string) => void;
}

export function createListState(): ListState {
  return {
    query: '',
    activeTag: '',
    view: 'notes',
    pendingFocus: undefined,
    selectMode: false,
    selected: new Set<string>(),
    anchor: undefined,
    visibleIds: [],
  };
}

export const STORAGE_MESSAGES = {
  quota: 'Storage is full. Recent changes are not being saved.',
  unavailable: 'Storage is unavailable. Notes are not being saved.',
} as const;
