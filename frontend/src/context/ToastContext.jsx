import { createContext, useCallback, useState } from 'react';

export const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, variant = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="position-fixed bottom-0 end-0 p-3"
        style={{ zIndex: 2100, maxWidth: '380px', width: '100%' }}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`alert alert-${toast.variant === 'error' ? 'danger' : toast.variant} shadow-lg d-flex align-items-center justify-content-between mb-2 border-0`}
            role="alert"
            style={{
              backgroundColor:
                toast.variant === 'error'
                  ? 'var(--ea-danger)'
                  : toast.variant === 'warning'
                    ? 'var(--ea-warning)'
                    : 'var(--ea-ink)',
              color: '#ffffff',
              borderLeft: '4px solid var(--ea-gold)',
            }}
          >
            <span className="small fw-medium">{toast.message}</span>
            <button
              type="button"
              className="btn-close btn-close-white ms-2"
              aria-label="Close"
              onClick={() => removeToast(toast.id)}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
