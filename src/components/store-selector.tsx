
'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useToast } from '@/hooks/use-toast';
import { regions as allRegions, loginStores as allStores } from '@/lib/data';
import { isHideStorePasswordLogin } from '@/lib/local-demo/config';
import { Input } from './ui/input';
import { verifyStoreAccess, tryDemoStoreAccess } from '@/app/auth/actions';
import { invokeServerAction } from '@/lib/server-action-client';
import { DDHUB_KEYS, setSessionItem, removeSessionItem } from '@/lib/auth/session-keys';
import { HubLogo, PRODUCT_SUBTITLE } from './hub-logo';
import { Loader2, Sparkles, ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface StoreSelectorProps {
  onStoreSelect: (storeCode: string, options?: { demo?: boolean }) => boolean;
}

export default function StoreSelector({ onStoreSelect }: StoreSelectorProps) {
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedStore, setSelectedStore] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [showStoreLogin, setShowStoreLogin] = useState(false);
  const [showSwipeHint, setShowSwipeHint] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const { toast } = useToast();
  const hideStoreLogin = isHideStorePasswordLogin();

  useEffect(() => {
    const checkScrollable = () => {
      setShowSwipeHint(
        window.innerWidth < 768 &&
          document.documentElement.scrollHeight > window.innerHeight + 16
      );
    };
    const handleScroll = () => {
      if (window.scrollY > 8) {
        setHasScrolled(true);
      }
    };
    checkScrollable();
    window.addEventListener('resize', checkScrollable);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', checkScrollable);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const filteredStores = useMemo(() => {
    if (!selectedRegion) return [];
    return allStores.filter((store) => store.region === selectedRegion);
  }, [selectedRegion]);

  const handleRegionChange = (regionCode: string) => {
    setSelectedRegion(regionCode);
    setSelectedStore('');
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore) {
      toast({ title: 'Error', description: 'Please select a store.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await invokeServerAction(() =>
        verifyStoreAccess(selectedStore, password)
      );
      if (result.success) {
        removeSessionItem(DDHUB_KEYS.demoMode);
        const entered = onStoreSelect(selectedStore);
        if (!entered) {
          toast({
            title: 'Error',
            description: 'That store could not be opened. Refresh and try again.',
            variant: 'destructive',
          });
        }
      } else {
        toast({
          title: 'Error',
          description: result.error ?? 'Incorrect password for this store.',
          variant: 'destructive',
        });
      }
    } catch {
      toast({
        title: 'Connection error',
        description: 'Could not reach the server. Refresh the page and try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTryDemo = async () => {
    setIsDemoLoading(true);
    try {
      const result = await invokeServerAction(tryDemoStoreAccess);
      if (result.success && result.storeCode) {
        setSessionItem(DDHUB_KEYS.demoMode, 'true');
        const entered = onStoreSelect(result.storeCode, { demo: true });
        if (entered) {
          toast({
            title: 'Demo ready',
            description: 'Pick an advisor, then use Find: Grid, Compact, List, or Carousel above the fleet.',
          });
        } else {
          removeSessionItem(DDHUB_KEYS.demoMode);
          toast({
            title: 'Demo unavailable',
            description: 'Could not open the demo store. Refresh and try again.',
            variant: 'destructive',
          });
        }
      } else {
        toast({
          title: 'Demo unavailable',
          description: result.error ?? 'Could not start demo session.',
          variant: 'destructive',
        });
      }
    } catch {
      toast({
        title: 'Connection error',
        description: 'Could not reach the server. Refresh the page and try again.',
        variant: 'destructive',
      });
    } finally {
      setIsDemoLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:p-8">
      <div className="mb-8 flex w-full max-w-md flex-col items-center text-center">
        <HubLogo className="mb-4" />
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Demo Drive Hub
        </h1>
        <p className="mt-1.5 text-sm font-medium text-muted-foreground sm:text-base">
          {PRODUCT_SUBTITLE}
        </p>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Pilot data showed showroom demos averaged 57 minutes instead of the 30 assumed. See live availability and check vehicles in or out in seconds.
        </p>
        <dl className="mt-6 grid w-full grid-cols-3 gap-3 border-y border-border/60 py-3 text-center">
          <div>
            <dt className="text-sm font-semibold text-foreground">147 drives</dt>
            <dd className="mt-0.5 text-[11px] text-muted-foreground">Pilot observation</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-foreground">15 advisors</dt>
            <dd className="mt-0.5 text-[11px] text-muted-foreground">Onboarded in 2 weeks</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-foreground">Sample data</dt>
            <dd className="mt-0.5 text-[11px] text-muted-foreground">Isolated demo store</dd>
          </div>
        </dl>
      </div>

      <Card className="w-full max-w-md border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl">Get started</CardTitle>
          <CardDescription>
            Explore an isolated demo store with sample advisors, vehicles, and drive history. No account needed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            type="button"
            variant="default"
            size="lg"
            className="h-12 min-h-[48px] w-full rounded-xl text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-foreground focus-visible:ring-offset-0"
            onClick={handleTryDemo}
            disabled={isDemoLoading || isSubmitting}
          >
            {isDemoLoading ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-5 w-5" />
            )}
            Try Demo Store
          </Button>

          {!hideStoreLogin && (
          <Collapsible open={showStoreLogin} onOpenChange={setShowStoreLogin}>
            <CollapsibleTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                className="min-h-[44px] w-full justify-between rounded-xl text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-0"
              >
                Store password login
                <ChevronDown className={`h-4 w-4 transition-transform ${showStoreLogin ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-4 space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="region-select">Region</Label>
              <Select value={selectedRegion} onValueChange={handleRegionChange}>
                <SelectTrigger id="region-select" className="min-h-[44px] focus:ring-inset focus:ring-offset-0">
                  <SelectValue placeholder="Select a region" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(allRegions).map(([code, name]) => (
                    <SelectItem key={code} value={code}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="store-select">Store Location</Label>
              <Select value={selectedStore} onValueChange={setSelectedStore} disabled={!selectedRegion}>
                <SelectTrigger id="store-select" className="min-h-[44px] focus:ring-inset focus:ring-offset-0">
                  <SelectValue placeholder="Select a store" />
                </SelectTrigger>
                <SelectContent>
                  {filteredStores.map((store) => (
                    <SelectItem key={store.code} value={store.code}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="store-password">Store Password</Label>
              <Input
                id="store-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={!selectedStore}
                required
                autoComplete="current-password"
                className="min-h-[44px] focus-visible:ring-inset focus-visible:ring-offset-0"
              />
            </div>
            <Button
              type="submit"
              className="min-h-[44px] w-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-foreground focus-visible:ring-offset-0"
              disabled={!selectedStore || !password || isSubmitting}
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Enter Store
            </Button>
          </form>
            </CollapsibleContent>
          </Collapsible>
          )}
        </CardContent>
      </Card>

      <footer className="mt-8 flex w-full max-w-md flex-col items-center gap-3 text-center">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Independent portfolio project. Not affiliated with or endorsed by any automotive manufacturer.
        </p>
        <nav aria-label="Site links" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <Link
            href="/about"
            className="inline-flex min-h-[44px] items-center rounded-md px-2 underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-0"
          >
            About
          </Link>
          <Link
            href="/privacy"
            className="inline-flex min-h-[44px] items-center rounded-md px-2 underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-0"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="inline-flex min-h-[44px] items-center rounded-md px-2 underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-0"
          >
            Terms
          </Link>
          <Link
            href="/contact"
            className="inline-flex min-h-[44px] items-center rounded-md px-2 underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-0"
          >
            Contact
          </Link>
        </nav>
      </footer>

      {showSwipeHint && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-md bg-background/90 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur-sm transition-opacity duration-300 md:hidden ${
            hasScrolled ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <span>Swipe down</span>
            <ChevronDown className="h-3.5 w-3.5 animate-bounce motion-reduce:animate-none" />
          </span>
        </div>
      )}
    </div>
  );
}
