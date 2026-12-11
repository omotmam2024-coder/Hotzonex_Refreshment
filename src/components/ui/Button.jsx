import { Icon } from "./Icon.jsx";

/** variant: primary | danger | quiet | pay | dashed ; size: sm */
export function Button({ variant, size, block, icon, busy, children, className = "", type = "button", ...rest }) {
  const cls = ["btn", variant && `btn--${variant}`, size && `btn--${size}`, block && "btn--block", className].filter(Boolean).join(" ");
  return (
    <button type={type} className={cls} disabled={busy || rest.disabled} {...rest}>
      {busy ? <span className="spinner spinner--sm" /> : icon && <Icon name={icon} size={size === "sm" ? 15 : 17} />}
      {children}
    </button>
  );
}

export function IconButton({ icon, label, danger, onClick, size = 16 }) {
  return (
    <button type="button" className={`icon-btn${danger ? " icon-btn--danger" : ""}`} title={label} aria-label={label}
      onClick={e => { e.stopPropagation(); onClick?.(e); }}>
      <Icon name={icon} size={size} />
    </button>
  );
}

/** Print / edit / delete buttons for a row, each shown only when its handler is given. */
export function RowActions({ onPrint, onEdit, onDelete, chevron }) {
  return (
    <>
      {onPrint && <IconButton icon="print" label="Print" onClick={onPrint} />}
      {onEdit && <IconButton icon="edit" label="Edit" onClick={onEdit} />}
      {onDelete && <IconButton icon="trash" label="Delete" danger onClick={onDelete} />}
      {chevron && <span className="icon-btn hide-mobile" aria-hidden="true"><Icon name="chevron" size={16} /></span>}
    </>
  );
}
