import { describe, expect, it } from 'vitest';
import type { Book, ReadingEntry, ReadingGoal, ShelfLocation } from '../types/book';
import { createBooksCsv, createJsonBackup, parseJsonBackup } from './exportData';

describe('exportData', () => {
  const sampleBooks: Book[] = [
    {
      id: 'b1',
      title: 'Kürk Mantolu Madonna',
      author: 'Sabahattin Ali',
      category: 'Roman',
      publisher: 'Yapı Kredi Yayınları',
      publishYear: 2021,
      pageCount: 160,
      readingStatus: 'completed',
      rating: 5,
      tags: ['klasik', 'favori'],
      coverTone: '#8c3b2b',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ];

  const sampleShelves: ShelfLocation[] = [
    {
      id: 's1',
      room: 'Salon',
      bookcase: 'Ana Kitaplık',
      shelfName: '1. Raf',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ];

  const sampleEntries: ReadingEntry[] = [
    {
      id: 'e1',
      bookId: 'b1',
      kind: 'quote',
      content: 'Bir insanı tanımak zaman ister.',
      isFavorite: true,
      createdAt: '2026-01-02T00:00:00.000Z',
    },
  ];

  const sampleGoal: ReadingGoal = { year: 2026, targetBooks: 15 };

  it('JSON yedeği oluşturur ve geri okur', () => {
    const json = createJsonBackup(sampleBooks, sampleShelves, sampleEntries, sampleGoal);
    const parsed = parseJsonBackup(json);

    expect(parsed).not.toBeNull();
    expect(parsed?.books).toHaveLength(1);
    expect(parsed?.shelves).toHaveLength(1);
    expect(parsed?.entries).toHaveLength(1);
    expect(parsed?.readingGoal).toEqual(sampleGoal);
  });

  it('geçersiz JSON yedek dosyalarını reddeder', () => {
    expect(parseJsonBackup('bozuk veri')).toBeNull();
    expect(parseJsonBackup('{"foo": "bar"}')).toBeNull();
  });

  it('Türkçe Excel uyumlu UTF-8 BOM CSV çıktısı üretir', () => {
    const csv = createBooksCsv(sampleBooks);
    expect(csv.startsWith('\uFEFFKitap Adı;Yazar;')).toBe(true);
    expect(csv).toContain('Kürk Mantolu Madonna;Sabahattin Ali;Roman');
  });
});
