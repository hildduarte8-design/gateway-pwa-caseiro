import { API_BASE_URL } from '../config/api'

interface RequestOptions extends Omit<RequestInit, 'body'> {
  token?: string
  params?: Record<string, string | number | boolean | undefined>
  body?: any
}

function getAuthToken(overrideToken?: string): string {
  if (overrideToken) return overrideToken
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token') || ''
  }
  return ''
}

async function request<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { token, params, headers: customHeaders, body, ...customConfig } = options

  const authToken = getAuthToken(token)

  // Monta Query Params caso existam
  let url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
  if (params) {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value))
      }
    })
    const queryString = searchParams.toString()
    if (queryString) {
      url += `${url.includes('?') ? '&' : '?'}${queryString}`
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...(customHeaders as Record<string, string>),
  }

  const config: RequestInit = {
    ...customConfig,
    headers,
  }

  if (body !== undefined) {
    config.body = typeof body === 'object' && !(body instanceof FormData) ? JSON.stringify(body) : body
  }

  try {
    const response = await fetch(url, config)

    if (response.status === 204) {
      return {} as T
    }

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      const errorMessage = data?.message || data?.error || data?.erro || `Erro HTTP ${response.status}`
      throw new Error(errorMessage)
    }

    return data as T
  } catch (error: any) {
    console.error(`[API Client Error] ${options.method || 'GET'} ${endpoint}:`, error)
    throw error
  }
}

/**
 * Garante que a resposta da API seja convertida em um Array seguro.
 */
export function ensureArray<T = any>(payload: any): T[] {
  if (Array.isArray(payload)) return payload
  if (payload && Array.isArray(payload.data)) return payload.data
  if (payload && Array.isArray(payload.transacoes)) return payload.transacoes
  if (payload && Array.isArray(payload.clientes)) return payload.clientes
  if (payload && Array.isArray(payload.cobrancas)) return payload.cobrancas
  if (payload && Array.isArray(payload.servicos)) return payload.servicos
  return []
}

export const apiClient = {
  get: <T = any>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'GET' }),

  post: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'POST', body }),

  put: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'PUT', body }),

  delete: <T = any>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'DELETE' }),

  /**
   * Busca dados garantindo retorno de um Array (nunca estoura exceção se vier 404/objeto).
   */
  getArray: async <T = any>(endpoint: string, options?: RequestOptions): Promise<T[]> => {
    try {
      const res = await request<any>(endpoint, { ...options, method: 'GET' })
      return ensureArray<T>(res)
    } catch {
      return []
    }
  },
}
