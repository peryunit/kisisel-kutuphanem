export interface ShelfLocation {
  id: string;
  room: string;
  bookcase: string;
  shelfName: string;
  note?: string;
  createdAt: string;
}

export interface ShelfLocationInput {
  room: string;
  bookcase: string;
  shelfName: string;
  note?: string;
}

export interface BookCopy {
  id: string;
  shelfId?: string;
  shelfLabel?: string;
  edition?: string;
  note?: string;
}

export type ReadingStatus = 'to-read' | 'reading' | 'completed' | 'abandoned';

export interface Book {
  id: string;
  title: string;
  author: string;
  publisher?: string;
  publishYear?: number;
  pageCount?: number;
  isbn?: string;
  shelf?: string;
  shelfId?: string;
  category?: string;
  tags?: string[];
  coverUrl?: string;
  edition?: string;
  copies?: BookCopy[];
  description?: string;
  readingStatus?: ReadingStatus;
  currentPage?: number;
  startDate?: string;
  endDate?: string;
  rating?: number;
  review?: string;
  coverTone: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BookFormInput {
  title: string;
  author: string;
  publisher?: string;
  publishYear?: number;
  pageCount?: number;
  isbn?: string;
  shelf?: string;
  shelfId?: string;
  category?: string;
  tags?: string[];
  coverUrl?: string;
  edition?: string;
  copies?: BookCopy[];
  description?: string;
  readingStatus?: ReadingStatus;
}

export interface BookReadingUpdate {
  readingStatus?: ReadingStatus;
  currentPage?: number;
  startDate?: string;
  endDate?: string;
  rating?: number;
  review?: string;
}

export type ReadingEntryKind = 'note' | 'quote';

export interface ReadingEntry {
  id: string;
  bookId: string;
  kind: ReadingEntryKind;
  content: string;
  pageNumber?: number;
  category?: string;
  thought?: string;
  isFavorite: boolean;
  createdAt: string;
}

export interface ReadingEntryInput {
  bookId: string;
  kind: ReadingEntryKind;
  content: string;
  pageNumber?: number;
  category?: string;
  thought?: string;
  isFavorite?: boolean;
}

export interface ReadingGoal {
  year: number;
  targetBooks: number;
}

export interface CatalogSearchResult {
  source: 'openlibrary' | 'googlebooks';
  title: string;
  author: string;
  publisher?: string;
  publishYear?: number;
  pageCount?: number;
  isbn?: string;
  category?: string;
  coverUrl?: string;
  description?: string;
}

export type ThemeMode = 'light' | 'dark';

export type AppTab = 'library' | 'reading' | 'shelves';

export type LibraryViewMode = 'shelf' | 'grid' | 'list' | 'table';

export type BookSortOption =
  | 'newest'
  | 'title-asc'
  | 'title-desc'
  | 'author-asc'
  | 'author-desc'
  | 'year-desc'
  | 'year-asc'
  | 'pages-desc'
  | 'pages-asc'
  | 'rating-desc';

export interface BookFilterState {
  query: string;
  category: string;
  shelf: string;
  publisher: string;
  readingStatus: ReadingStatus | '';
  sortBy: BookSortOption;
}
