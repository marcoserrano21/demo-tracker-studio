
'use client';

import type { VehicleStatus } from '@/lib/types';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: VehicleStatus | 'Not Available';
  /** Extra detail shown for Scheduled (e.g. "Jul 29 · 2:00 PM"). */
  detail?: string;
}

export default function StatusBadge({ status, detail }: StatusBadgeProps) {
  const statusStyles: { [key in VehicleStatus | 'Not Available']: string } = {
    Available: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-transparent',
    'On Demo': 'bg-sky-500/20 text-sky-700 dark:text-sky-300 border-transparent',
    Charging: 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-transparent',
    Scheduled: 'bg-violet-500/20 text-violet-700 dark:text-violet-300 border-transparent',
    'Needs Attention': 'bg-red-500/20 text-red-700 dark:text-red-300 border-transparent',
    Sold: 'bg-muted text-muted-foreground border-transparent',
    'Not Available': 'bg-red-500/20 text-red-700 dark:text-red-300 border-transparent',
  };

  const label =
    status === 'Scheduled' && detail
      ? `Scheduled · ${detail}`
      : detail && status !== 'Scheduled'
        ? `${status} · ${detail}`
        : status;

  return (
    <Badge
      variant="outline"
      className={cn(
        'pointer-events-none max-w-full whitespace-normal rounded-md text-left leading-snug',
        statusStyles[status],
      )}
      title={label}
    >
      <span className="break-words">{label}</span>
    </Badge>
  );
}
