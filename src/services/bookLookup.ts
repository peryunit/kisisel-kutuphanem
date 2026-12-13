import type { CatalogSearchResult } from '../types/book';

export interface LookupResponse {
  results: CatalogSearchResult[];
  error?: 'invalid-isbn' | 'empty-query' | 'network';
}

export function normalizeIsbn(raw: string): string {
  return raw.replace(/[^0-9Xx]/g, '').toUpperCase();
}

export function isValidIsbn(isbn: string): boolean {
  return /^(?:\d{10}|\d{9}X|\d{13})$/.test(isbn);
}

function parseYear(raw?: string | number): number | undefined {
  if (typeof raw === 'number' && Number.isInteger(raw)) {
    return raw >= 1450 && raw <= 2100 ? raw : undefined;
  }
  if (typeof raw === 'string') {
    const match = raw.match(/\b(1[4-9]\d{2}|20\d{2}|2100)\b/);
    if (match) {
      return Number(match[1]);
    }
  }
  return undefined;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    window.clearTimeout(timer);
  }
}

interface OpenLibraryBookData {
  title?: string;
  authors?: Array<{ name?: string }>;
  publishers?: Array<{ name?: string }>;
  publish_date?: string;
  number_of_pages?: number;
  cover?: { medium?: string; large?: string; small?: string };
  subjects?: Array<{ name?: string }>;
}

interface OpenLibrarySearchDoc {
  title?: string;
  author_name?: string[];
  publisher?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  isbn?: string[];
  cover_i?: number;
  subject?: string[];
}

interface GoogleVolumeItem {
  volumeInfo?: {
    title?: string;
    authors?: string[];
    publisher?: string;
    publishedDate?: string;
    pageCount?: number;
    description?: string;
    categories?: string[];
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
    industryIdentifiers?: Array<{ type?: string; identifier?: string }>;
  };
}

function mapGoogleVolumes(data: unknown): CatalogSearchResult[] {
  const items = (data as { items?: GoogleVolumeItem[] })?.items;
  if (!Array.isArray(items)) return [];

  return items
    .map((item): CatalogSearchResult | null => {
      const info = item.volumeInfo;
      if (!info?.title) return null;

      const isbn13 = info.industryIdentifiers?.find((id) => id.type === 'ISBN_13')?.identifier;
      const isbn10 = info.industryIdentifiers?.find((id) => id.type === 'ISBN_10')?.identifier;
      const rawThumb = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail;

      return {
        source: 'googlebooks',
        title: info.title,
        author: info.authors?.join(', ') || 'Bilinmeyen Yazar',
        publisher: info.publisher,
        publishYear: parseYear(info.publishedDate),
        pageCount: info.pageCount,
        isbn: isbn13 || isbn10,
        category: info.categories?.[0],
        coverUrl: rawThumb ? rawThumb.replace(/^http:\/\//i, 'https://') : undefined,
        description: info.description,
      };
    })
    .filter((entry): entry is CatalogSearchResult => entry !== null);
}

export async function searchBooksByIsbn(rawIsbn: string): Promise<LookupResponse> {
  const isbn = normalizeIsbn(rawIsbn);
  if (!isValidIsbn(isbn)) {
    return { results: [], error: 'invalid-isbn' };
  }

  try {
    const olUrl = `https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(
      isbn
    )}&format=json&jscmd=data`;
    const olData = (await fetchJsonWithTimeout(olUrl)) as Record<string, OpenLibraryBookData>;
    const olEntry = olData?.[`ISBN:${isbn}`];

    if (olEntry?.title) {
      return {
        results: [
          {
            source: 'openlibrary',
            title: olEntry.title,
            author:
              olEntry.authors
                ?.map((a) => a.name)
                .filter(Boolean)
                .join(', ') || 'Bilinmeyen Yazar',
            publisher: olEntry.publishers?.[0]?.name,
            publishYear: parseYear(olEntry.publish_date),
            pageCount: olEntry.number_of_pages,
            isbn,
            category: olEntry.subjects?.[0]?.name,
            coverUrl: olEntry.cover?.medium || olEntry.cover?.large || olEntry.cover?.small,
          },
        ],
      };
    }

    const gbUrl = `https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(isbn)}`;
    const gbData = await fetchJsonWithTimeout(gbUrl);
    return { results: mapGoogleVolumes(gbData) };
  } catch {
    return { results: [], error: 'network' };
  }
}

export async function searchBooksByKeyword(rawQuery: string): Promise<LookupResponse> {
  const query = rawQuery.trim();
  if (!query) {
    return { results: [], error: 'empty-query' };
  }

  try {
    const olUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=6`;
    const olData = (await fetchJsonWithTimeout(olUrl)) as { docs?: OpenLibrarySearchDoc[] };
    const docs = Array.isArray(olData?.docs) ? olData.docs : [];

    const mapped = docs
      .filter((doc) => Boolean(doc.title))
      .slice(0, 6)
      .map((doc): CatalogSearchResult => ({
        source: 'openlibrary',
        title: doc.title!,
        author: doc.author_name?.join(', ') || 'Bilinmeyen Yazar',
        publisher: doc.publisher?.[0],
        publishYear: parseYear(doc.first_publish_year),
        pageCount: doc.number_of_pages_median,
        isbn: doc.isbn?.[0],
        category: doc.subject?.[0],
        coverUrl: doc.cover_i
          ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
          : undefined,
      }));

    if (mapped.length > 0) {
      return { results: mapped };
    }

    const gbUrl = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
      query
    )}&maxResults=6`;
    const gbData = await fetchJsonWithTimeout(gbUrl);
    return { results: mapGoogleVolumes(gbData) };
  } catch {
    return { results: [], error: 'network' };
  }
}
