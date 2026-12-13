import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { BookCollection } from './components/BookCollection';
import { BookDetailModal } from './components/BookDetailModal';
import { BookFormModal } from './components/BookFormModal';
import { BookshelfView } from './components/BookshelfView';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { EmptyLibrary } from './components/EmptyLibrary';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { ReadingView } from './components/ReadingView';
import { ShelvesView } from './components/ShelvesView';
import { tr } from './i18n/tr';
import {
  deleteBookInCloud,
  deleteEntryInCloud,
  deleteShelfInCloud,
  fetchCloudLibrary,
  getActiveSession,
  onCloudAuthChange,
  uploadLocalLibraryToCloud,
  upsertBookInCloud,
  upsertEntryInCloud,
  upsertGoalInCloud,
  upsertShelfInCloud,
} from './services/cloudService';
import {
  applyBookReadingUpdate,
  createBookRecord,
  createReadingEntryRecord,
  createShelfRecord,
  formatShelfLabel,
  loadBooks,
  loadReadingEntries,
  loadReadingGoal,
  loadShelves,
  loadTheme,
  loadViewMode,
  saveBooks,
  saveReadingEntries,
  saveReadingGoal,
  saveShelves,
  saveTheme,
  saveViewMode,
  updateBookRecord,
} from './services/storage';
import type {
  AppTab,
  Book,
  BookFilterState,
  BookFormInput,
  BookReadingUpdate,
  LibraryViewMode,
  ReadingEntry,
  ReadingEntryInput,
  ReadingGoal,
  ShelfLocation,
  ShelfLocationInput,
  ThemeMode,
} from './types/book';
import { extractUniqueValues, filterAndSortBooks } from './utils/bookFilters';
import type { LibraryBackupPayload } from './utils/exportData';

const INITIAL_FILTERS: BookFilterState = {
  query: '',
  category: '',
  shelf: '',
  publisher: '',
  readingStatus: '',
  sortBy: 'newest',
};

export function App() {
  const [initialLoad] = useState(() => loadBooks());
  const [books, setBooks] = useState<Book[]>(initialLoad.books);
  const [shelves, setShelves] = useState<ShelfLocation[]>(() => loadShelves());
  const [entries, setEntries] = useState<ReadingEntry[]>(() => loadReadingEntries());
  const [readingGoal, setReadingGoal] = useState<ReadingGoal>(() => loadReadingGoal());
  const [storageWarning, setStorageWarning] = useState<boolean>(initialLoad.hasError);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);

  const [cloudUserId, setCloudUserId] = useState<string | null>(null);
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('library');
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [viewMode, setViewMode] = useState<LibraryViewMode>(() => loadViewMode());
  const [filters, setFilters] = useState<BookFilterState>(INITIAL_FILTERS);

  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [detailBookId, setDetailBookId] = useState<string | null>(null);
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);

  const syncFromCloudForUser = useCallback(async (userId: string) => {
    const res = await fetchCloudLibrary(userId);
    if (res.error) {
      setCloudNotice(`Bulut verileri alınamadı: ${res.error}`);
      return;
    }
    if (!res.data) return;

    setCloudNotice(null);
    setBooks(res.data.books);
    saveBooks(res.data.books);
    setShelves(res.data.shelves);
    saveShelves(res.data.shelves);
    setEntries(res.data.entries);
    saveReadingEntries(res.data.entries);
    if (res.data.readingGoal) {
      setReadingGoal(res.data.readingGoal);
      saveReadingGoal(res.data.readingGoal);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    void getActiveSession().then((session) => {
      if (!mounted || !session?.user) return;
      setCloudUserId(session.user.id);
      setCloudUserEmail(session.user.email ?? null);
      void syncFromCloudForUser(session.user.id);
    });

    const unsubscribe = onCloudAuthChange((_event, user) => {
      if (!mounted) return;
      if (user) {
        setCloudUserId(user.id);
        setCloudUserEmail(user.email ?? null);
        void syncFromCloudForUser(user.id);
      } else {
        setCloudUserId(null);
        setCloudUserEmail(null);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [syncFromCloudForUser]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveViewMode(viewMode);
  }, [viewMode]);

  const categories = useMemo(() => extractUniqueValues(books, 'category'), [books]);
  const publishers = useMemo(() => extractUniqueValues(books, 'publisher'), [books]);

  const shelfOptions = useMemo(() => {
    const combined = new Set<string>(extractUniqueValues(books, 'shelf'));
    for (const shelf of shelves) {
      combined.add(formatShelfLabel(shelf));
    }
    return Array.from(combined).sort((a, b) => a.localeCompare(b, 'tr-TR'));
  }, [books, shelves]);

  const entryCountsByBook = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of entries) {
      counts.set(entry.bookId, (counts.get(entry.bookId) ?? 0) + 1);
    }
    return counts;
  }, [entries]);

  const detailBook = useMemo(
    () => (detailBookId ? books.find((item) => item.id === detailBookId) ?? null : null),
    [books, detailBookId]
  );

  const detailBookEntries = useMemo(
    () => (detailBookId ? entries.filter((entry) => entry.bookId === detailBookId) : []),
    [entries, detailBookId]
  );

  const effectiveFilters = useMemo<BookFilterState>(
    () => ({
      ...filters,
      category: filters.category && categories.includes(filters.category) ? filters.category : '',
      shelf: filters.shelf && shelfOptions.includes(filters.shelf) ? filters.shelf : '',
      publisher:
        filters.publisher && publishers.includes(filters.publisher) ? filters.publisher : '',
    }),
    [filters, categories, shelfOptions, publishers]
  );

  const filteredBooks = useMemo(
    () => filterAndSortBooks(books, effectiveFilters),
    [books, effectiveFilters]
  );

  const hasActiveFilters = Boolean(
    effectiveFilters.query.trim() ||
      effectiveFilters.readingStatus ||
      effectiveFilters.category ||
      effectiveFilters.shelf ||
      effectiveFilters.publisher ||
      effectiveFilters.sortBy !== 'newest'
  );

  const persistBooks = (nextBooks: Book[]) => {
    setBooks(nextBooks);
    if (!saveBooks(nextBooks)) {
      setStorageWarning(true);
    }
  };

  const persistShelves = (nextShelves: ShelfLocation[]) => {
    setShelves(nextShelves);
    if (!saveShelves(nextShelves)) {
      setStorageWarning(true);
    }
  };

  const persistEntries = (nextEntries: ReadingEntry[]) => {
    setEntries(nextEntries);
    if (!saveReadingEntries(nextEntries)) {
      setStorageWarning(true);
    }
  };

  const runCloudTask = (promise: Promise<string | null>) => {
    void promise.then((error) => {
      if (error) {
        setCloudNotice(`Bulut eşitleme uyarısı: ${error}`);
      }
    });
  };

  const handleOpenCreate = () => {
    setEditingBook(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (book: Book) => {
    setEditingBook(book);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingBook(null);
  };

  const handleSubmitBook = (input: BookFormInput) => {
    if (editingBook) {
      let updatedBook: Book | null = null;
      const updated = books.map((book) => {
        if (book.id !== editingBook.id) return book;
        updatedBook = updateBookRecord(book, input);
        return updatedBook;
      });
      persistBooks(updated);
      if (cloudUserId && updatedBook) {
        runCloudTask(upsertBookInCloud(cloudUserId, updatedBook));
      }
    } else {
      const created = createBookRecord(input);
      persistBooks([created, ...books]);
      if (cloudUserId) {
        runCloudTask(upsertBookInCloud(cloudUserId, created));
      }
    }
  };

  const handleConfirmDelete = (bookId: string) => {
    persistBooks(books.filter((book) => book.id !== bookId));
    persistEntries(entries.filter((entry) => entry.bookId !== bookId));
    if (detailBookId === bookId) {
      setDetailBookId(null);
    }
    setDeletingBook(null);
    if (cloudUserId) {
      runCloudTask(deleteBookInCloud(cloudUserId, bookId));
    }
  };

  const handleSaveReading = (bookId: string, update: BookReadingUpdate) => {
    let changedBook: Book | null = null;
    const updated = books.map((book) => {
      if (book.id !== bookId) return book;
      changedBook = applyBookReadingUpdate(book, update);
      return changedBook;
    });
    persistBooks(updated);
    if (cloudUserId && changedBook) {
      runCloudTask(upsertBookInCloud(cloudUserId, changedBook));
    }
  };

  const handleAddEntry = (input: ReadingEntryInput) => {
    const created = createReadingEntryRecord(input);
    persistEntries([created, ...entries]);
    if (cloudUserId) {
      runCloudTask(upsertEntryInCloud(cloudUserId, created));
    }
  };

  const handleToggleFavoriteEntry = (entryId: string) => {
    let changedEntry: ReadingEntry | null = null;
    const next = entries.map((entry) => {
      if (entry.id !== entryId) return entry;
      changedEntry = { ...entry, isFavorite: !entry.isFavorite };
      return changedEntry;
    });
    persistEntries(next);
    if (cloudUserId && changedEntry) {
      runCloudTask(upsertEntryInCloud(cloudUserId, changedEntry));
    }
  };

  const handleDeleteEntry = (entryId: string) => {
    const target = entries.find((entry) => entry.id === entryId);
    persistEntries(entries.filter((entry) => entry.id !== entryId));
    if (cloudUserId && target) {
      runCloudTask(deleteEntryInCloud(cloudUserId, target));
    }
  };

  const handleUpdateGoal = (nextGoal: ReadingGoal) => {
    setReadingGoal(nextGoal);
    if (!saveReadingGoal(nextGoal)) {
      setStorageWarning(true);
    }
    if (cloudUserId) {
      runCloudTask(upsertGoalInCloud(cloudUserId, nextGoal));
    }
  };

  const handleAddShelf = (input: ShelfLocationInput) => {
    const created = createShelfRecord(input);
    persistShelves([...shelves, created]);
    if (cloudUserId) {
      runCloudTask(upsertShelfInCloud(cloudUserId, created));
    }
  };

  const handleDeleteShelf = (shelfId: string) => {
    persistShelves(shelves.filter((item) => item.id !== shelfId));
    if (cloudUserId) {
      runCloudTask(deleteShelfInCloud(cloudUserId, shelfId));
    }
  };

  const handleSelectShelfFilter = (shelfLabel: string) => {
    setFilters({ ...INITIAL_FILTERS, shelf: shelfLabel });
    setActiveTab('library');
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleUploadLocalToCloud = async () => {
    if (!cloudUserId) return;
    const err = await uploadLocalLibraryToCloud(cloudUserId, {
      books,
      shelves,
      entries,
      readingGoal,
    });
    if (err) {
      setCloudNotice(`Buluta aktarma hatası: ${err}`);
    } else {
      setCloudNotice(null);
    }
  };

  const handleImportBackup = (payload: LibraryBackupPayload) => {
    persistBooks(payload.books);
    persistShelves(payload.shelves);
    persistEntries(payload.entries);
    setReadingGoal(payload.readingGoal);
    saveReadingGoal(payload.readingGoal);
  };

  const countBadgeText =
    filteredBooks.length === books.length
      ? tr.home.totalBooksLabel(books.length)
      : tr.home.filteredBooksLabel(filteredBooks.length, books.length);

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        theme={theme}
        totalBooks={books.length}
        totalEntries={entries.length}
        totalShelves={shelves.length}
        cloudUserEmail={cloudUserEmail}
        onSelectTab={setActiveTab}
        onOpenAccount={() => setIsAccountOpen(true)}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onOpenAddBook={handleOpenCreate}
      />

      <main className="main-content">
        {storageWarning && (
          <div className="status-banner" role="status">
            {tr.home.storageErrorBanner}
          </div>
        )}

        {cloudNotice && (
          <div className="status-banner" role="status">
            {cloudNotice}
          </div>
        )}

        {activeTab === 'shelves' && (
          <ShelvesView
            shelves={shelves}
            books={books}
            onAddShelf={handleAddShelf}
            onDeleteShelf={handleDeleteShelf}
            onSelectShelfFilter={handleSelectShelfFilter}
          />
        )}

        {activeTab === 'reading' && (
          <ReadingView
            books={books}
            entries={entries}
            goal={readingGoal}
            onUpdateGoal={handleUpdateGoal}
            onOpenBookDetail={(book) => setDetailBookId(book.id)}
            onToggleFavoriteEntry={handleToggleFavoriteEntry}
            onDeleteEntry={handleDeleteEntry}
          />
        )}

        {activeTab === 'library' && (
          <>
            <section className="library-hero">
              <div>
                <h1 className="library-heading">{tr.home.heading}</h1>
                <p className="library-subtitle">{tr.home.subtitle}</p>
              </div>
              <span className="book-count-pill">{countBadgeText}</span>
            </section>

            {books.length === 0 ? (
              viewMode === 'shelf' ? (
                <BookshelfView
                  books={[]}
                  shelves={shelves}
                  entryCountsByBook={entryCountsByBook}
                  onAddBook={handleOpenCreate}
                  onOpenDetail={(book) => setDetailBookId(book.id)}
                  onEdit={handleOpenEdit}
                  onDelete={setDeletingBook}
                />
              ) : (
                <EmptyLibrary onAddBook={handleOpenCreate} />
              )
            ) : (
              <>
                <FilterBar
                  filters={effectiveFilters}
                  categories={categories}
                  shelves={shelfOptions}
                  publishers={publishers}
                  viewMode={viewMode}
                  hasActiveFilters={hasActiveFilters}
                  onFiltersChange={setFilters}
                  onViewModeChange={setViewMode}
                  onClearFilters={handleClearFilters}
                />

                {filteredBooks.length === 0 ? (
                  <section className="empty-state" aria-label={tr.home.noResultsTitle}>
                    <h2 className="empty-title">{tr.home.noResultsTitle}</h2>
                    <p className="empty-description">{tr.home.noResultsDescription}</p>
                    <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
                      {tr.home.clearFilters}
                    </button>
                  </section>
                ) : viewMode === 'shelf' ? (
                  <BookshelfView
                    books={filteredBooks}
                    shelves={shelves}
                    entryCountsByBook={entryCountsByBook}
                    initialSelectedShelf={effectiveFilters.shelf || null}
                    onAddBook={handleOpenCreate}
                    onOpenDetail={(book) => setDetailBookId(book.id)}
                    onEdit={handleOpenEdit}
                    onDelete={setDeletingBook}
                  />
                ) : (
                  <BookCollection
                    books={filteredBooks}
                    entryCountsByBook={entryCountsByBook}
                    viewMode={viewMode}
                    onOpenDetail={(book) => setDetailBookId(book.id)}
                    onEdit={handleOpenEdit}
                    onDelete={setDeletingBook}
                  />
                )}
              </>
            )}
          </>
        )}
      </main>

      <AccountModal
        isOpen={isAccountOpen}
        cloudUserEmail={cloudUserEmail}
        books={books}
        shelves={shelves}
        entries={entries}
        readingGoal={readingGoal}
        onClose={() => setIsAccountOpen(false)}
        onSyncFromCloud={() =>
          cloudUserId ? syncFromCloudForUser(cloudUserId) : Promise.resolve()
        }
        onUploadLocalToCloud={handleUploadLocalToCloud}
        onImportBackup={handleImportBackup}
      />

      <BookFormModal
        isOpen={isFormOpen}
        editingBook={editingBook}
        shelves={shelves}
        cloudUserId={cloudUserId}
        onClose={handleCloseForm}
        onGoToShelves={() => {
          handleCloseForm();
          setActiveTab('shelves');
        }}
        onSubmit={handleSubmitBook}
      />

      <BookDetailModal
        book={detailBook}
        entries={detailBookEntries}
        onClose={() => setDetailBookId(null)}
        onSaveReading={handleSaveReading}
        onAddEntry={handleAddEntry}
        onToggleFavoriteEntry={handleToggleFavoriteEntry}
        onDeleteEntry={handleDeleteEntry}
      />

      <ConfirmDeleteModal
        book={deletingBook}
        onCancel={() => setDeletingBook(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default App;
