import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { FiCheckCircle, FiAlertCircle, FiInfo, FiX, FiAlertTriangle } from 'react-icons/fi';
import './Toast.css';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const confirmResolverRef = useRef(null);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 3200) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev.slice(-4), { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
  }, [removeToast]);

  const confirmDialog = useCallback(({
    title = 'Подтверждение',
    message = '',
    confirmText = 'Подтвердить',
    cancelText = 'Отмена',
    danger = false
  }) => {
    return new Promise((resolve) => {
      confirmResolverRef.current = resolve;
      setConfirmState({ title, message, confirmText, cancelText, danger });
    });
  }, []);

  const closeConfirm = (result) => {
    if (confirmResolverRef.current) {
      confirmResolverRef.current(result);
      confirmResolverRef.current = null;
    }
    setConfirmState(null);
  };

  const getIcon = (type) => {
    if (type === 'success') return <FiCheckCircle size={17} />;
    if (type === 'error') return <FiAlertCircle size={17} />;
    if (type === 'warning') return <FiAlertTriangle size={17} />;
    return <FiInfo size={17} />;
  };

  return (
    <ToastContext.Provider value={{ showToast, confirmDialog }}>
      {children}

      {/* Toast stack */}
      <div className="tb-toast-stack" aria-live="polite">
        {toasts.map(toast => (
          <div key={toast.id} className={`tb-toast ${toast.type}`}>
            <span className="tb-toast-icon">{getIcon(toast.type)}</span>
            <span className="tb-toast-msg">{toast.message}</span>
            <button className="tb-toast-close" onClick={() => removeToast(toast.id)} aria-label="Close">
              <FiX size={14} />
            </button>
          </div>
        ))}
      </div>

      {/* Confirm modal */}
      {confirmState && (
        <div className="tb-confirm-overlay" onClick={() => closeConfirm(false)}>
          <div className="tb-confirm-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className={`tb-confirm-icon ${confirmState.danger ? 'danger' : ''}`}>
              <FiAlertTriangle size={22} />
            </div>
            <h3 className="tb-confirm-title">{confirmState.title}</h3>
            {confirmState.message && <p className="tb-confirm-message">{confirmState.message}</p>}
            <div className="tb-confirm-actions">
              <button type="button" className="btn-secondary" onClick={() => closeConfirm(false)}>
                {confirmState.cancelText}
              </button>
              <button
                type="button"
                className={confirmState.danger ? 'btn-danger' : 'btn-primary'}
                onClick={() => closeConfirm(true)}
                autoFocus
              >
                {confirmState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
