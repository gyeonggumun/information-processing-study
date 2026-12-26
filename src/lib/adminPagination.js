import { APP_ROLES } from './appRoles.js';

export const ADMIN_PAGE_SIZE = 10;

export function parseManagedUsersPage(data) {
  const counts = data?.counts;
  if (!Array.isArray(data?.accounts) || data.accounts.length > ADMIN_PAGE_SIZE
    || data.accounts.some(account => typeof account?.user_id !== 'string' || !account.user_id.trim()
      || !APP_ROLES.includes(account.app_role) || !account.created_at
      || (account.email != null && typeof account.email !== 'string'))
    || new Set(data.accounts.map(account => account.user_id)).size !== data.accounts.length
    || typeof data.has_more !== 'boolean'
    || !['total', 'user', 'pro', 'admin'].every((key) => Number.isSafeInteger(counts?.[key]) && counts[key] >= 0)
    || counts.total !== counts.user + counts.pro + counts.admin
    || counts.total < data.accounts.length + Number(data.has_more)
    || (data.has_more && data.accounts.length !== ADMIN_PAGE_SIZE)) {
    throw new Error('Invalid managed users page');
  }
  const last = data.accounts.at(-1);
  return {
    accounts: data.accounts,
    counts,
    nextCursor: data.has_more ? { user_id: last.user_id, created_at: last.created_at } : null,
  };
}
