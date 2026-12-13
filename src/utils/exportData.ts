import type { Book, ReadingEntry, ReadingGoal, ShelfLocation } from '../types/book';

export interface LibraryBackupPayload {
  version: 1;
  exportedAt: string;
  books: Book[];
  shelves: ShelfLocation[];
  entries: ReadingEntry[];
  readingGoal: ReadingGoal;
}

export function createJsonBackup(
  books: Book[],
  shelves: ShelfLocation[],
  entries: ReadingEntry[],
  readingGoal: ReadingGoal
): string {
  const payload: LibraryBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    books,
    shelves,
    entries,
    readingGoal,
  };
  return JSON.stringify(payload, null, 2);
}

function escapeCsvCell(value: string | number | undefined): string {
  const text = value === undefined ? '' : String(value);
  if (/[",\n\r;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function createBooksCsv(books: Book[]): string {
  const headers = [
    'Kitap Adı',
    'Yazar',
    'Kategori',
    'Yayınevi',
    'Baskı',
    'Basım Yılı',
    'Sayfa Sayısı',
    'ISBN',
    'Raf / Konum',
    'Kopya Sayısı',
    'Okuma Durumu',
    'Okunan Sayfa',
    'Başlangıç Tarihi',
    'Bitiş Tarihi',
    'Puan',
    'Etiketler',
    'Açıklama',
  ];

  const rows = books.map((book) => {
    const totalCopies = 1 + (book.copies?.length ?? 0);
    return [
      escapeCsvCell(book.title),
      escapeCsvCell(book.author),
      escapeCsvCell(book.category),
      escapeCsvCell(book.publisher),
      escapeCsvCell(book.edition),
      escapeCsvCell(book.publishYear),
      escapeCsvCell(book.pageCount),
      escapeCsvCell(book.isbn),
      escapeCsvCell(book.shelf),
      escapeCsvCell(totalCopies),
      escapeCsvCell(book.readingStatus),
      escapeCsvCell(book.currentPage),
      escapeCsvCell(book.startDate),
      escapeCsvCell(book.endDate),
      escapeCsvCell(book.rating),
      escapeCsvCell(book.tags?.join(', ')),
      escapeCsvCell(book.description),
    ].join(';');
  });

  // UTF-8 BOM ile Windows Excel'de Türkçe karakterlerin doğru açılmasını sağla
  return `\uFEFF${[headers.join(';'), ...rows].join('\r\n')}`;
}

export function parseJsonBackup(raw: string): LibraryBackupPayload | null {
  try {
    const parsed = JSON.parse(raw) as Partial<LibraryBackupPayload>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.books)) {
      return null;
    }

    const validBooks = parsed.books.filter(
      (item): item is Book =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.author === 'string'
    );

    const validShelves = Array.isArray(parsed.shelves)
      ? parsed.shelves.filter(
          (item): item is ShelfLocation =>
            typeof item === 'object' &&
            item !== null &&
            typeof item.id === 'string' &&
            typeof item.room === 'string' &&
            typeof item.bookcase === 'string' &&
            typeof item.shelfName === 'string'
        )
      : [];

    const validEntries = Array.isArray(parsed.entries)
      ? parsed.entries.filter(
          (item): item is ReadingEntry =>
            typeof item === 'object' &&
            item !== null &&
            typeof item.id === 'string' &&
            typeof item.bookId === 'string' &&
            typeof item.content === 'string'
        )
      : [];

    const goal =
      parsed.readingGoal &&
      typeof parsed.readingGoal.year === 'number' &&
      typeof parsed.readingGoal.targetBooks === 'number'
        ? parsed.readingGoal
        : { year: new Date().getFullYear(), targetBooks: 12 };

    return {
      version: 1,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      books: validBooks,
      shelves: validShelves,
      entries: validEntries,
      readingGoal: goal,
    };
  } catch {
    return null;
  }
}

export function triggerTextDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
