import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import type {
  Book,
  BookCopy,
  ReadingEntry,
  ReadingGoal,
  ReadingStatus,
  ShelfLocation,
} from '../types/book';
import { createEntityId } from './storage';
import { getSupabaseClient } from './supabaseClient';

export interface CloudLibrarySnapshot {
  books: Book[];
  shelves: ShelfLocation[];
  entries: ReadingEntry[];
  readingGoal: ReadingGoal | null;
}

const ALLOWED_COVER_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_COVER_BYTES = 2 * 1024 * 1024;

export async function getActiveSession(): Promise<Session | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session ?? null;
}

export function onCloudAuthChange(
  callback: (event: AuthChangeEvent, user: User | null) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) {
    return () => {};
  }
  const { data } = client.auth.onAuthStateChange((event, session) => {
    callback(event, session?.user ?? null);
  });
  return () => data.subscription.unsubscribe();
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: User | null; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { user: null, error: 'Bulut bağlantısı yapılandırılmamış.' };
  }
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    return { user: null, error: error.message };
  }
  return { user: data.user ?? null };
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<{ user: User | null; needsConfirmation: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { user: null, needsConfirmation: false, error: 'Bulut bağlantısı yapılandırılmamış.' };
  }
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
  });
  if (error) {
    return { user: null, needsConfirmation: false, error: error.message };
  }
  const needsConfirmation = Boolean(data.user && !data.session);
  return { user: data.user ?? null, needsConfirmation };
}

export async function signOutFromCloud(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

export async function uploadCoverImageToCloud(
  userId: string,
  file: File
): Promise<{ publicUrl: string | null; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { publicUrl: null, error: 'Bulut bağlantısı yapılandırılmamış.' };
  }

  if (!ALLOWED_COVER_TYPES.has(file.type)) {
    return {
      publicUrl: null,
      error: 'Yalnızca JPG, PNG veya WebP kapak görselleri yüklenebilir.',
    };
  }

  if (file.size > MAX_COVER_BYTES) {
    return {
      publicUrl: null,
      error: 'Kapak görseli 2 MB boyut sınırını aşmamalıdır.',
    };
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `${userId}/${createEntityId('cover')}.${ext}`;

  const { error } = await client.storage.from('book-covers').upload(filePath, file, {
    contentType: file.type,
    upsert: false,
  });

  if (error) {
    return { publicUrl: null, error: error.message };
  }

  const { data } = client.storage.from('book-covers').getPublicUrl(filePath);
  return { publicUrl: data.publicUrl };
}

export async function fetchCloudLibrary(
  userId: string
): Promise<{ data: CloudLibrarySnapshot | null; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { data: null, error: 'Bulut bağlantısı yapılandırılmamış.' };
  }

  const [
    shelvesRes,
    booksRes,
    copiesRes,
    statusesRes,
    ratingsRes,
    notesRes,
    quotesRes,
    goalsRes,
  ] = await Promise.all([
    client.from('shelves').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    client.from('books').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('book_copies').select('*').eq('user_id', userId),
    client.from('reading_statuses').select('*').eq('user_id', userId),
    client.from('ratings').select('*').eq('user_id', userId),
    client.from('notes').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('quotes').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client
      .from('reading_goals')
      .select('*')
      .eq('user_id', userId)
      .eq('year', new Date().getFullYear())
      .maybeSingle(),
  ]);

  const firstError = [
    shelvesRes.error,
    booksRes.error,
    copiesRes.error,
    statusesRes.error,
    ratingsRes.error,
    notesRes.error,
    quotesRes.error,
    goalsRes.error,
  ].find(Boolean);

  if (firstError) {
    return { data: null, error: firstError.message };
  }

  const shelves: ShelfLocation[] = (shelvesRes.data ?? []).map((row) => ({
    id: String(row.id),
    room: String(row.room),
    bookcase: String(row.bookcase),
    shelfName: String(row.shelf_name),
    note: row.note ? String(row.note) : undefined,
    createdAt: String(row.created_at),
  }));

  const copiesByBook = new Map<string, BookCopy[]>();
  for (const row of copiesRes.data ?? []) {
    const bookId = String(row.book_id);
    const list = copiesByBook.get(bookId) ?? [];
    list.push({
      id: String(row.id),
      shelfId: row.shelf_id ? String(row.shelf_id) : undefined,
      shelfLabel: row.shelf_label ? String(row.shelf_label) : undefined,
      edition: row.edition ? String(row.edition) : undefined,
      note: row.note ? String(row.note) : undefined,
    });
    copiesByBook.set(bookId, list);
  }

  const statusByBook = new Map<
    string,
    { status?: ReadingStatus; currentPage?: number; startDate?: string; endDate?: string }
  >();
  for (const row of statusesRes.data ?? []) {
    statusByBook.set(String(row.book_id), {
      status: (row.status as ReadingStatus | null) ?? undefined,
      currentPage: typeof row.current_page === 'number' ? row.current_page : undefined,
      startDate: row.start_date ? String(row.start_date) : undefined,
      endDate: row.end_date ? String(row.end_date) : undefined,
    });
  }

  const ratingByBook = new Map<string, { rating?: number; review?: string }>();
  for (const row of ratingsRes.data ?? []) {
    ratingByBook.set(String(row.book_id), {
      rating: typeof row.rating === 'number' ? row.rating : undefined,
      review: row.review ? String(row.review) : undefined,
    });
  }

  const books: Book[] = (booksRes.data ?? []).map((row) => {
    const id = String(row.id);
    const status = statusByBook.get(id);
    const rating = ratingByBook.get(id);
    const copies = copiesByBook.get(id);
    return {
      id,
      title: String(row.title),
      author: String(row.author),
      publisher: row.publisher ? String(row.publisher) : undefined,
      publishYear: typeof row.publish_year === 'number' ? row.publish_year : undefined,
      pageCount: typeof row.page_count === 'number' ? row.page_count : undefined,
      isbn: row.isbn ? String(row.isbn) : undefined,
      shelf: row.shelf ? String(row.shelf) : undefined,
      shelfId: row.shelf_id ? String(row.shelf_id) : undefined,
      category: row.category ? String(row.category) : undefined,
      tags: Array.isArray(row.tags) && row.tags.length > 0 ? row.tags.map(String) : undefined,
      coverUrl: row.cover_url ? String(row.cover_url) : undefined,
      edition: row.edition ? String(row.edition) : undefined,
      copies: copies && copies.length > 0 ? copies : undefined,
      description: row.description ? String(row.description) : undefined,
      readingStatus: status?.status,
      currentPage: status?.currentPage,
      startDate: status?.startDate,
      endDate: status?.endDate,
      rating: rating?.rating,
      review: rating?.review,
      coverTone: row.cover_tone ? String(row.cover_tone) : '#8c3b2b',
      createdAt: String(row.created_at),
      updatedAt: row.updated_at ? String(row.updated_at) : undefined,
    };
  });

  const entries: ReadingEntry[] = [
    ...(notesRes.data ?? []).map((row) => ({
      id: String(row.id),
      bookId: String(row.book_id),
      kind: 'note' as const,
      content: String(row.content),
      pageNumber: typeof row.page_number === 'number' ? row.page_number : undefined,
      category: row.category ? String(row.category) : undefined,
      thought: row.thought ? String(row.thought) : undefined,
      isFavorite: Boolean(row.is_favorite),
      createdAt: String(row.created_at),
    })),
    ...(quotesRes.data ?? []).map((row) => ({
      id: String(row.id),
      bookId: String(row.book_id),
      kind: 'quote' as const,
      content: String(row.content),
      pageNumber: typeof row.page_number === 'number' ? row.page_number : undefined,
      category: row.category ? String(row.category) : undefined,
      thought: row.thought ? String(row.thought) : undefined,
      isFavorite: Boolean(row.is_favorite),
      createdAt: String(row.created_at),
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const readingGoal: ReadingGoal | null = goalsRes.data
    ? {
        year: Number(goalsRes.data.year),
        targetBooks: Number(goalsRes.data.target_books),
      }
    : null;

  return { data: { books, shelves, entries, readingGoal } };
}

export async function upsertShelfInCloud(userId: string, shelf: ShelfLocation): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { error } = await client.from('shelves').upsert({
    id: shelf.id,
    user_id: userId,
    room: shelf.room,
    bookcase: shelf.bookcase,
    shelf_name: shelf.shelfName,
    note: shelf.note ?? null,
    created_at: shelf.createdAt,
  });

  return error ? error.message : null;
}

export async function deleteShelfInCloud(userId: string, shelfId: string): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { error } = await client.from('shelves').delete().eq('id', shelfId).eq('user_id', userId);
  return error ? error.message : null;
}

export async function upsertBookInCloud(userId: string, book: Book): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { error: bookError } = await client.from('books').upsert({
    id: book.id,
    user_id: userId,
    title: book.title,
    author: book.author,
    publisher: book.publisher ?? null,
    category: book.category ?? null,
    tags: book.tags ?? [],
    publish_year: book.publishYear ?? null,
    page_count: book.pageCount ?? null,
    isbn: book.isbn ?? null,
    shelf: book.shelf ?? null,
    shelf_id: book.shelfId ?? null,
    edition: book.edition ?? null,
    cover_url: book.coverUrl ?? null,
    cover_tone: book.coverTone,
    description: book.description ?? null,
    created_at: book.createdAt,
  });

  if (bookError) return bookError.message;

  await client.from('book_copies').delete().eq('book_id', book.id).eq('user_id', userId);
  if (book.copies && book.copies.length > 0) {
    const { error: copyError } = await client.from('book_copies').insert(
      book.copies.map((copy) => ({
        id: copy.id,
        user_id: userId,
        book_id: book.id,
        shelf_id: copy.shelfId ?? null,
        shelf_label: copy.shelfLabel ?? null,
        edition: copy.edition ?? null,
        note: copy.note ?? null,
      }))
    );
    if (copyError) return copyError.message;
  }

  if (book.readingStatus || book.currentPage !== undefined || book.startDate || book.endDate) {
    const { error: statusError } = await client.from('reading_statuses').upsert({
      book_id: book.id,
      user_id: userId,
      status: book.readingStatus ?? null,
      current_page: book.currentPage ?? null,
      start_date: book.startDate ?? null,
      end_date: book.endDate ?? null,
    });
    if (statusError) return statusError.message;
  } else {
    await client.from('reading_statuses').delete().eq('book_id', book.id).eq('user_id', userId);
  }

  if (book.rating) {
    const { error: ratingError } = await client.from('ratings').upsert({
      book_id: book.id,
      user_id: userId,
      rating: book.rating,
      review: book.review ?? null,
    });
    if (ratingError) return ratingError.message;
  } else {
    await client.from('ratings').delete().eq('book_id', book.id).eq('user_id', userId);
  }

  return null;
}

export async function deleteBookInCloud(userId: string, bookId: string): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { error } = await client.from('books').delete().eq('id', bookId).eq('user_id', userId);
  return error ? error.message : null;
}

export async function upsertEntryInCloud(userId: string, entry: ReadingEntry): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const table = entry.kind === 'quote' ? 'quotes' : 'notes';
  const { error } = await client.from(table).upsert({
    id: entry.id,
    user_id: userId,
    book_id: entry.bookId,
    content: entry.content,
    page_number: entry.pageNumber ?? null,
    category: entry.category ?? null,
    thought: entry.thought ?? null,
    is_favorite: entry.isFavorite,
    created_at: entry.createdAt,
  });
  return error ? error.message : null;
}

export async function deleteEntryInCloud(
  userId: string,
  entry: Pick<ReadingEntry, 'id' | 'kind'>
): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const table = entry.kind === 'quote' ? 'quotes' : 'notes';
  const { error } = await client.from(table).delete().eq('id', entry.id).eq('user_id', userId);
  return error ? error.message : null;
}

export async function upsertGoalInCloud(userId: string, goal: ReadingGoal): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { error } = await client.from('reading_goals').upsert({
    user_id: userId,
    year: goal.year,
    target_books: goal.targetBooks,
  });
  return error ? error.message : null;
}

export async function uploadLocalLibraryToCloud(
  userId: string,
  snapshot: CloudLibrarySnapshot
): Promise<string | null> {
  const validShelfIds = new Set(snapshot.shelves.map((shelf) => shelf.id));

  for (const shelf of snapshot.shelves) {
    const err = await upsertShelfInCloud(userId, shelf);
    if (err) return err;
  }
  for (const book of snapshot.books) {
    const sanitizedBook: Book = {
      ...book,
      shelfId: book.shelfId && validShelfIds.has(book.shelfId) ? book.shelfId : undefined,
      copies: book.copies?.map((copy) => ({
        ...copy,
        shelfId: copy.shelfId && validShelfIds.has(copy.shelfId) ? copy.shelfId : undefined,
      })),
    };
    const err = await upsertBookInCloud(userId, sanitizedBook);
    if (err) return err;
  }
  for (const entry of snapshot.entries) {
    const err = await upsertEntryInCloud(userId, entry);
    if (err) return err;
  }
  if (snapshot.readingGoal) {
    const err = await upsertGoalInCloud(userId, snapshot.readingGoal);
    if (err) return err;
  }
  return null;
}
