import { useEffect } from 'react';
import { tr } from '../i18n/tr';
import type { Book } from '../types/book';

interface ConfirmDeleteModalProps {
  book: Book | null;
  onCancel: () => void;
  onConfirm: (bookId: string) => void;
}

export function ConfirmDeleteModal({ book, onCancel, onConfirm }: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!book) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [book, onCancel]);

  if (!book) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <div className="modal-panel modal-panel-compact">
        <div className="modal-header">
          <h2 id="delete-modal-title" className="modal-title">
            {tr.deleteModal.title}
          </h2>
        </div>

        <p className="confirm-message">{tr.deleteModal.message(book.title)}</p>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            {tr.deleteModal.cancel}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onConfirm(book.id)}
          >
            {tr.deleteModal.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}
