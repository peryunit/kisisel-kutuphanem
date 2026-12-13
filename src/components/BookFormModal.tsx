import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { DEFAULT_CATEGORIES, tr } from '../i18n/tr';
import { searchBooksByIsbn, searchBooksByKeyword } from '../services/bookLookup';
import { uploadCoverImageToCloud } from '../services/cloudService';
import { createEntityId, formatShelfLabel } from '../services/storage';
import type {
  Book,
  BookCopy,
  BookFormInput,
  CatalogSearchResult,
  ReadingStatus,
  ShelfLocation,
} from '../types/book';
import { compressCoverImageFile } from '../utils/coverImage';

interface BookFormModalProps {
  isOpen: boolean;
  editingBook: Book | null;
  shelves: ShelfLocation[];
  cloudUserId?: string | null;
  onClose: () => void;
  onGoToShelves?: () => void;
  onSubmit: (book: BookFormInput) => void;
}

type LookupMode = 'isbn' | 'keyword';
const LEGACY_SHELF_VALUE = '__legacy__';

export function BookFormModal({
  isOpen,
  editingBook,
  shelves,
  cloudUserId,
  onClose,
  onGoToShelves,
  onSubmit,
}: BookFormModalProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('');
  const [publishYear, setPublishYear] = useState('');
  const [pageCount, setPageCount] = useState('');
  const [isbn, setIsbn] = useState('');
  const [category, setCategory] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [readingStatus, setReadingStatus] = useState<ReadingStatus | ''>('');
  const [shelfId, setShelfId] = useState('');
  const [shelf, setShelf] = useState('');
  const [edition, setEdition] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [description, setDescription] = useState('');
  const [copies, setCopies] = useState<BookCopy[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [lookupMode, setLookupMode] = useState<LookupMode>('isbn');
  const [lookupQuery, setLookupQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [lookupResults, setLookupResults] = useState<CatalogSearchResult[]>([]);
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setTitle(editingBook?.title ?? '');
    setAuthor(editingBook?.author ?? '');
    setPublisher(editingBook?.publisher ?? '');
    setPublishYear(editingBook?.publishYear ? String(editingBook.publishYear) : '');
    setPageCount(editingBook?.pageCount ? String(editingBook.pageCount) : '');
    setIsbn(editingBook?.isbn ?? '');
    setCategory(editingBook?.category ?? '');
    setTagsInput(editingBook?.tags?.join(', ') ?? '');
    setReadingStatus(editingBook?.readingStatus ?? '');
    const matchedShelf =
      (editingBook?.shelfId && shelves.find((item) => item.id === editingBook.shelfId)) ||
      (editingBook?.shelf && shelves.find((item) => formatShelfLabel(item) === editingBook.shelf));

    if (matchedShelf) {
      setShelfId(matchedShelf.id);
      setShelf(formatShelfLabel(matchedShelf));
    } else if (editingBook?.shelf) {
      setShelfId(LEGACY_SHELF_VALUE);
      setShelf(editingBook.shelf);
    } else {
      setShelfId('');
      setShelf('');
    }
    setEdition(editingBook?.edition ?? '');
    setCoverUrl(editingBook?.coverUrl ?? '');
    setDescription(editingBook?.description ?? '');
    setCopies(editingBook?.copies ?? []);
    setError(null);
    setLookupQuery('');
    setLookupResults([]);
    setLookupMessage(null);
    setIsSearching(false);
  }, [isOpen, editingBook]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const isEditMode = editingBook !== null;

  const handleLookupSearch = async () => {
    setLookupMessage(null);
    setLookupResults([]);
    setIsSearching(true);

    const response =
      lookupMode === 'isbn'
        ? await searchBooksByIsbn(lookupQuery)
        : await searchBooksByKeyword(lookupQuery);

    setIsSearching(false);

    if (response.error === 'invalid-isbn') {
      setLookupMessage(tr.bookForm.lookup.invalidIsbn);
      return;
    }
    if (response.error === 'empty-query') {
      setLookupMessage(tr.bookForm.lookup.emptyQuery);
      return;
    }
    if (response.error === 'network') {
      setLookupMessage(tr.bookForm.lookup.networkError);
      return;
    }
    if (response.results.length === 0) {
      setLookupMessage(tr.bookForm.lookup.noResults);
      return;
    }
    setLookupResults(response.results);
  };

  const handleApplyCatalogResult = (result: CatalogSearchResult) => {
    setTitle(result.title);
    setAuthor(result.author);
    if (result.publisher) setPublisher(result.publisher);
    if (result.publishYear) setPublishYear(String(result.publishYear));
    if (result.pageCount) setPageCount(String(result.pageCount));
    if (result.isbn) setIsbn(result.isbn);
    if (result.category && !category) setCategory(result.category);
    if (result.coverUrl) setCoverUrl(result.coverUrl);
    if (result.description && !description) setDescription(result.description);

    setLookupMessage(tr.bookForm.lookup.appliedNotice);
    setLookupResults([]);
  };

  const handleShelfSelectChange = (selectedId: string) => {
    setShelfId(selectedId);
    if (!selectedId) {
      setShelf('');
      return;
    }
    if (selectedId === LEGACY_SHELF_VALUE) {
      setShelf(editingBook?.shelf ?? '');
      return;
    }
    const matched = shelves.find((item) => item.id === selectedId);
    if (matched) {
      setShelf(formatShelfLabel(matched));
    }
  };

  const handleCoverFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      if (cloudUserId) {
        const uploaded = await uploadCoverImageToCloud(cloudUserId, file);
        if (uploaded.publicUrl) {
          setCoverUrl(uploaded.publicUrl);
          setError(null);
          return;
        }
        if (uploaded.error) {
          setError(uploaded.error);
          return;
        }
      }
      const compressed = await compressCoverImageFile(file);
      setCoverUrl(compressed);
      setError(null);
    } catch {
      setError(tr.bookForm.fields.coverReadError);
    }
  };

  const handleAddCopy = () => {
    const validShelfId = shelfId && shelfId !== LEGACY_SHELF_VALUE ? shelfId : undefined;
    setCopies((prev) => [
      ...prev,
      {
        id: createEntityId('copy'),
        shelfId: validShelfId,
        shelfLabel: shelf || undefined,
        edition: '',
        note: '',
      },
    ]);
  };

  const handleUpdateCopy = (copyId: string, field: keyof BookCopy, value: string) => {
    setCopies((prev) =>
      prev.map((item) => (item.id === copyId ? { ...item, [field]: value } : item))
    );
  };

  const handleUpdateCopyShelf = (copyId: string, selectedId: string) => {
    const matched = shelves.find((item) => item.id === selectedId);
    setCopies((prev) =>
      prev.map((item) => {
        if (item.id !== copyId) return item;
        if (!selectedId) {
          return { ...item, shelfId: undefined, shelfLabel: undefined };
        }
        if (matched) {
          return { ...item, shelfId: matched.id, shelfLabel: formatShelfLabel(matched) };
        }
        return item;
      })
    );
  };

  const handleRemoveCopy = (copyId: string) => {
    setCopies((prev) => prev.filter((item) => item.id !== copyId));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (!title.trim()) {
      setError(tr.bookForm.validation.titleRequired);
      return;
    }
    if (!author.trim()) {
      setError(tr.bookForm.validation.authorRequired);
      return;
    }

    let parsedYear: number | undefined;
    if (publishYear.trim()) {
      parsedYear = Number(publishYear.trim());
      if (!Number.isInteger(parsedYear) || parsedYear < 1450 || parsedYear > 2100) {
        setError(tr.bookForm.validation.invalidYear);
        return;
      }
    }

    let parsedPages: number | undefined;
    if (pageCount.trim()) {
      parsedPages = Number(pageCount.trim());
      if (!Number.isInteger(parsedPages) || parsedPages < 1) {
        setError(tr.bookForm.validation.invalidPages);
        return;
      }
    }

    const parsedTags = tagsInput
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    onSubmit({
      title,
      author,
      publisher,
      publishYear: parsedYear,
      pageCount: parsedPages,
      isbn,
      category,
      tags: parsedTags,
      readingStatus: readingStatus || undefined,
      shelfId: shelfId && shelfId !== LEGACY_SHELF_VALUE ? shelfId : undefined,
      shelf,
      edition,
      coverUrl,
      copies,
      description,
    });
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-form-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-panel modal-panel-wide">
        <div className="modal-header">
          <h2 id="book-form-modal-title" className="modal-title">
            {isEditMode ? tr.bookForm.editTitle : tr.bookForm.createTitle}
          </h2>
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={onClose}
            aria-label={tr.bookForm.closeLabel}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <section className="lookup-box" aria-label={tr.bookForm.lookup.sectionTitle}>
          <div className="lookup-header">
            <span className="lookup-title">{tr.bookForm.lookup.sectionTitle}</span>
            <div className="view-switcher">
              <button
                type="button"
                className={`view-switch-btn ${lookupMode === 'isbn' ? 'is-active' : ''}`}
                onClick={() => setLookupMode('isbn')}
              >
                {tr.bookForm.lookup.isbnTab}
              </button>
              <button
                type="button"
                className={`view-switch-btn ${lookupMode === 'keyword' ? 'is-active' : ''}`}
                onClick={() => setLookupMode('keyword')}
              >
                {tr.bookForm.lookup.keywordTab}
              </button>
            </div>
          </div>

          <div className="lookup-input-row">
            <input
              type="text"
              className="form-input"
              aria-label={
                lookupMode === 'isbn'
                  ? tr.bookForm.lookup.isbnTab
                  : tr.bookForm.lookup.keywordTab
              }
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleLookupSearch();
                }
              }}
              placeholder={
                lookupMode === 'isbn'
                  ? tr.bookForm.lookup.isbnPlaceholder
                  : tr.bookForm.lookup.keywordPlaceholder
              }
            />
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isSearching}
              onClick={() => void handleLookupSearch()}
            >
              {isSearching ? tr.bookForm.lookup.searching : tr.bookForm.lookup.searchButton}
            </button>
          </div>

          {lookupMessage && (
            <p className="lookup-message" role="status">
              {lookupMessage}
            </p>
          )}

          {lookupResults.length > 0 && (
            <ul className="lookup-results">
              {lookupResults.map((result, idx) => (
                <li key={`${result.source}-${result.isbn ?? result.title}-${idx}`} className="lookup-result-item">
                  <div className="lookup-result-info">
                    {result.coverUrl && (
                      <img
                        src={result.coverUrl}
                        alt={result.title}
                        className="lookup-result-cover"
                      />
                    )}
                    <div>
                      <p className="lookup-result-title">{result.title}</p>
                      <p className="lookup-result-meta">
                        {result.author}
                        {result.publisher ? ` · ${result.publisher}` : ''}
                        {result.publishYear ? ` (${result.publishYear})` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleApplyCatalogResult(result)}
                  >
                    {tr.bookForm.lookup.applyResult}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-field form-field-full">
              <label className="form-label" htmlFor="book-title">
                {tr.bookForm.fields.title} *
              </label>
              <input
                id="book-title"
                className="form-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={tr.bookForm.fields.titlePlaceholder}
                autoFocus
                required
              />
            </div>

            <div className="form-field form-field-full">
              <label className="form-label" htmlFor="book-author">
                {tr.bookForm.fields.author} *
              </label>
              <input
                id="book-author"
                className="form-input"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder={tr.bookForm.fields.authorPlaceholder}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-category">
                {tr.bookForm.fields.category}
              </label>
              <input
                id="book-category"
                list="category-suggestions"
                className="form-input"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={tr.bookForm.fields.categoryPlaceholder}
              />
              <datalist id="category-suggestions">
                {DEFAULT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-tags">
                {tr.bookForm.fields.tags}
              </label>
              <input
                id="book-tags"
                className="form-input"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder={tr.bookForm.fields.tagsPlaceholder}
              />
            </div>

            <div className="form-field form-field-full">
              <label className="form-label" htmlFor="book-reading-status">
                {tr.bookForm.fields.readingStatus}
              </label>
              <select
                id="book-reading-status"
                className="form-input"
                value={readingStatus}
                onChange={(e) => setReadingStatus(e.target.value as ReadingStatus | '')}
              >
                <option value="">{tr.readingStatus.unset}</option>
                <option value="to-read">{tr.readingStatus['to-read']}</option>
                <option value="reading">{tr.readingStatus.reading}</option>
                <option value="completed">{tr.readingStatus.completed}</option>
                <option value="abandoned">{tr.readingStatus.abandoned}</option>
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-publisher">
                {tr.bookForm.fields.publisher}
              </label>
              <input
                id="book-publisher"
                className="form-input"
                type="text"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder={tr.bookForm.fields.publisherPlaceholder}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-edition">
                {tr.bookForm.fields.edition}
              </label>
              <input
                id="book-edition"
                className="form-input"
                type="text"
                value={edition}
                onChange={(e) => setEdition(e.target.value)}
                placeholder={tr.bookForm.fields.editionPlaceholder}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-year">
                {tr.bookForm.fields.publishYear}
              </label>
              <input
                id="book-year"
                className="form-input"
                type="number"
                inputMode="numeric"
                value={publishYear}
                onChange={(e) => setPublishYear(e.target.value)}
                placeholder={tr.bookForm.fields.publishYearPlaceholder}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-pages">
                {tr.bookForm.fields.pageCount}
              </label>
              <input
                id="book-pages"
                className="form-input"
                type="number"
                inputMode="numeric"
                value={pageCount}
                onChange={(e) => setPageCount(e.target.value)}
                placeholder={tr.bookForm.fields.pageCountPlaceholder}
              />
            </div>

            <div className="form-field form-field-full">
              <label className="form-label" htmlFor="book-isbn">
                {tr.bookForm.fields.isbn}
              </label>
              <input
                id="book-isbn"
                className="form-input"
                type="text"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder={tr.bookForm.fields.isbnPlaceholder}
              />
            </div>

            <div className="form-field form-field-full">
              <label className="form-label" htmlFor="book-shelf-select">
                {tr.bookForm.fields.shelfSelect}
              </label>
              <select
                id="book-shelf-select"
                className="form-input"
                value={shelfId}
                onChange={(e) => handleShelfSelectChange(e.target.value)}
              >
                <option value="">{tr.bookForm.fields.shelfSelectNone}</option>
                {shelfId === LEGACY_SHELF_VALUE && shelf && (
                  <option value={LEGACY_SHELF_VALUE}>
                    {tr.bookForm.fields.shelfLegacyPrefix} {shelf}
                  </option>
                )}
                {shelves.map((item) => (
                  <option key={item.id} value={item.id}>
                    {formatShelfLabel(item)}
                  </option>
                ))}
              </select>
              {shelves.length === 0 && (
                <div className="shelf-empty-hint-row">
                  <span className="copies-helper">{tr.bookForm.fields.shelfEmptyHint}</span>
                  {onGoToShelves && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={onGoToShelves}
                    >
                      {tr.bookForm.fields.goToShelves}
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="form-field form-field-full">
              <label className="form-label" htmlFor="book-cover-url">
                {tr.bookForm.fields.coverUrl}
              </label>
              <div className="cover-input-group">
                <input
                  id="book-cover-url"
                  className="form-input"
                  type="url"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder={tr.bookForm.fields.coverUrlPlaceholder}
                />
                <label className="btn btn-secondary btn-sm cover-upload-btn">
                  {tr.bookForm.fields.coverUpload}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => void handleCoverFileChange(e)}
                  />
                </label>
                {coverUrl && (
                  <button
                    type="button"
                    className="btn btn-ghost-danger btn-sm"
                    onClick={() => setCoverUrl('')}
                  >
                    {tr.bookForm.fields.coverClear}
                  </button>
                )}
              </div>
              {coverUrl && (
                <div className="cover-preview-row">
                  <img
                    src={coverUrl}
                    alt={tr.bookForm.fields.coverPreviewAlt}
                    className="cover-preview-img"
                  />
                </div>
              )}
            </div>

            <div className="form-field form-field-full">
              <label className="form-label" htmlFor="book-description">
                {tr.bookForm.fields.description}
              </label>
              <textarea
                id="book-description"
                className="form-input form-textarea"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={tr.bookForm.fields.descriptionPlaceholder}
              />
            </div>

            <div className="form-field form-field-full copies-box">
              <div className="copies-header">
                <div>
                  <p className="form-label">{tr.bookForm.copiesSection.title}</p>
                  <p className="copies-helper">{tr.bookForm.copiesSection.helper}</p>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddCopy}>
                  {tr.bookForm.copiesSection.addCopy}
                </button>
              </div>

              {copies.map((copy, index) => {
                const matchedCopyShelf =
                  (copy.shelfId && shelves.find((item) => item.id === copy.shelfId)) ||
                  (copy.shelfLabel &&
                    shelves.find((item) => formatShelfLabel(item) === copy.shelfLabel));
                const copySelectValue = matchedCopyShelf
                  ? matchedCopyShelf.id
                  : copy.shelfLabel
                    ? LEGACY_SHELF_VALUE
                    : '';

                return (
                  <div key={copy.id} className="copy-item-card">
                    <div className="copy-item-header">
                      <span className="copy-item-title">
                        {tr.bookForm.copiesSection.copyLabel(index + 2)}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost-danger btn-sm"
                        onClick={() => handleRemoveCopy(copy.id)}
                      >
                        {tr.bookForm.copiesSection.removeCopy}
                      </button>
                    </div>
                    <div className="copy-row">
                      <select
                        className="form-input"
                        aria-label={`${tr.bookForm.copiesSection.copyLabel(index + 2)} - ${tr.bookForm.fields.shelfSelect}`}
                        value={copySelectValue}
                        onChange={(e) => handleUpdateCopyShelf(copy.id, e.target.value)}
                      >
                        <option value="">{tr.bookForm.copiesSection.shelfSelectNone}</option>
                        {copySelectValue === LEGACY_SHELF_VALUE && copy.shelfLabel && (
                          <option value={LEGACY_SHELF_VALUE}>
                            {tr.bookForm.fields.shelfLegacyPrefix} {copy.shelfLabel}
                          </option>
                        )}
                        {shelves.map((item) => (
                          <option key={item.id} value={item.id}>
                            {formatShelfLabel(item)}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        className="form-input"
                        value={copy.edition ?? ''}
                        onChange={(e) => handleUpdateCopy(copy.id, 'edition', e.target.value)}
                        placeholder={tr.bookForm.copiesSection.editionPlaceholder}
                      />
                      <input
                        type="text"
                        className="form-input copy-note-input"
                        value={copy.note ?? ''}
                        onChange={(e) => handleUpdateCopy(copy.id, 'note', e.target.value)}
                        placeholder={tr.bookForm.copiesSection.notePlaceholder}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {error && (
              <p className="form-error form-field-full" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              {tr.bookForm.cancel}
            </button>
            <button type="submit" className="btn btn-primary">
              {isEditMode ? tr.bookForm.editSubmit : tr.bookForm.createSubmit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
