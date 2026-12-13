import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { tr } from '../i18n/tr';
import { signInWithEmail, signOutFromCloud, signUpWithEmail } from '../services/cloudService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import type { Book, ReadingEntry, ReadingGoal, ShelfLocation } from '../types/book';
import {
  createBooksCsv,
  createJsonBackup,
  parseJsonBackup,
  triggerTextDownload,
  type LibraryBackupPayload,
} from '../utils/exportData';

interface AccountModalProps {
  isOpen: boolean;
  cloudUserEmail: string | null;
  books: Book[];
  shelves: ShelfLocation[];
  entries: ReadingEntry[];
  readingGoal: ReadingGoal;
  onClose: () => void;
  onSyncFromCloud: () => Promise<void>;
  onUploadLocalToCloud: () => Promise<void>;
  onImportBackup: (payload: LibraryBackupPayload) => void;
}

type AuthMode = 'signin' | 'signup';

export function AccountModal({
  isOpen,
  cloudUserEmail,
  books,
  shelves,
  entries,
  readingGoal,
  onClose,
  onSyncFromCloud,
  onUploadLocalToCloud,
  onImportBackup,
}: AccountModalProps) {
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setAuthError(null);
    setStatusMessage(null);
    setBackupNotice(null);
    setBackupError(null);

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

  const supabaseReady = isSupabaseConfigured();

  const handleAuthSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setAuthError(null);
    setStatusMessage(null);

    if (!email.includes('@') || password.length < 6) {
      setAuthError(tr.accountModal.invalidCredentials);
      return;
    }

    setIsSubmitting(true);
    if (authMode === 'signin') {
      const res = await signInWithEmail(email, password);
      setIsSubmitting(false);
      if (res.error) {
        setAuthError(res.error);
        return;
      }
      setEmail('');
      setPassword('');
    } else {
      const res = await signUpWithEmail(email, password);
      setIsSubmitting(false);
      if (res.error) {
        setAuthError(res.error);
        return;
      }
      if (res.needsConfirmation) {
        setStatusMessage(tr.accountModal.signUpNeedsConfirm);
      }
      setEmail('');
      setPassword('');
    }
  };

  const handleSyncClick = async () => {
    setAuthError(null);
    setStatusMessage(null);
    setIsSubmitting(true);
    await onSyncFromCloud();
    setIsSubmitting(false);
    setStatusMessage(tr.accountModal.syncSuccess);
  };

  const handleUploadClick = async () => {
    setAuthError(null);
    setStatusMessage(null);
    setIsSubmitting(true);
    await onUploadLocalToCloud();
    setIsSubmitting(false);
    setStatusMessage(tr.accountModal.uploadSuccess);
  };

  const handleExportJson = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const json = createJsonBackup(books, shelves, entries, readingGoal);
    triggerTextDownload(
      json,
      `kisisel-kutuphanem-yedek-${dateStamp}.json`,
      'application/json;charset=utf-8'
    );
  };

  const handleExportCsv = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const csv = createBooksCsv(books);
    triggerTextDownload(
      csv,
      `kisisel-kutuphanem-kitaplar-${dateStamp}.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setBackupError(null);
    setBackupNotice(null);
    try {
      const text = await file.text();
      const parsed = parseJsonBackup(text);
      if (!parsed) {
        setBackupError(tr.accountModal.importError);
        return;
      }
      onImportBackup(parsed);
      setBackupNotice(tr.accountModal.importSuccess(parsed.books.length));
    } catch {
      setBackupError(tr.accountModal.importError);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-panel modal-panel-wide">
        <div className="modal-header">
          <h2 id="account-modal-title" className="modal-title">
            {tr.accountModal.title}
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

        <section className="detail-section account-section-first">
          {!supabaseReady ? (
            <div className="lookup-box">
              <p className="lookup-title">{tr.accountModal.cloudNotConfiguredTitle}</p>
              <p className="copies-helper">{tr.accountModal.cloudNotConfiguredDesc}</p>
            </div>
          ) : cloudUserEmail ? (
            <div className="lookup-box">
              <p className="lookup-title">{tr.accountModal.authTitle}</p>
              <p className="detail-subtitle">
                {tr.accountModal.signedInAs} <strong>{cloudUserEmail}</strong>
              </p>

              <div className="account-actions-row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={isSubmitting}
                  onClick={() => void handleSyncClick()}
                >
                  {tr.accountModal.syncFromCloud}
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={isSubmitting}
                  onClick={() => void handleUploadClick()}
                >
                  {tr.accountModal.uploadLocalToCloud}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost-danger btn-sm"
                  disabled={isSubmitting}
                  onClick={() => void signOutFromCloud()}
                >
                  {tr.accountModal.signOut}
                </button>
              </div>
              {statusMessage && (
                <p className="success-notice" role="status">
                  {statusMessage}
                </p>
              )}
            </div>
          ) : (
            <div className="lookup-box">
              <div className="lookup-header">
                <span className="lookup-title">{tr.accountModal.authTitle}</span>
                <div className="view-switcher">
                  <button
                    type="button"
                    className={`view-switch-btn ${authMode === 'signin' ? 'is-active' : ''}`}
                    onClick={() => setAuthMode('signin')}
                  >
                    {tr.accountModal.signInTab}
                  </button>
                  <button
                    type="button"
                    className={`view-switch-btn ${authMode === 'signup' ? 'is-active' : ''}`}
                    onClick={() => setAuthMode('signup')}
                  >
                    {tr.accountModal.signUpTab}
                  </button>
                </div>
              </div>

              <form onSubmit={(e) => void handleAuthSubmit(e)} noValidate>
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label" htmlFor="auth-email">
                      {tr.accountModal.emailLabel}
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      className="form-input"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={tr.accountModal.emailPlaceholder}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="auth-password">
                      {tr.accountModal.passwordLabel}
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      className="form-input"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={tr.accountModal.passwordPlaceholder}
                      required
                    />
                  </div>
                </div>

                {authError && (
                  <p className="form-error" role="alert">
                    {authError}
                  </p>
                )}
                {statusMessage && (
                  <p className="success-notice" role="status">
                    {statusMessage}
                  </p>
                )}

                <div className="detail-save-row">
                  <button type="submit" className="btn btn-primary btn-sm" disabled={isSubmitting}>
                    {isSubmitting
                      ? tr.accountModal.signingIn
                      : authMode === 'signin'
                        ? tr.accountModal.signInSubmit
                        : tr.accountModal.signUpSubmit}
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>

        <section className="detail-section" aria-label={tr.accountModal.backupTitle}>
          <h3 className="section-subtitle">{tr.accountModal.backupTitle}</h3>
          <p className="copies-helper">{tr.accountModal.backupDescription}</p>

          <div className="account-actions-row">
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportJson}>
              {tr.accountModal.exportJson}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv}>
              {tr.accountModal.exportCsv}
            </button>
            <label className="btn btn-secondary btn-sm cover-upload-btn">
              {tr.accountModal.importJson}
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(e) => void handleImportFile(e)}
              />
            </label>
          </div>

          {backupError && (
            <p className="form-error" role="alert">
              {backupError}
            </p>
          )}
          {backupNotice && (
            <p className="success-notice" role="status">
              {backupNotice}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
