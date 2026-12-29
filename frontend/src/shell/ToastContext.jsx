import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const ToastContext = createContext(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }) {
  const [notice, setNotice] = useState(null);
  const timer = useRef(null);
  const dismiss = useCallback(() => {
    clearTimeout(timer.current);
    setNotice(null);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const toast = useCallback((text, type = "info") => {
    clearTimeout(timer.current);
    setNotice({ text, type });
    timer.current = setTimeout(dismiss, type === "success" ? 3500 : 3000);
  }, [dismiss]);

  const success = notice?.type === "success";
  return (
    <ToastContext.Provider value={toast}>
      {children}
      {createPortal(
        <div className="fixed inset-x-4 bottom-6 z-[100000] flex justify-center pointer-events-none" role="status" aria-live="polite" aria-atomic="true">
          {notice && (
            <div className={`pointer-events-auto flex items-center gap-3 max-w-full sm:max-w-md rounded-xl border px-4 py-3 text-sm shadow-xl ${
              success ? "border-emerald-200 bg-white text-emerald-950" : "border-slate-700 bg-slate-900 text-white"
            }`}>
              {success && <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-700 text-white text-lg">✓</span>}
              <div className="min-w-0 break-words">
                {success && <strong className="block text-emerald-800">Success</strong>}
                {notice.text}
              </div>
              <button type="button" className="shrink-0 rounded px-2 py-1 text-xl hover:bg-black/10" aria-label="Dismiss message" onClick={dismiss}>×</button>
            </div>
          )}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}
