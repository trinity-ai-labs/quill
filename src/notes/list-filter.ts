import { matchesQuery } from './search';
import { sameTag } from './tags';
import type { ListCtx } from './list-context';
import type { Note } from './store';

/** The distinct tags of `viewNotes`, sorted without regard to case. */
export function collectTags(viewNotes: readonly Note[]): string[] {
  const tags: string[] = [];
  for (const n of viewNotes)
    for (const t of n.tags) if (!tags.some((x) => sameTag(x, t))) tags.push(t);
  tags.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  return tags;
}

/** The notes that match the search text and the active tag. */
export function filterVisible(
  viewNotes: readonly Note[],
  query: string,
  activeTag: string,
): Note[] {
  return viewNotes.filter(
    (n) =>
      matchesQuery(n.body, query) &&
      (activeTag === '' || n.tags.some((t) => sameTag(t, activeTag))),
  );
}

/** Why the filter left nothing on screen. */
export function noMatchMessage(query: string, activeTag: string): string {
  const q = query.trim();
  return activeTag === ''
    ? `No notes match "${q}"`
    : q === ''
      ? `No notes tagged "${activeTag}"`
      : `No notes tagged "${activeTag}" match "${q}"`;
}

export interface SearchRegion {
  region: HTMLElement;
  /** The tag filter row, whose controls take focus restoration. */
  filterRow: HTMLElement;
  clearQuery: () => void;
  clearTag: () => void;
  /**
   * Bring the search box and tag filter in line with `viewNotes`, and return
   * the notes that pass the current search and tag.
   */
  apply: (notes: readonly Note[], viewNotes: readonly Note[]) => Note[];
}

export function createSearchRegion(ctx: ListCtx): SearchRegion {
  const { state } = ctx;
  const searchRegion = document.createElement('div');
  searchRegion.className = 'notes-search';
  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'notes-search-input';
  searchInput.setAttribute('aria-label', 'Search notes');
  searchInput.placeholder = 'Search notes';
  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'notes-search-clear';
  clearBtn.textContent = 'Clear search';
  clearBtn.hidden = true;
  const filterRow = document.createElement('div');
  filterRow.className = 'notes-tag-filter';
  const tagId = 'notes-tag-select';
  const tagLabel = document.createElement('label');
  tagLabel.htmlFor = tagId;
  tagLabel.className = 'notes-tag-label';
  tagLabel.textContent = 'Filter by tag';
  const tagSelect = document.createElement('select');
  tagSelect.id = tagId;
  tagSelect.className = 'notes-tag-select';
  tagSelect.dataset.focus = 'tag-filter';
  const tagClear = document.createElement('button');
  tagClear.type = 'button';
  tagClear.className = 'notes-tag-clear';
  tagClear.textContent = 'Clear tag filter';
  tagClear.hidden = true;
  filterRow.append(tagLabel, tagSelect, tagClear);
  searchRegion.append(searchInput, clearBtn, filterRow);
  function clearTag(): void {
    state.activeTag = '';
    tagSelect.value = '';
  }
  function clearQuery(): void {
    state.query = '';
    searchInput.value = '';
  }
  tagSelect.addEventListener('change', () => {
    state.activeTag = tagSelect.value;
    ctx.render();
  });
  tagSelect.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || state.activeTag === '') return;
    e.preventDefault();
    clearTag();
    ctx.render();
  });
  tagClear.addEventListener('click', () => {
    clearTag();
    ctx.render();
    tagSelect.focus();
  });
  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    ctx.render();
  });
  searchInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || state.query === '') return;
    e.preventDefault();
    clearQuery();
    ctx.render();
  });
  clearBtn.addEventListener('click', () => {
    clearQuery();
    ctx.render();
    searchInput.focus();
  });

  function apply(notes: readonly Note[], viewNotes: readonly Note[]): Note[] {
    if (notes.length === 0 && state.query !== '') clearQuery();
    searchRegion.hidden = viewNotes.length === 0;
    clearBtn.hidden = state.query === '';
    const tags = collectTags(viewNotes);
    if (state.activeTag !== '')
      state.activeTag = tags.find((t) => sameTag(t, state.activeTag)) ?? '';
    const allOpt = document.createElement('option');
    allOpt.value = '';
    allOpt.textContent = 'All tags';
    tagSelect.replaceChildren(
      allOpt,
      ...tags.map((t) => {
        const o = document.createElement('option');
        o.value = t;
        o.textContent = t;
        return o;
      }),
    );
    tagSelect.value = state.activeTag;
    filterRow.hidden = tags.length === 0;
    tagClear.hidden = state.activeTag === '';
    return filterVisible(viewNotes, state.query, state.activeTag);
  }
  return { region: searchRegion, filterRow, clearQuery, clearTag, apply };
}
