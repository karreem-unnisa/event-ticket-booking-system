export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatEventDate(isoString: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(isoString));
}

export function toLocalDateTimeInput(isoString: string): string {
  const date = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const CATEGORY_STYLES: Record<string, { badge: string; gradient: string }> = {
  concert: {
    badge: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
    gradient: 'from-fuchsia-500/20 via-purple-500/10 to-transparent',
  },
  conference: {
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    gradient: 'from-sky-500/20 via-indigo-500/10 to-transparent',
  },
  sports: {
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    gradient: 'from-emerald-500/20 via-teal-500/10 to-transparent',
  },
  theatre: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    gradient: 'from-amber-500/20 via-orange-500/10 to-transparent',
  },
};

export function getCategoryStyle(category: string) {
  return (
    CATEGORY_STYLES[category.toLowerCase()] ?? {
      badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
      gradient: 'from-indigo-500/20 via-slate-500/10 to-transparent',
    }
  );
}
