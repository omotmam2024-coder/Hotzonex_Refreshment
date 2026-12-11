import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Icon } from "../components/ui/Icon.jsx";

const ToastCtx = createContext(() => {});

/** flash(message, tone?) shows a short confirmation; tone "error" stays longer. */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef();
  const flash = useCallback((text, tone = "ok") => {
    clearTimeout(timer.current);
    setToast({ text, tone });
    timer.current = setTimeout(() => setToast(null), tone === "error" ? 6000 : 2400);
  }, []);
  return (
    <ToastCtx.Provider value={flash}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toast && (
          <div className={`toast toast--${toast.tone}`}>
            <Icon name={toast.tone === "error" ? "alert" : "check"} size={16} /> {toast.text}
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);
