/**
 * Persistence seam.
 *
 * In demo mode the app persists the whole DemoDb through zustand's `persist`
 * middleware into localStorage (see state/store.ts). This module documents and
 * isolates that choice so a production backend (e.g. Supabase/PostgreSQL) can
 * replace it later without rewriting UI logic:
 *
 * - UI components only talk to the store's actions/selectors.
 * - The store talks to a StorageAdapter.
 * - Swap `localStorageAdapter` for a server-backed adapter (or replace the
 *   store's actions with API mutations) and the screens stay unchanged.
 */

export interface StorageAdapter {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
}

export const localStorageAdapter: StorageAdapter = {
  getItem: (key) => {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value)
    } catch {
      // storage full/unavailable — demo continues in memory
    }
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key)
    } catch {
      // ignore
    }
  },
}

export const DEMO_STORAGE_KEY = 'nura-demo-v1'

export function clearDemoStorage(): void {
  localStorageAdapter.removeItem(DEMO_STORAGE_KEY)
}
