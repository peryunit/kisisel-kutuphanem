import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isValidIsbn,
  normalizeIsbn,
  searchBooksByIsbn,
  searchBooksByKeyword,
} from './bookLookup';

describe('bookLookup', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ISBN değerini temizler ve doğrular', () => {
    expect(normalizeIsbn('978-975-363-802-9')).toBe('9789753638029');
    expect(isValidIsbn('9789753638029')).toBe(true);
    expect(isValidIsbn('030640615X')).toBe(true);
    expect(isValidIsbn('12345')).toBe(false);
  });

  it('geçersiz ISBN için ağ isteği atmadan hata döner', async () => {
    const res = await searchBooksByIsbn('123');
    expect(res).toEqual({ results: [], error: 'invalid-isbn' });
  });

  it('Open Library ISBN aramasını doğru eşler', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        'ISBN:9789753638029': {
          title: 'Kürk Mantolu Madonna',
          authors: [{ name: 'Sabahattin Ali' }],
          publishers: [{ name: 'Yapı Kredi Yayınları' }],
          publish_date: '2021',
          number_of_pages: 160,
          cover: { medium: 'https://covers.openlibrary.org/b/id/123-M.jpg' },
        },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await searchBooksByIsbn('978-975-363-802-9');
    expect(res.error).toBeUndefined();
    expect(res.results).toHaveLength(1);
    expect(res.results[0]).toMatchObject({
      title: 'Kürk Mantolu Madonna',
      author: 'Sabahattin Ali',
      publisher: 'Yapı Kredi Yayınları',
      publishYear: 2021,
      pageCount: 160,
      isbn: '9789753638029',
    });
  });

  it('Open Library boş dönerse Google Books yedek aramasını kullanır', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [
            {
              volumeInfo: {
                title: 'Tutunamayanlar',
                authors: ['Oğuz Atay'],
                publisher: 'İletişim Yayınları',
                publishedDate: '2020-05-01',
                pageCount: 724,
                industryIdentifiers: [{ type: 'ISBN_13', identifier: '9789754700114' }],
              },
            },
          ],
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const res = await searchBooksByIsbn('9789754700114');
    expect(res.results).toHaveLength(1);
    expect(res.results[0].source).toBe('googlebooks');
    expect(res.results[0].title).toBe('Tutunamayanlar');
  });

  it('ağ hatası olduğunda güvenli şekilde network hatası döner', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));
    const res = await searchBooksByKeyword('Sabahattin Ali');
    expect(res).toEqual({ results: [], error: 'network' });
  });
});
