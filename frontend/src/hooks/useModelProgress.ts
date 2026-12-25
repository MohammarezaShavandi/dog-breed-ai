import { useSyncExternalStore } from 'react'

let mb: number | null = null
const listeners = new Set<() => void>()
export function setModelProgress(value: number | null) {
  mb = value
  listeners.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  listeners.add(f)
  return () => { listeners.delete(f) }
}
/** Megabytes downloaded while the model is loading, otherwise null. */
export const useModelProgress = () => useSyncExternalStore(subscribe, () => mb)
