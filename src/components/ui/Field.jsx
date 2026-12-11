import { useId } from "react";

/** Label + control. Pass the control as children, or use <Input> props directly. */
export function Field({ label, hint, children, className = "", ...inputProps }) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      {label && <label className="field__label" htmlFor={id}>{label}</label>}
      {children ? children(id) : <Input id={id} {...inputProps} />}
      {hint && <div className="field__hint">{hint}</div>}
    </div>
  );
}

/** Text/number input. number=true gives a numeric keypad and right-aligned figures. */
export function Input({ number, size, className = "", onValue, placeholder, ...rest }) {
  const cls = ["input", size && `input--${size}`, number && size === "cell" && "input--num", className].filter(Boolean).join(" ");
  return (
    <input className={cls} {...(number ? { type: "number", inputMode: "decimal" } : {})}
      placeholder={placeholder ?? (number ? "0" : undefined)} {...rest} onChange={onValue ? e => onValue(e.target.value) : rest.onChange} />
  );
}
