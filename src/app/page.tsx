'use client';

import { useCallback, useEffect, useState, Suspense } from 'react';
import type { Advisor, Store, UserRole, Vehicle } from '@/lib/types';
import { resolveStoreByCode } from '@/lib/data';
import StoreSelector from '@/components/store-selector';
import Dashboard from '@/components/dashboard';
import AdvisorSelectorDialog from '@/components/advisor-selector-dialog';
import { DashboardLoadingSkeleton } from '@/components/dashboard/dashboard-loading-skeleton';
import { useFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { isLocalDemoClient } from '@/lib/local-demo/config';
import { clearStoreSession, revokeManagerAccess } from '@/app/auth/actions';
import { DDHUB_KEYS, setSessionItem, clearDdhubSession } from '@/lib/auth/session-keys';
import { seedDemoStoreIfNeeded } from '@/lib/demo-seed';
import { useHomeSession } from '@/hooks/home/use-home-session';
import { useStoreData } from '@/hooks/home/use-store-data';
import { useAdvisorSession } from '@/hooks/home/use-advisor-session';
import { useAdvisorPreferences } from '@/hooks/home/use-advisor-preferences';
import { useDashboardPolicies } from '@/hooks/home/use-dashboard-policies';
import { useLocalDemoStore } from '@/local-demo/store';

function HomePageContent() {
  const { auth, user, isUserLoading, firestore } = useFirebase();
  const { currentStore, setCurrentStore, userRole, setUserRole, isLoading } = useHomeSession();

  const {
    advisors,
    setAdvisors,
    vehicles,
    setVehicles,
    driveLogs,
    fsdOrders,
    areAdvisorsLoading,
    areVehiclesLoading,
    areDriveLogsLoading,
    isAdvisorsFallbackLoading,
    todaysScheduledDrivesCount,
  } = useStoreData(currentStore);

  const {
    currentAdvisor,
    setCurrentAdvisor,
    isAdvisorDialogOpen,
    setAdvisorDialogOpen,
    isSwitchingAdvisor,
    setIsSwitchingAdvisor,
  } = useAdvisorSession({ currentStore, advisors, areAdvisorsLoading });

  useAdvisorPreferences(currentAdvisor);

  useDashboardPolicies({
    vehicles,
    driveLogs,
    currentAdvisor,
    currentStore,
    userRole,
  });

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.location.protocol === 'http:' &&
      !window.location.hostname.includes('localhost')
    ) {
      window.location.protocol = 'https:';
    }
  }, []);

  useEffect(() => {
    if (isLocalDemoClient()) return;
    if (!isUserLoading && !user && auth) {
      initiateAnonymousSignIn(auth);
    }
  }, [isUserLoading, user, auth]);

  useEffect(() => {
    if (isLocalDemoClient()) return;
    if (!firestore || !currentStore || !user) return;
    if (typeof window === 'undefined' || sessionStorage.getItem(DDHUB_KEYS.demoMode) !== 'true') return;

    let cancelled = false;
    void seedDemoStoreIfNeeded(firestore, currentStore.code).then(() => {
      if (!cancelled) {
        /* seeded */
      }
    });
    return () => {
      cancelled = true;
    };
  }, [firestore, currentStore, user]);

  const handleStoreSelect = (
    storeCode: string,
    options?: { demo?: boolean },
  ): boolean => {
    const storeData = resolveStoreByCode(storeCode);
    if (!storeData) {
      console.error('[store] Unknown store code:', storeCode);
      return false;
    }
    if (options?.demo) {
      setSessionItem(DDHUB_KEYS.demoMode, 'true');
    }
    setCurrentStore({ ...storeData, advisors: [], vehicles: [] } as Store);
    setUserRole('advisor');
    setSessionItem(DDHUB_KEYS.store, storeData.code);
    sessionStorage.removeItem('notified-overdue-vehicles');
    return true;
  };

  const handleAdvisorSelect = (advisor: Advisor) => {
    setCurrentAdvisor(advisor);
    setSessionItem(DDHUB_KEYS.advisor, advisor.id);
    handleSetUserRole('advisor');
    setAdvisorDialogOpen(false);
    if (isSwitchingAdvisor) setIsSwitchingAdvisor(false);
  };

  const clearStore = () => {
    setCurrentStore(null);
    setCurrentAdvisor(null);
    setAdvisors([]);
    setVehicles([]);
    clearDdhubSession();
    handleSetUserRole('advisor');
    void clearStoreSession().finally(() => {
      // Hard navigate to the app entry URL (store selection / first-visit screen)
      if (typeof window !== 'undefined') {
        window.location.assign('/');
      }
    });
  };

  const handleSetUserRole = useCallback((role: UserRole) => {
    setUserRole(role);
    setSessionItem(DDHUB_KEYS.role, role);
    if (role === 'advisor') void revokeManagerAccess();
  }, [setUserRole]);

  const handleVehicleUpdate = useCallback(
    (updatedVehicle: Partial<Vehicle> & { id: string }) => {
      setVehicles((prev) =>
        prev.map((v) => (v.id === updatedVehicle.id ? { ...v, ...updatedVehicle } : v))
      );
    },
    [setVehicles]
  );

  const handleAdvisorUpdate = (updatedAdvisors: Advisor[]) => {
    setAdvisors(updatedAdvisors);
    if (currentAdvisor) {
      const updatedSelf = updatedAdvisors.find((a) => a.id === currentAdvisor.id);
      if (updatedSelf) setCurrentAdvisor(updatedSelf);
    }
  };

  const handleAdvisorPatch = useCallback((patch: Partial<Advisor>) => {
    setCurrentAdvisor((prev) => {
      if (!prev) return prev;
      if (isLocalDemoClient()) {
        useLocalDemoStore.getState().patchAdvisor(prev.id, patch);
      }
      return { ...prev, ...patch };
    });
  }, []);

  // Note: a missing advisor is not a loading state. The advisor selector
  // below handles it; gating on it here trapped returning sessions whose
  // saved advisor no longer exists on the skeleton forever.
  const pageIsLoading =
    isLoading ||
    (!isLocalDemoClient() && isUserLoading) ||
    (currentStore && (areAdvisorsLoading || areVehiclesLoading));

  const [loadTimedOut, setLoadTimedOut] = useState(false);
  useEffect(() => {
    if (!pageIsLoading) {
      setLoadTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => setLoadTimedOut(true), 10000);
    return () => window.clearTimeout(timer);
  }, [pageIsLoading]);

  if (pageIsLoading && loadTimedOut) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-4 text-center" role="alert">
          <h1 className="text-xl font-semibold">This is taking longer than it should</h1>
          <p className="text-sm text-muted-foreground">
            Your saved session may be stale. Try again, or reset the session
            and start from the demo store.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-11 rounded-md bg-primary px-5 py-2 font-medium text-primary-foreground"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={clearStore}
              className="min-h-11 rounded-md border px-5 py-2 font-medium"
            >
              Reset session
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (pageIsLoading) {
    return <DashboardLoadingSkeleton />;
  }

  return (
    <main id="main-content" className="min-h-screen bg-background">
      {!currentStore ? (
        <StoreSelector onStoreSelect={handleStoreSelect} />
      ) : !currentAdvisor ? (
        <AdvisorSelectorDialog
          isOpen
          advisors={advisors}
          onAdvisorSelect={handleAdvisorSelect}
          onBack={clearStore}
          isLoading={areAdvisorsLoading && !isAdvisorsFallbackLoading && advisors.length === 0}
          storeCode={currentStore.code}
        />
      ) : (
        <>
          <Dashboard
            store={currentStore}
            advisor={currentAdvisor}
            vehicles={vehicles}
            advisors={advisors}
            driveLogs={driveLogs ?? []}
            driveLogsLoading={areDriveLogsLoading}
            fsdOrders={fsdOrders}
            userRole={userRole}
            setUserRole={handleSetUserRole}
            onStoreChange={clearStore}
            onVehicleUpdate={handleVehicleUpdate}
            onSwitchAdvisor={() => {
              setIsSwitchingAdvisor(true);
              setAdvisorDialogOpen(true);
            }}
            todaysScheduledDrivesCount={todaysScheduledDrivesCount}
            onAdvisorsUpdate={handleAdvisorUpdate}
            onVehiclesUpdate={setVehicles}
            onAdvisorPatch={handleAdvisorPatch}
          />
          <AdvisorSelectorDialog
            isOpen={isAdvisorDialogOpen}
            advisors={advisors}
            onAdvisorSelect={handleAdvisorSelect}
            onBack={clearStore}
            allowClose={!isSwitchingAdvisor && !!currentAdvisor}
            onClose={() => {
              setAdvisorDialogOpen(false);
              if (isSwitchingAdvisor) setIsSwitchingAdvisor(false);
            }}
          />
        </>
      )}
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<DashboardLoadingSkeleton />}>
      <HomePageContent />
    </Suspense>
  );
}
