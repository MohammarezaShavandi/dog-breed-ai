import { api } from '../services/api'
import { useApiResource } from './useApiResource'

export const useHealth = () => useApiResource('health', () => api.health(), 15_000)
export const useBreeds = () => useApiResource('breeds', () => api.breeds(), 5 * 60_000)
export const useModelReport = () => useApiResource('report', () => api.modelReport(), 5 * 60_000)
