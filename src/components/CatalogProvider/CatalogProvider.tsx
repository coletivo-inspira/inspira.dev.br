"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getCatalogSnapshot } from "@/domain/catalog";
import type { CatalogSnapshot } from "@/domain/types";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  CATALOG_UPDATED_EVENT,
  fetchLiveCatalogSnapshot,
} from "@/lib/supabase/queries";

export type CatalogSource = "static-fallback" | "supabase-live";

export interface LiveCatalogContextValue {
  snapshot: CatalogSnapshot;
  source: CatalogSource;
  isLoading: boolean;
  refreshCatalog: () => Promise<void>;
}

const STATIC_SNAPSHOT = getCatalogSnapshot();

const DEFAULT_FALLBACK_CONTEXT: LiveCatalogContextValue = {
  snapshot: STATIC_SNAPSHOT,
  source: "static-fallback",
  isLoading: false,
  refreshCatalog: async () => {},
};

const LiveCatalogContext = createContext<LiveCatalogContextValue>(
  DEFAULT_FALLBACK_CONTEXT,
);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<CatalogSnapshot>(STATIC_SNAPSHOT);
  const [source, setSource] = useState<CatalogSource>("static-fallback");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const mountedRef = useRef<boolean>(true);

  const refreshCatalog = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      if (mountedRef.current) {
        setSnapshot(STATIC_SNAPSHOT);
        setSource("static-fallback");
        setIsLoading(false);
      }
      return;
    }

    if (mountedRef.current) {
      setIsLoading(true);
    }

    try {
      const liveSnapshot = await fetchLiveCatalogSnapshot();
      if (!mountedRef.current) return;

      if (
        liveSnapshot &&
        liveSnapshot.chapters.length > 0 &&
        liveSnapshot.initiatives.length > 0
      ) {
        setSnapshot(liveSnapshot);
        setSource("supabase-live");
      } else {
        setSnapshot(STATIC_SNAPSHOT);
        setSource("static-fallback");
      }
    } catch {
      if (mountedRef.current) {
        setSnapshot(STATIC_SNAPSHOT);
        setSource("static-fallback");
      }
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refreshCatalog();

    const handleCatalogUpdated = () => {
      void refreshCatalog();
    };

    if (typeof window !== "undefined") {
      window.addEventListener(CATALOG_UPDATED_EVENT, handleCatalogUpdated);
    }

    return () => {
      mountedRef.current = false;
      if (typeof window !== "undefined") {
        window.removeEventListener(CATALOG_UPDATED_EVENT, handleCatalogUpdated);
      }
    };
  }, [refreshCatalog]);

  const value = useMemo<LiveCatalogContextValue>(
    () => ({
      snapshot,
      source,
      isLoading,
      refreshCatalog,
    }),
    [snapshot, source, isLoading, refreshCatalog],
  );

  return (
    <LiveCatalogContext.Provider value={value}>
      {children}
    </LiveCatalogContext.Provider>
  );
}

export function useLiveCatalog(): LiveCatalogContextValue {
  return useContext(LiveCatalogContext);
}
