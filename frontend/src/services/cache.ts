interface CacheEntry<T> {
  dados: T
  expiracao: number | null
}

class CacheService {
  private cache = new Map<string, CacheEntry<any>>()

  /**
   * Salva dados na memória RAM com tempo de expiração (TTL) para evitar estagnação.
   * @param chave Identificador único da requisição
   * @param dados Resposta da API
   * @param ttlEmMinutos Tempo em minutos até a expiração (Padrão: 15 min)
   */
  set<T>(chave: string, dados: T, ttlEmMinutos: number = 15): void {
    const expiracao = ttlEmMinutos > 0 ? Date.now() + ttlEmMinutos * 60 * 1000 : null
    this.cache.set(chave, { dados, expiracao })
  }

  /**
   * Recupera dados da memória se ainda forem válidos.
   */
  get<T>(chave: string): T | null {
    const item = this.cache.get(chave)
    if (!item) return null

    // Autolimpeza de segurança se o item expirou
    if (item.expiracao && Date.now() > item.expiracao) {
      this.cache.delete(chave)
      return null
    }

    return item.dados as T
  }

  /**
   * Remove uma chave específica ou zera 100% da memória (obrigatório no Logout).
   */
  limpar(chave?: string): void {
    if (chave) {
      this.cache.delete(chave)
    } else {
      this.cache.clear()
    }
  }
}

export const cacheService = new CacheService()
