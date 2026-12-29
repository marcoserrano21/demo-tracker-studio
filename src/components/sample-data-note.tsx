import { DEMO_STORE_CODE } from '@/lib/demo-store';

/** In-panel honesty label: shown only in the sample demo store. */
export function SampleDataNote({ storeCode }: { storeCode?: string }) {
  if (storeCode !== DEMO_STORE_CODE) return null;
  return (
    <p className="text-xs font-medium text-muted-foreground" role="note">
      Sample data · seeded demo store, not live operations
    </p>
  );
}
