import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, api } from '../services/api'
import type { PredictionResponse } from '../types/api'
import { validateImage } from '../utils/validation'

export type PredictionStatus = 'idle' | 'ready' | 'loading' | 'success' | 'error'

/** `message` is the server's English text, kept only as a fallback; the UI translates by `code`. */
export interface PredictionError {
  code: string
  message?: string
}

interface State {
  status: PredictionStatus
  file: File | null
  previewUrl: string | null
  result: PredictionResponse | null
  error: PredictionError | null
}

const EMPTY: State = { status: 'idle', file: null, previewUrl: null, result: null, error: null }

export function usePrediction() {
  const [state, setState] = useState<State>(EMPTY)
  const abortRef = useRef<AbortController | null>(null)
  const urlRef = useRef<string | null>(null)

  const releaseUrl = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
  }

  useEffect(() => () => {
    abortRef.current?.abort()
    releaseUrl()
  }, [])

  const reset = useCallback(() => {
    abortRef.current?.abort()
    releaseUrl()
    setState(EMPTY)
  }, [])

  const select = useCallback((file: File) => {
    abortRef.current?.abort()
    const problem = validateImage(file)
    releaseUrl()
    if (problem) {
      setState({ ...EMPTY, status: 'error', error: { code: problem } })
      return
    }
    urlRef.current = URL.createObjectURL(file)
    setState({ status: 'ready', file, previewUrl: urlRef.current, result: null, error: null })
  }, [])

  const submit = useCallback(async () => {
    if (!state.file) return
    const ctrl = new AbortController()
    abortRef.current?.abort()
    abortRef.current = ctrl
    setState((s) => ({ ...s, status: 'loading', result: null, error: null }))
    try {
      const result = await api.predict(state.file, ctrl.signal)
      setState((s) => ({ ...s, status: 'success', result }))
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      const err = e instanceof ApiError ? e : new ApiError('unknown', 'Something went wrong.')
      setState((s) => ({ ...s, status: 'error', error: { code: err.code, message: err.message } }))
    }
  }, [state.file])

  return { ...state, select, submit, reset }
}
