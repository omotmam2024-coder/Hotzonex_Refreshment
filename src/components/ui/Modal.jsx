import { useEffect, useId } from "react";
import { Button } from "./Button.jsx";

/** Accessible dialog: closes on Escape and backdrop click. */
export function Modal({ title, onClose, children, footer, wide, headExtra }) {
  const titleId = useId();
  useEffect(() => {
    const k = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className={`modal${wide ? " modal--wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal__head row">
          <h2 className="modal__title spacer" id={titleId}>{title}</h2>
          {headExtra}
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>
  );
}

/** Yes/no confirmation built on Modal. */
export function ConfirmDialog({ title, children, confirmLabel = "Delete", onCancel, onConfirm }) {
  return (
    <Modal title={title} onClose={onCancel}
      footer={<><Button onClick={onCancel}>Keep it</Button><Button variant="danger" onClick={onConfirm} autoFocus>{confirmLabel}</Button></>}>
      {children}
    </Modal>
  );
}
