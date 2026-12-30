const PLATFORM_ADMIN = "Platform Admin";

/** The privileges that open a page. Any one of them is enough. */
const PAGES: Record<string, string[]> = {
  "/dashboard": ["view_dashboard"],
  "/organization": ["manage_agencies", "manage_organization_users", "manage_plans"],
  "/members": ["manage_members"],
  "/reports": ["view_dashboard"],
  "/announcements": ["manage_announcements"],
  "/audit-logs": ["view_audit_logs"],
};

// Some privileges exist both with and without this prefix
const bare = (name: string) => name.replace(/^platform_/, "");

/** Hides what a role cannot use. The API is what actually protects the data. */
export const hasPrivilege = (user: User | null, name: string) =>
  user?.role === PLATFORM_ADMIN ||
  !!user?.priviledges?.some((held) => bare(held) === bare(name));

export const canOpen = (user: User | null, path: string) => {
  const page = Object.keys(PAGES).find((href) => path === href || path.startsWith(`${href}/`));
  return !page || PAGES[page].some((name) => hasPrivilege(user, name));
};

/** Where to go after login. Everyone can open the subscription page. */
export const getHomePage = (user: User | null) =>
  Object.keys(PAGES).find((href) => canOpen(user, href)) ?? "/subscription";
