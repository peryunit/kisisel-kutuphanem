import type { Book, ReadingEntry, ReadingEntryKind } from '../types/book';

export function calculateReadingProgress(book: Pick<Book, 'currentPage' | 'pageCount' | 'readingStatus'>): number | null {
  if (book.readingStatus === 'completed') {
    return 100;
  }
  if (!book.pageCount || book.pageCount <= 0) {
    return null;
  }
  const current = book.currentPage ?? 0;
  if (current <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((current / book.pageCount) * 100));
}

export function countCompletedBooksForYear(books: Book[], year: number): number {
  const prefix = `${year}-`;
  return books.filter((book) => {
    if (book.readingStatus !== 'completed') return false;
    const referenceDate = book.endDate || book.updatedAt || book.createdAt;
    return referenceDate.startsWith(prefix);
  }).length;
}

export interface EntryFilterOptions {
  query: string;
  kind: ReadingEntryKind | '';
  category: string;
  onlyFavorites: boolean;
}

export function filterReadingEntries(
  entries: ReadingEntry[],
  booksById: Map<string, Book>,
  options: EntryFilterOptions
): ReadingEntry[] {
  const query = options.query.trim().toLocaleLowerCase('tr-TR');

  return entries.filter((entry) => {
    if (options.kind && entry.kind !== options.kind) {
      return false;
    }
    if (options.category && entry.category !== options.category) {
      return false;
    }
    if (options.onlyFavorites && !entry.isFavorite) {
      return false;
    }
    if (!query) {
      return true;
    }

    const book = booksById.get(entry.bookId);
    const fields = [
      entry.content,
      entry.thought,
      entry.category,
      book?.title,
      book?.author,
    ];
    return fields.some(
      (field) => typeof field === 'string' && field.toLocaleLowerCase('tr-TR').includes(query)
    );
  });
}
