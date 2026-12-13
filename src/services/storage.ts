import type {
  Book,
  BookCopy,
  BookFormInput,
  BookReadingUpdate,
  LibraryViewMode,
  ReadingEntry,
  ReadingEntryInput,
  ReadingGoal,
  ShelfLocation,
  ShelfLocationInput,
  ThemeMode,
} from '../types/book';

const BOOKS_STORAGE_KEY = 'kisisel-kutuphanem:books:v1';
const SHELVES_STORAGE_KEY = 'kisisel-kutuphanem:shelves:v1';
const ENTRIES_STORAGE_KEY = 'kisisel-kutuphanem:entries:v1';
const GOAL_STORAGE_KEY = 'kisisel-kutuphanem:reading-goal:v1';
const THEME_STORAGE_KEY = 'kisisel-kutuphanem:theme:v1';
const VIEW_MODE_STORAGE_KEY = 'kisisel-kutuphanem:view-mode:v1';

const COVER_TONES = [
  '#8c3b2b',
  '#2f5d50',
  '#354f6b',
  '#7a5230',
  '#5a4269',
  '#8b6331',
  '#2c5b63',
];

function pickCoverTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return COVER_TONES[hash % COVER_TONES.length];
}

export function createEntityId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function formatShelfLabel(shelf: Pick<ShelfLocation, 'room' | 'bookcase' | 'shelfName'>): string {
  return [shelf.room.trim(), shelf.bookcase.trim(), shelf.shelfName.trim()]
    .filter(Boolean)
    .join(' · ');
}

function normalizeCopies(copies?: BookCopy[]): BookCopy[] | undefined {
  if (!copies || copies.length === 0) return undefined;
  const cleaned = copies.map((copy) => ({
    id: copy.id || createEntityId('copy'),
    shelfId: copy.shelfId || undefined,
    shelfLabel: copy.shelfLabel?.trim() || undefined,
    edition: copy.edition?.trim() || undefined,
    note: copy.note?.trim() || undefined,
  }));
  return cleaned.length > 0 ? cleaned : undefined;
}

function normalizeFormFields(input: BookFormInput) {
  const tags = input.tags
    ?.map((tag) => tag.trim())
    .filter((tag, index, arr) => Boolean(tag) && arr.indexOf(tag) === index);

  return {
    title: input.title.trim(),
    author: input.author.trim(),
    publisher: input.publisher?.trim() || undefined,
    publishYear: input.publishYear,
    pageCount: input.pageCount,
    isbn: input.isbn?.trim() || undefined,
    shelf: input.shelf?.trim() || undefined,
    shelfId: input.shelfId || undefined,
    category: input.category?.trim() || undefined,
    tags: tags && tags.length > 0 ? tags : undefined,
    coverUrl: input.coverUrl?.trim() || undefined,
    edition: input.edition?.trim() || undefined,
    copies: normalizeCopies(input.copies),
    description: input.description?.trim() || undefined,
    readingStatus: input.readingStatus || undefined,
  };
}

export function createBookRecord(input: BookFormInput): Book {
  const fields = normalizeFormFields(input);
  return {
    id: createEntityId('book'),
    ...fields,
    coverTone: pickCoverTone(`${fields.title}:${fields.author}`),
    createdAt: new Date().toISOString(),
  };
}

export function updateBookRecord(existing: Book, input: BookFormInput): Book {
  const fields = normalizeFormFields(input);
  return {
    ...existing,
    ...fields,
    coverTone: pickCoverTone(`${fields.title}:${fields.author}`),
    updatedAt: new Date().toISOString(),
  };
}

export function applyBookReadingUpdate(existing: Book, update: BookReadingUpdate): Book {
  let nextPage = update.currentPage;
  if (update.readingStatus === 'completed' && existing.pageCount && nextPage === undefined) {
    nextPage = existing.pageCount;
  }

  return {
    ...existing,
    readingStatus: update.readingStatus || undefined,
    currentPage: nextPage,
    startDate: update.startDate?.trim() || undefined,
    endDate: update.endDate?.trim() || undefined,
    rating: update.rating && update.rating >= 1 && update.rating <= 5 ? update.rating : undefined,
    review: update.review?.trim() || undefined,
    updatedAt: new Date().toISOString(),
  };
}

export function createShelfRecord(input: ShelfLocationInput): ShelfLocation {
  return {
    id: createEntityId('shelf'),
    room: input.room.trim(),
    bookcase: input.bookcase.trim(),
    shelfName: input.shelfName.trim(),
    note: input.note?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
}

export function createReadingEntryRecord(input: ReadingEntryInput): ReadingEntry {
  return {
    id: createEntityId('entry'),
    bookId: input.bookId,
    kind: input.kind,
    content: input.content.trim(),
    pageNumber: input.pageNumber,
    category: input.category?.trim() || undefined,
    thought: input.thought?.trim() || undefined,
    isFavorite: Boolean(input.isFavorite),
    createdAt: new Date().toISOString(),
  };
}

export function loadBooks(): { books: Book[]; hasError: boolean } {
  try {
    const raw = window.localStorage.getItem(BOOKS_STORAGE_KEY);
    if (!raw) {
      return { books: [], hasError: false };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { books: [], hasError: true };
    }
    const validBooks = parsed.filter(
      (item): item is Book =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Book).id === 'string' &&
        typeof (item as Book).title === 'string' &&
        typeof (item as Book).author === 'string'
    );
    return { books: validBooks, hasError: false };
  } catch {
    return { books: [], hasError: true };
  }
}

export function saveBooks(books: Book[]): boolean {
  try {
    window.localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(books));
    return true;
  } catch {
    return false;
  }
}

export function loadShelves(): ShelfLocation[] {
  try {
    const raw = window.localStorage.getItem(SHELVES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ShelfLocation =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ShelfLocation).id === 'string' &&
        typeof (item as ShelfLocation).room === 'string' &&
        typeof (item as ShelfLocation).bookcase === 'string' &&
        typeof (item as ShelfLocation).shelfName === 'string'
    );
  } catch {
    return [];
  }
}

export function saveShelves(shelves: ShelfLocation[]): boolean {
  try {
    window.localStorage.setItem(SHELVES_STORAGE_KEY, JSON.stringify(shelves));
    return true;
  } catch {
    return false;
  }
}

export function loadReadingEntries(): ReadingEntry[] {
  try {
    const raw = window.localStorage.getItem(ENTRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ReadingEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ReadingEntry).id === 'string' &&
        typeof (item as ReadingEntry).bookId === 'string' &&
        typeof (item as ReadingEntry).content === 'string'
    );
  } catch {
    return [];
  }
}

export function saveReadingEntries(entries: ReadingEntry[]): boolean {
  try {
    window.localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function loadReadingGoal(): ReadingGoal {
  const currentYear = new Date().getFullYear();
  try {
    const raw = window.localStorage.getItem(GOAL_STORAGE_KEY);
    if (!raw) return { year: currentYear, targetBooks: 12 };
    const parsed = JSON.parse(raw) as Partial<ReadingGoal>;
    if (
      typeof parsed?.year === 'number' &&
      typeof parsed?.targetBooks === 'number' &&
      parsed.targetBooks >= 1
    ) {
      return { year: parsed.year, targetBooks: parsed.targetBooks };
    }
  } catch {
    // Fallback to default reading goal
  }
  return { year: currentYear, targetBooks: 12 };
}

export function saveReadingGoal(goal: ReadingGoal): boolean {
  try {
    window.localStorage.setItem(GOAL_STORAGE_KEY, JSON.stringify(goal));
    return true;
  } catch {
    return false;
  }
}

export function loadTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // Ignore storage read errors and fall back to default light theme.
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Theme persistence is non-critical; ignore storage failures.
  }
}

export function loadViewMode(): LibraryViewMode {
  try {
    const stored = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (stored === 'shelf' || stored === 'grid' || stored === 'list' || stored === 'table') {
      return stored;
    }
  } catch {
    // Fall back to default visual bookshelf view.
  }
  return 'shelf';
}

export function saveViewMode(viewMode: LibraryViewMode): void {
  try {
    window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
  } catch {
    // View mode persistence is non-critical.
  }
}
