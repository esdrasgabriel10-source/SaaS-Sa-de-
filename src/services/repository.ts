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

/**
 * Storage used by the demo store. Falls back to an in-memory map when
 * localStorage is unavailable (private mode, sandboxed iframe, quota errors)
 * so the app never fails to boot because persistence is blocked.
 */
function createSafeStorage(): StorageAdapter {
  let usable = false
  try {
    const probe = '__nura_probe__'
    localStorage.setItem(probe, '1')
    localStorage.removeItem(probe)
    usable = true
  } catch {
    usable = false
  }
  if (usable) return localStorageAdapter

  const memory = new Map<string, string>()
  return {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => void memory.set(key, value),
    removeItem: (key) => void memory.delete(key),
  }
}

export const demoStorage: StorageAdapter = createSafeStorage()
