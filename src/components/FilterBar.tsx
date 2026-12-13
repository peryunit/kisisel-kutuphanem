import { useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/tr';
import type { BookFilterState, BookSortOption, LibraryViewMode, ReadingStatus } from '../types/book';

interface FilterBarProps {
  filters: BookFilterState;
  categories: string[];
  shelves: string[];
  publishers: string[];
  viewMode: LibraryViewMode;
  hasActiveFilters: boolean;
  onFiltersChange: (next: BookFilterState) => void;
  onViewModeChange: (mode: LibraryViewMode) => void;
  onClearFilters: () => void;
}

const VIEW_MODES: LibraryViewMode[] = ['shelf', 'grid', 'list', 'table'];
const STATUS_OPTIONS: ReadingStatus[] = ['to-read', 'reading', 'completed', 'abandoned'];
const SORT_OPTIONS: BookSortOption[] = [
  'newest',
  'title-asc',
  'title-desc',
  'author-asc',
  'author-desc',
  'year-desc',
  'year-asc',
  'pages-desc',
  'pages-asc',
  'rating-desc',
];

export function FilterBar({
  filters,
  categories,
  shelves,
  publishers,
  viewMode,
  hasActiveFilters,
  onFiltersChange,
  onViewModeChange,
  onClearFilters,
}: FilterBarProps) {
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement | null>(null);

  const activeFilterCount = [
    filters.readingStatus,
    filters.category,
    filters.shelf,
    filters.publisher,
  ].filter(Boolean).length;

  useEffect(() => {
    if (!isSortOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setIsSortOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSortOpen(false);
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSortOpen]);

  const showFilterRow = isFiltersOpen || activeFilterCount > 0;

  return (
    <section className="toolbar" aria-label={tr.toolbar.searchLabel}>
      <div className="toolbar-main-row">
        <div className="toolbar-search">
          <label className="sr-only" htmlFor="library-search">
            {tr.toolbar.searchLabel}
          </label>
          <svg
            className="toolbar-search-icon"
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            id="library-search"
            className="form-input toolbar-search-input"
            type="search"
            value={filters.query}
            onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
            placeholder={tr.toolbar.searchPlaceholder}
          />
        </div>

        <div className="toolbar-action-group">
          <button
            type="button"
            className={`btn btn-secondary btn-sm toolbar-action-btn ${
              showFilterRow ? 'is-pressed' : ''
            }`}
            aria-expanded={showFilterRow}
            onClick={() => setIsFiltersOpen((prev) => !prev)}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            <span>
              {tr.toolbar.filterButton}
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>

          <div className="sort-dropdown-wrap" ref={sortRef}>
            <button
              type="button"
              className={`btn btn-secondary btn-sm toolbar-action-btn ${
                filters.sortBy !== 'newest' ? 'is-pressed' : ''
              }`}
              aria-haspopup="menu"
              aria-expanded={isSortOpen}
              onClick={() => setIsSortOpen((prev) => !prev)}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="m3 16 4 4 4-4M7 20V4M21 8l-4-4-4 4M17 4v16" />
              </svg>
              <span>
                {tr.toolbar.sortButton}: {tr.toolbar.sortOptions[filters.sortBy]}
              </span>
            </button>

            {isSortOpen && (
              <div className="sort-menu" role="menu" aria-label={tr.toolbar.sortLabel}>
                {SORT_OPTIONS.map((optionKey) => {
                  const isActive = filters.sortBy === optionKey;
                  return (
                    <button
                      key={optionKey}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isActive}
                      className={`sort-menu-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => {
                        onFiltersChange({ ...filters, sortBy: optionKey });
                        setIsSortOpen(false);
                      }}
                    >
                      <span>{tr.toolbar.sortOptions[optionKey]}</span>
                      {isActive && <span aria-hidden="true">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="view-switcher" role="group" aria-label={tr.toolbar.viewModeLabel}>
            {VIEW_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                className={`view-switch-btn ${viewMode === mode ? 'is-active' : ''}`}
                aria-pressed={viewMode === mode}
                onClick={() => onViewModeChange(mode)}
              >
                {tr.toolbar.views[mode]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {showFilterRow && (
        <div className="toolbar-filters-row">
          <select
            id="filter-status"
            className="form-input toolbar-select"
            value={filters.readingStatus}
            onChange={(e) =>
              onFiltersChange({ ...filters, readingStatus: e.target.value as ReadingStatus | '' })
            }
            aria-label={tr.toolbar.statusFilterLabel}
          >
            <option value="">{tr.toolbar.allStatuses}</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {tr.readingStatus[status]}
              </option>
            ))}
          </select>

          <select
            id="filter-category"
            className="form-input toolbar-select"
            value={filters.category}
            onChange={(e) => onFiltersChange({ ...filters, category: e.target.value })}
            aria-label={tr.toolbar.categoryFilterLabel}
          >
            <option value="">{tr.toolbar.allCategories}</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            id="filter-shelf"
            className="form-input toolbar-select"
            value={filters.shelf}
            onChange={(e) => onFiltersChange({ ...filters, shelf: e.target.value })}
            aria-label={tr.toolbar.shelfFilterLabel}
          >
            <option value="">{tr.toolbar.allShelves}</option>
            {shelves.map((shelf) => (
              <option key={shelf} value={shelf}>
                {shelf}
              </option>
            ))}
          </select>

          <select
            id="filter-publisher"
            className="form-input toolbar-select"
            value={filters.publisher}
            onChange={(e) => onFiltersChange({ ...filters, publisher: e.target.value })}
            aria-label={tr.toolbar.publisherFilterLabel}
          >
            <option value="">{tr.toolbar.allPublishers}</option>
            {publishers.map((publisher) => (
              <option key={publisher} value={publisher}>
                {publisher}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClearFilters}>
              {tr.home.clearFilters}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
