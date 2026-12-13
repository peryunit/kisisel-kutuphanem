import type { Book, BookFilterState } from '../types/book';

function normalizeTurkish(value: string): string {
  return value.trim().toLocaleLowerCase('tr-TR');
}

export function extractUniqueValues(
  books: Book[],
  field: 'shelf' | 'publisher' | 'category'
): string[] {
  const unique = new Set<string>();
  for (const book of books) {
    const raw = book[field]?.trim();
    if (raw) {
      unique.add(raw);
    }
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b, 'tr-TR'));
}

export function filterAndSortBooks(books: Book[], filters: BookFilterState): Book[] {
  const normalizedQuery = normalizeTurkish(filters.query);

  const filtered = books.filter((book) => {
    if (filters.readingStatus && book.readingStatus !== filters.readingStatus) {
      return false;
    }
    if (filters.category && book.category !== filters.category) {
      return false;
    }
    if (filters.shelf && book.shelf !== filters.shelf) {
      const hasMatchingCopy = book.copies?.some((copy) => copy.shelfLabel === filters.shelf);
      if (!hasMatchingCopy) {
        return false;
      }
    }
    if (filters.publisher && book.publisher !== filters.publisher) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }

    const searchableFields = [
      book.title,
      book.author,
      book.publisher,
      book.isbn,
      book.shelf,
      book.category,
      book.edition,
      book.description,
      ...(book.tags ?? []),
    ];

    return searchableFields.some(
      (field) => typeof field === 'string' && normalizeTurkish(field).includes(normalizedQuery)
    );
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sortBy) {
      case 'title-asc':
        return a.title.localeCompare(b.title, 'tr-TR');
      case 'title-desc':
        return b.title.localeCompare(a.title, 'tr-TR');
      case 'author-asc': {
        const authorCmp = a.author.localeCompare(b.author, 'tr-TR');
        return authorCmp !== 0 ? authorCmp : a.title.localeCompare(b.title, 'tr-TR');
      }
      case 'author-desc': {
        const authorCmp = b.author.localeCompare(a.author, 'tr-TR');
        return authorCmp !== 0 ? authorCmp : a.title.localeCompare(b.title, 'tr-TR');
      }
      case 'year-desc': {
        const yearA = a.publishYear ?? -Infinity;
        const yearB = b.publishYear ?? -Infinity;
        if (yearA !== yearB) return yearB - yearA;
        return a.title.localeCompare(b.title, 'tr-TR');
      }
      case 'year-asc': {
        const yearA = a.publishYear ?? Infinity;
        const yearB = b.publishYear ?? Infinity;
        if (yearA !== yearB) return yearA - yearB;
        return a.title.localeCompare(b.title, 'tr-TR');
      }
      case 'pages-desc': {
        const pagesA = a.pageCount ?? -Infinity;
        const pagesB = b.pageCount ?? -Infinity;
        if (pagesA !== pagesB) return pagesB - pagesA;
        return a.title.localeCompare(b.title, 'tr-TR');
      }
      case 'pages-asc': {
        const pagesA = a.pageCount ?? Infinity;
        const pagesB = b.pageCount ?? Infinity;
        if (pagesA !== pagesB) return pagesA - pagesB;
        return a.title.localeCompare(b.title, 'tr-TR');
      }
      case 'rating-desc': {
        const ratingA = a.rating ?? -1;
        const ratingB = b.rating ?? -1;
        if (ratingA !== ratingB) return ratingB - ratingA;
        return a.title.localeCompare(b.title, 'tr-TR');
      }
      case 'newest':
      default:
        return b.createdAt.localeCompare(a.createdAt);
    }
  });

  return sorted;
}
