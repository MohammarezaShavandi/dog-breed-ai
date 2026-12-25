import type {
  ApiErrorBody, BreedListResponse, HealthResponse, ModelReport, PredictionResponse,
} from '../types/api'

const BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000').replace(/\/+$/, '')

export class ApiError extends Error {
  readonly code: string
  readonly status: number
  constructor(code: string, message: string, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

function isErrorBody(x: unknown): x is ApiErrorBody {
  return typeof x === 'object' && x !== null && 'error' in x
}

async function request<T>(path: string, init?: RequestInit, acceptStatuses: number[] = []): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, init)
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new ApiError('network_error', 'Cannot reach the prediction server. Check your connection or try again later.')
  }
  let body: unknown = null
  try {
    body = await res.json()
  } catch {
    /* non-JSON body */
  }
  if (res.ok || acceptStatuses.includes(res.status)) return body as T
  if (isErrorBody(body)) throw new ApiError(body.error.code, body.error.message, res.status)
  throw new ApiError('http_error', `The server responded with an unexpected error (${res.status}).`, res.status)
}

const BROWSER = import.meta.env.VITE_INFERENCE === 'browser'
const STATIC = `${import.meta.env.BASE_URL}model`

async function file<T>(name: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${STATIC}/${name}`, { signal })
  if (!res.ok) throw new ApiError('http_error', `Could not load ${name}.`, res.status)
  return (await res.json()) as T
}

const remote = {
  /** 503 is a valid, informative answer (model not loaded), so it is returned instead of thrown. */
  health: (signal?: AbortSignal) => request<HealthResponse>('/api/health', { signal }, [503]),
  breeds: (signal?: AbortSignal) => request<BreedListResponse>('/api/breeds', { signal }),
  modelReport: (signal?: AbortSignal) => request<ModelReport>('/api/model/report', { signal }),
  predict: (f: File, signal?: AbortSignal) => {
    const form = new FormData()
    form.append('file', f)
    return request<PredictionResponse>('/api/predict', { method: 'POST', body: form, signal })
  },
  /** Report plot paths look like "plots/confusion_matrix.png". */
  plotUrl: (path: string) => `${BASE}/api/model/${path.replace(/^\/+/, '')}`,
}

const browser: typeof remote = {
  health: async () => ({ status: 'ok', model_loaded: true, num_classes: 120, input_size: 224 }),
  breeds: async (signal) => {
    const { class_names } = await file<{ class_names: string[] }>('labels.json', signal)
    return { num_classes: class_names.length, breeds: class_names.map((name, class_id) => ({ class_id, name })) }
  },
  modelReport: (signal) => file<ModelReport>('model_report.json', signal),
  predict: async (f, signal) => {
    const result = await (await import('./local')).predict(f)
    signal?.throwIfAborted()
    return result
  },
  plotUrl: (path) => `${STATIC}/${path.replace(/^\/+/, '')}`,
}

export const api = BROWSER ? browser : remote
