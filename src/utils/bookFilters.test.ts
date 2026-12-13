import { describe, expect, it } from 'vitest';
import type { Book } from '../types/book';
import { extractUniqueValues, filterAndSortBooks } from './bookFilters';

const SAMPLE_BOOKS: Book[] = [
  {
    id: '1',
    title: 'İnce Memed',
    author: 'Yaşar Kemal',
    publisher: 'Yapı Kredi Yayınları',
    category: 'Roman',
    readingStatus: 'completed',
    tags: ['klasik', 'anadolu'],
    publishYear: 2018,
    shelf: 'Salon · Ana Kitaplık · Üst Raf',
    isbn: '9789750807251',
    coverTone: '#8c3b2b',
    createdAt: '2026-01-01T10:00:00.000Z',
  },
  {
    id: '2',
    title: 'Saatleri Ayarlama Enstitüsü',
    author: 'Ahmet Hamdi Tanpınar',
    publisher: 'Dergah Yayınları',
    category: 'Roman',
    readingStatus: 'reading',
    publishYear: 2022,
    shelf: 'Çalışma Odası · Sol Kitaplık · 2. Raf',
    isbn: '9789759955755',
    coverTone: '#2f5d50',
    copies: [{ id: 'c1', shelfLabel: 'Misafir Odası · Küçük Raf', edition: '1. Baskı' }],
    createdAt: '2026-01-02T10:00:00.000Z',
  },
];

describe('bookFilters', () => {
  it('Türkçe büyük/küçük harf duyarsız arama ve etiket araması yapar', () => {
    const byLowerI = filterAndSortBooks(SAMPLE_BOOKS, {
      query: 'ince memed',
      category: '',
      shelf: '',
      publisher: '',
      readingStatus: '',
      sortBy: 'newest',
    });
    expect(byLowerI.map((b) => b.id)).toEqual(['1']);

    const byTag = filterAndSortBooks(SAMPLE_BOOKS, {
      query: 'anadolu',
      category: '',
      shelf: '',
      publisher: '',
      readingStatus: '',
      sortBy: 'newest',
    });
    expect(byTag.map((b) => b.id)).toEqual(['1']);
  });

  it('kategori, okuma durumu, raf (kopyalar dahil) ve yayınevi filtresi uygular', () => {
    expect(extractUniqueValues(SAMPLE_BOOKS, 'category')).toEqual(['Roman']);

    const byCopyShelfAndStatus = filterAndSortBooks(SAMPLE_BOOKS, {
      query: '',
      category: 'Roman',
      shelf: 'Misafir Odası · Küçük Raf',
      publisher: '',
      readingStatus: 'reading',
      sortBy: 'newest',
    });
    expect(byCopyShelfAndStatus.map((b) => b.id)).toEqual(['2']);
  });

  it('isme, yazara, basım yılına, sayfa sayısına ve puana göre sıralar', () => {
    const books: Book[] = [
      { ...SAMPLE_BOOKS[0], pageCount: 450, rating: 4 },
      { ...SAMPLE_BOOKS[1], pageCount: 380, rating: 5 },
    ];

    expect(
      filterAndSortBooks(books, {
        query: '',
        category: '',
        shelf: '',
        publisher: '',
        readingStatus: '',
        sortBy: 'title-desc',
      }).map((b) => b.id)
    ).toEqual(['2', '1']);

    expect(
      filterAndSortBooks(books, {
        query: '',
        category: '',
        shelf: '',
        publisher: '',
        readingStatus: '',
        sortBy: 'author-asc',
      }).map((b) => b.id)
    ).toEqual(['2', '1']);

    expect(
      filterAndSortBooks(books, {
        query: '',
        category: '',
        shelf: '',
        publisher: '',
        readingStatus: '',
        sortBy: 'pages-asc',
      }).map((b) => b.id)
    ).toEqual(['2', '1']);

    expect(
      filterAndSortBooks(books, {
        query: '',
        category: '',
        shelf: '',
        publisher: '',
        readingStatus: '',
        sortBy: 'rating-desc',
      }).map((b) => b.id)
    ).toEqual(['2', '1']);
  });
});
