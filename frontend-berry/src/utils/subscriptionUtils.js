import moment from 'moment';

/**
 * Período de carência em dias corridos após o vencimento da assinatura.
 */
export const GRACE_PERIOD_DAYS = 5;

/**
 * Dias antes do vencimento para exibir aviso de pré-expiração.
 */
export const PRE_EXPIRATION_DAYS = 3;

/**
 * Verifica se a empresa é superadmin (companyId === 1).
 * @param {Object} user - Objeto do usuário
 * @returns {boolean}
 */
export function isSuperAdmin(user) {
  if (!user) return false;
  return user.companyId === 1 || (user.company && user.company.id === 1);
}

/**
 * Calcula o estado da assinatura de um usuário.
 *
 * - Superadmin, user/company nulo ou dueDate nulo → active
 * - now <= dueDate e dueDate - now <= 3 dias → pre_expiration
 * - now <= dueDate → active
 * - now > dueDate e now <= dueDate + 5 dias → grace
 * - now > dueDate + 5 dias → blocked
 *
 * @param {Object} user - Objeto do usuário com company.dueDate
 * @returns {{ status: 'active'|'pre_expiration'|'grace'|'blocked', daysRemaining: number, dueDate: string|null }}
 */
export function getSubscriptionState(user) {
  const activeDefault = { status: 'active', daysRemaining: 0, dueDate: null };

  if (!user || !user.company) return activeDefault;
  if (isSuperAdmin(user)) return activeDefault;

  const dueDate = user.company.dueDate;
  if (!dueDate) return activeDefault;

  const dueMoment = moment(dueDate);
  const now = moment();
  const formattedDueDate = dueMoment.format('DD/MM/YYYY');

  // Assinatura ainda ativa (não vencida)
  if (now.isSameOrBefore(dueMoment, 'day')) {
    const daysUntilExpiry = dueMoment.diff(now, 'days');
    if (daysUntilExpiry <= PRE_EXPIRATION_DAYS) {
      return { status: 'pre_expiration', daysRemaining: daysUntilExpiry, dueDate: formattedDueDate };
    }
    return { status: 'active', daysRemaining: 0, dueDate: formattedDueDate };
  }

  // Calcula dias desde o vencimento
  const daysSinceExpiry = now.diff(dueMoment, 'days');

  // Dentro do período de carência
  if (daysSinceExpiry <= GRACE_PERIOD_DAYS) {
    const daysRemaining = GRACE_PERIOD_DAYS - daysSinceExpiry;
    return { status: 'grace', daysRemaining, dueDate: formattedDueDate };
  }

  // Bloqueio total
  return { status: 'blocked', daysRemaining: 0, dueDate: formattedDueDate };
}
