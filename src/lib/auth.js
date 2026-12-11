import { sbFetch, enc } from "./db.js";

// Logs in against the app_users table (unchanged from the original app).
export const login = (email, password) =>
  sbFetch(`/app_users?email=eq.${enc(email)}&password=eq.${enc(password)}&active=eq.true`);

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
