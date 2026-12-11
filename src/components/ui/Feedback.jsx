import { Component } from "react";
import { Icon } from "./Icon.jsx";
import { Button } from "./Button.jsx";
import { canDo } from "../../lib/auth.js";
import { useApp } from "../../features/AppData.jsx";

export function EmptyState({ icon, title, children, action, inline }) {
  return (
    <div className={`empty${inline ? " empty--inline card" : ""}`}>
      {icon && <div className="empty__icon"><Icon name={icon} size={26} /></div>}
      {title && <div className="empty__title">{title}</div>}
      {children && <p className="empty__text">{children}</p>}
      {action}
    </div>
  );
}

export const Loading = () => <div className="loading"><span className="spinner" /> Loading your records…</div>;

/** Coloured message bar. tone "error" for failures; default is the amber warning. */
export function Banner({ icon = "alert", title, children, action, tone, className = "" }) {
  return (
    <div className={`banner${tone ? ` banner--${tone}` : ""} ${className}`} role={tone === "error" ? "alert" : undefined}>
      <Icon name={icon} size={20} />
      <div className="banner__body">
        {title && <div className="banner__title">{title}</div>}
        {children && <div className="banner__text">{children}</div>}
      </div>
      {action}
    </div>
  );
}

/** Renders children only when the signed-in user has the permission. */
export function Guard({ perm = "canEdit", fallback = null, children }) {
  const { user } = useApp();
  return canDo(user, perm) ? children : fallback;
}

export const NoAccess = ({ what }) => (
  <EmptyState icon="alert" title="View only">Your account can't {what}. Ask an admin or manager to change your role.</EmptyState>
);

export class ErrorBoundary extends Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <EmptyState icon="alert" title="This page hit an error" action={<Button variant="primary" onClick={() => this.setState({ err: null })}>Try again</Button>}>
        {this.state.err.message}
      </EmptyState>
    );
  }
}
