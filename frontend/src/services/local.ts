// In-browser inference (GitHub Pages demo). The photo never leaves the device.
import * as ort from 'onnxruntime-web/wasm'
import { setModelProgress } from '../hooks/useModelProgress'
import type { PredictionResponse } from '../types/api'
import { ApiError } from './api'
import { toInput, type Spec } from './preprocess'

const DIR = `${import.meta.env.BASE_URL}model/`
const THRESHOLD = 0.5

async function get(name: string) {
  const res = await fetch(DIR + name)
  if (!res.ok) throw new Error(`${name}: ${res.status}`)
  return res
}

async function download() {
  let bytes = 0
  const res = await get('model.onnx')
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, c) {
      bytes += chunk.length
      setModelProgress(Math.round(bytes / 1e6))
      c.enqueue(chunk)
    },
  })
  return new Uint8Array(await new Response(res.body!.pipeThrough(counter)).arrayBuffer())
}

async function create() {
  try {
    const [model, labels, spec] = await Promise.all([
      download(),
      get('labels.json').then((r) => r.json() as Promise<{ class_names: string[] }>),
      get('preprocessing.json').then((r) => r.json() as Promise<Spec>),
    ])
    return { session: await ort.InferenceSession.create(model), names: labels.class_names, spec }
  } finally {
    setModelProgress(null)
  }
}
let loading: ReturnType<typeof create> | null = null

function viaElement(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')) }
    img.src = url
  })
}

async function pixels(file: File) {
  let bmp: HTMLImageElement | ImageBitmap
  try {
    bmp = await viaElement(file).catch(() => createImageBitmap(file))
  } catch {
    const head = await file.slice(4, 12).text()
    if (/ftyp(hei|hev|mif)/.test(head)) throw new ApiError('heic_image', 'HEIC is not supported by this browser.')
    throw new ApiError('corrupt_image', 'The image file cannot be read.')
  }
  const { width, height } = bmp
  if (Math.min(width, height) < 32) throw new ApiError('image_too_small', 'Image too small.')
  const draw = (maxPixels: number) => {
    const k = Math.min(1, Math.sqrt(maxPixels / (width * height)))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.floor(width * k))
    canvas.height = Math.max(1, Math.floor(height * k))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    return ctx.getImageData(0, 0, canvas.width, canvas.height)
  }
  try {
    try {
      return draw(16_000_000)
    } catch {
      return draw(2_000_000) // mobile canvas limit
    }
  } finally {
    if ('close' in bmp) bmp.close()
  }
}

export async function predict(file: File): Promise<PredictionResponse> {
  const img = await pixels(file)
  loading ??= create()
  const { session, names, spec } = await loading.catch(() => {
    loading = null
    throw new ApiError('network_error', 'Could not load the model.')
  })
  const input = new ort.Tensor('float32', toInput(img.data, img.width, img.height, spec), [1, 3, spec.crop, spec.crop])
  const t0 = performance.now()
  const out = await session.run({ [session.inputNames[0]]: input })
  const ms = performance.now() - t0
  const logits = Array.from(out[session.outputNames[0]].data as Float32Array)
  const max = Math.max(...logits)
  const exp = logits.map((v) => Math.exp(v - max))
  const sum = exp.reduce((a, b) => a + b, 0)
  const top = exp
    .map((e, i) => ({ class_id: i, breed: names[i], confidence: e / sum }))
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5)
  return {
    success: true, predicted_breed: top[0].breed, confidence: top[0].confidence, top_predictions: top,
    low_confidence: top[0].confidence < THRESHOLD, low_confidence_threshold: THRESHOLD, inference_time_ms: ms,
  }
}
