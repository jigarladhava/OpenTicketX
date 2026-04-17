export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount == null) return '₹0';
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

export function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  return `${hours.toFixed(1)}h`;
}

export function prettifyEnum(value: string | null | undefined): string {
  if (!value) return '-';
  return value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function classNames(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function getInitials(firstName: string, lastName: string): string {
  return `${firstName?.charAt(0) ?? ''}${lastName?.charAt(0) ?? ''}`.toUpperCase();
}

export const PRIORITY_COLORS: Record<string, string> = {
  LOW: 'default',
  MEDIUM: 'blue',
  HIGH: 'orange',
  CRITICAL: 'red',
};

export const STATUS_COLORS: Record<string, string> = {
  NEW: 'blue',
  ASSIGNED: 'cyan',
  SITE_VISIT_STARTED: 'geekblue',
  UNDER_RECTIFICATION: 'orange',
  WAITING: 'gold',
  RESOLVED: 'green',
  VERIFIED: 'lime',
  CLOSED: 'default',
};

export const CONTRACT_STATUS_COLORS: Record<string, string> = {
  DRAFT: 'default',
  ACTIVE: 'green',
  EXPIRED: 'orange',
  TERMINATED: 'red',
};

export const SLA_STATUS_COLORS: Record<string, string> = {
  ON_TRACK: 'green',
  WARNING: 'orange',
  BREACHED: 'red',
};
