import { sbFetch } from "./db.js";

// Signs in through the app_login() database function: passwords are bcrypt-hashed and the
// app_users table itself is never readable with the public key (see supabase/schema.sql).
export const login = (email, password) =>
  sbFetch(`/rpc/app_login`, { method: "POST", body: JSON.stringify({ p_email: email, p_password: password }) });

export const ROLES = {
  admin:   { label: "Admin",   tone: "teal",   canDelete: true,  canEdit: true  },
  manager: { label: "Manager", tone: "blue",   canDelete: false, canEdit: true  },
  staff:   { label: "Staff",   tone: "amber",  canDelete: false, canEdit: true  },
  viewer:  { label: "Viewer",  tone: "violet", canDelete: false, canEdit: false },
};
export const roleOf = user => ROLES[user?.role] || ROLES.viewer;
export const canDo = (user, perm) => Boolean(user && ROLES[user.role]?.[perm]);

const SESSION_KEY = "hzx_stock_user";
export const session = {
  save:  u => { try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(u)); } catch { /* private mode */ } },
  load:  () => { try { const s = sessionStorage.getItem(SESSION_KEY); return s ? JSON.parse(s) : null; } catch { return null; } },
  clear: () => { try { sessionStorage.removeItem(SESSION_KEY); } catch { /* private mode */ } },
};
