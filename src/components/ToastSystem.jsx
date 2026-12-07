import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState
} from 'react';
import { createPortal } from 'react-dom';
import './ToastSystem.css';

const ToastContext = createContext(null);

const types = {
  error: { title: 'حدث خطأ', icon: '!' },
  success: { title: 'تم بنجاح', icon: '✓' },
  warning: { title: 'تنبيه', icon: '!' },
  info: { title: 'معلومة', icon: 'i' }
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());
  const nextId = useRef(0);

  const dismissToast = useCallback((id) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setToasts(items => items.filter(item => item.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'error', duration = 4000) => {
    const id = ++nextId.current;
    const safeType = types[type] ? type : 'info';
    const safeDuration = Math.max(1000, Number(duration) || 4000);

    setToasts(items => [
      ...items,
      { id, message: String(message ?? ''), type: safeType, duration: safeDuration }
    ]);

    timers.current.set(
      id,
      window.setTimeout(() => dismissToast(id), safeDuration)
    );

    return id;
  }, [dismissToast]);

  useEffect(() => {
    const originalAlert = window.alert;

    const wrappedAlert = (message) => {
      showToast(message, 'error');
    };

    window.alert = wrappedAlert;
    window.voxmToast = showToast;

    return () => {
      if (window.alert === wrappedAlert) window.alert = originalAlert;
      if (window.voxmToast === showToast) delete window.voxmToast;
      timers.current.forEach(timer => clearTimeout(timer));
      timers.current.clear();
    };
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {createPortal(
        <div className="voxm-toast-container" aria-live="polite">
          {toasts.map(toast => (
            <div
              key={toast.id}
              className={`voxm-toast voxm-toast-${toast.type}`}
              role={toast.type === 'error' ? 'alert' : 'status'}
            >
              <div className="voxm-toast-content">
                <span className="voxm-toast-icon">
                  {types[toast.type].icon}
                </span>
                <div className="voxm-toast-text">
                  <strong>{types[toast.type].title}</strong>
                  <p>{toast.message}</p>
                </div>
                <button
                  type="button"
                  className="voxm-toast-close"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="إغلاق التنبيه"
                >
                  ×
                </button>
              </div>
              <div
                className="voxm-toast-progress"
                style={{ '--toast-duration': `${toast.duration}ms` }}
              />
            </div>
          ))}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be inside ToastProvider');
  return context;
}
