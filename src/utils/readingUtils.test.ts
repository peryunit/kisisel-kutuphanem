import { describe, expect, it } from 'vitest';
import type { Book, ReadingEntry } from '../types/book';
import {
  calculateReadingProgress,
  countCompletedBooksForYear,
  filterReadingEntries,
} from './readingUtils';

describe('readingUtils', () => {
  it('okuma ilerleme yüzdesini doğru hesaplar', () => {
    expect(calculateReadingProgress({ readingStatus: 'reading', currentPage: 80, pageCount: 160 })).toBe(50);
    expect(calculateReadingProgress({ readingStatus: 'completed', currentPage: 100, pageCount: 160 })).toBe(100);
    expect(calculateReadingProgress({ readingStatus: 'reading', currentPage: 20, pageCount: undefined })).toBeNull();
  });

  it('yıllık tamamlanan kitap sayısını hesaplar', () => {
    const books: Book[] = [
      {
        id: '1',
        title: 'Kitap 1',
        author: 'Yazar 1',
        readingStatus: 'completed',
        endDate: '2026-05-10',
        coverTone: '#8c3b2b',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: '2',
        title: 'Kitap 2',
        author: 'Yazar 2',
        readingStatus: 'completed',
        endDate: '2025-11-10',
        coverTone: '#2f5d50',
        createdAt: '2025-10-01T00:00:00.000Z',
      },
    ];
    expect(countCompletedBooksForYear(books, 2026)).toBe(1);
  });

  it('not ve alıntıları metin, tür, kategori ve favoriye göre filtreler', () => {
    const booksById = new Map<string, Book>([
      [
        'b1',
        {
          id: 'b1',
          title: 'Kürk Mantolu Madonna',
          author: 'Sabahattin Ali',
          coverTone: '#8c3b2b',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    ]);

    const entries: ReadingEntry[] = [
      {
        id: 'e1',
        bookId: 'b1',
        kind: 'quote',
        content: 'Bir insanı tanımak zaman ister.',
        category: 'Edebi',
        isFavorite: true,
        createdAt: '2026-02-01T00:00:00.000Z',
      },
      {
        id: 'e2',
        bookId: 'b1',
        kind: 'note',
        content: 'Bölüm sonu özeti',
        category: 'Genel',
        isFavorite: false,
        createdAt: '2026-02-02T00:00:00.000Z',
      },
    ];

    expect(
      filterReadingEntries(entries, booksById, {
        query: 'madonna',
        kind: 'quote',
        category: 'Edebi',
        onlyFavorites: true,
      }).map((e) => e.id)
    ).toEqual(['e1']);
  });
});
