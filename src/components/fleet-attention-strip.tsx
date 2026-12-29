'use client';

import type { Vehicle } from '@/lib/types';
import { AlertTriangle, BatteryLow, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface FleetAttentionStripProps {
  vehicles: Vehicle[];
  onFilterStatus?: (status: 'low-battery' | 'overdue' | 'Needs Attention') => void;
  activeFilter?: string | null;
}

export function FleetAttentionStrip({
  vehicles,
  onFilterStatus,
  activeFilter,
}: FleetAttentionStripProps) {
  const lowBattery = vehicles.filter(
    (v) => !v.sold && v.status !== 'Sold' && v.batteryLevel < 30,
  );
  const overdue = vehicles.filter((v) => v.overdue && v.status === 'On Demo');
  const needsAttention = vehicles.filter((v) => v.status === 'Needs Attention');

  if (lowBattery.length === 0 && overdue.length === 0 && needsAttention.length === 0) {
    return null;
  }

  const chips = [
    {
      id: 'low-battery' as const,
      count: lowBattery.length,
      label: 'Low battery',
      icon: BatteryLow,
      className: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
    },
    {
      id: 'overdue' as const,
      count: overdue.length,
      label: 'Overdue',
      icon: Clock,
      className: 'bg-orange-500/15 text-orange-800 dark:text-orange-300',
    },
    {
      id: 'Needs Attention' as const,
      count: needsAttention.length,
      label: 'Needs attention',
      icon: AlertTriangle,
      className: 'bg-red-500/15 text-red-800 dark:text-red-300',
    },
  ].filter((c) => c.count > 0);

  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-xl border border-border/40 bg-muted/20 px-3 py-2.5"
      role="status"
      aria-label="Fleet attention items"
    >
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mr-1">
        Attention
      </span>
      {chips.map((chip) => {
        const Icon = chip.icon;
        const isActive = activeFilter === chip.id;
        return (
          <Button
            key={chip.id}
            type="button"
            variant="outline"
            size="sm"
            className={cn(
              'min-h-11 gap-1.5 rounded-lg border-transparent text-xs font-medium',
              chip.className,
              isActive && 'bg-primary text-primary-foreground hover:bg-primary',
            )}
            onClick={() => onFilterStatus?.(chip.id)}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden />
            {chip.count} {chip.label}
          </Button>
        );
      })}
    </div>
  );
}
