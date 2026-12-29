'use client';

import { useState } from 'react';
import { Check, Loader2, RotateCcw } from 'lucide-react';
import { Button } from './ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './ui/alert-dialog';
import { useFirebase } from '@/firebase';
import { useLocalDemoStore } from '@/local-demo/store';
import { DEMO_STORE_CODE } from '@/lib/demo-store';
import { resetDemoStore } from '@/lib/demo-seed';
import { useToast } from '@/hooks/use-toast';

/**
 * Demo store only. Resets sample vehicles and drives to the seeded state
 * so every tab describes the same sample fleet again.
 */
export function ResetSampleFleet({ storeCode }: { storeCode: string }) {
  const { firestore, isLocalDemo } = useFirebase();
  const resetFixture = useLocalDemoStore((s) => s.resetFixture);
  const { toast } = useToast();
  const [state, setState] = useState<'idle' | 'resetting' | 'done'>('idle');

  if (storeCode !== DEMO_STORE_CODE) return null;

  const handleReset = async () => {
    setState('resetting');
    try {
      if (isLocalDemo) {
        resetFixture();
      } else if (firestore) {
        const ok = await resetDemoStore(firestore, storeCode);
        if (!ok) throw new Error('Reset is only available in the demo store.');
      } else {
        throw new Error('Sample data is still loading. Try again in a moment.');
      }
      setState('done');
      toast({
        title: 'Sample fleet reset',
        description: 'Vehicles and sample drives are back to the seeded state.',
      });
      window.setTimeout(() => setState('idle'), 2400);
    } catch (error) {
      setState('idle');
      toast({
        variant: 'destructive',
        title: 'Reset failed',
        description: error instanceof Error ? error.message : 'Could not reset the sample fleet.',
      });
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 shrink-0"
          disabled={state !== 'idle'}
          aria-live="polite"
        >
          {state === 'resetting' ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          ) : state === 'done' ? (
            <Check className="mr-2 h-4 w-4" aria-hidden />
          ) : (
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
          )}
          {state === 'done' ? 'Sample fleet reset' : 'Reset sample fleet'}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset the sample fleet?</AlertDialogTitle>
          <AlertDialogDescription>
            Sample vehicles, drives, and bookings return to the seeded demo state.
            This only affects the demo store sample data.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11">Cancel</AlertDialogCancel>
          <AlertDialogAction className="min-h-11" onClick={handleReset}>
            Reset sample fleet
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
