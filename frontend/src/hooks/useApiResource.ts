import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../services/api'

interface State<T> {
  data: T | null
  error: ApiError | null
  loading: boolean
}

// Tiny in-memory cache so several components (and page navigations) share one request.
const cache = new Map<string, { at: number; promise: Promise<unknown> }>()

export function useApiResource<T>(key: string, fetcher: () => Promise<T>, ttlMs = 60_000) {
  const [nonce, setNonce] = useState(0)
  const [state, setState] = useState<State<T>>({ data: null, error: null, loading: true })

  useEffect(() => {
    let cancelled = false
    let entry = cache.get(key)
    if (!entry || Date.now() - entry.at > ttlMs) {
      const promise = fetcher()
      promise.catch(() => cache.delete(key)) // failures are never cached
      entry = { at: Date.now(), promise }
      cache.set(key, entry)
    }
    setState((s) => ({ ...s, loading: true }))
    ;(entry.promise as Promise<T>)
      .then((data) => {
        if (!cancelled) setState({ data, error: null, loading: false })
      })
      .catch((e: unknown) => {
        if (cancelled) return
        const error = e instanceof ApiError ? e : new ApiError('unknown', 'Something went wrong.')
        setState({ data: null, error, loading: false })
      })
    return () => {
      cancelled = true
    }
    // fetcher is a stable module-level function
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, nonce, ttlMs])

  const reload = useCallback(() => {
    cache.delete(key)
    setNonce((n) => n + 1)
  }, [key])

  return { ...state, reload }
}
