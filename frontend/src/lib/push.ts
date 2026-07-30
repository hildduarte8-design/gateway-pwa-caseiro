const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.warn('Notificações não suportadas neste navegador')
    return false
  }

  if (Notification.permission === 'granted') {
    return true
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission()
    return permission === 'granted'
  }

  return false
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/')

  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }

  return outputArray
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) {
    console.warn('Service Workers não suportados')
    return null
  }

  try {
    const registration = await navigator.serviceWorker.register('/service-worker.js')
    console.log('✅ Service Worker registrado:', registration)
    return registration
  } catch (error) {
    console.error('❌ Erro ao registrar Service Worker:', error)
    return null
  }
}

export async function subscribeToPushNotifications(
  registration: ServiceWorkerRegistration,
  vapidPublicKey: string
): Promise<PushSubscription | null> {
  try {
    const permission = await requestNotificationPermission()

    if (!permission) {
      console.warn('Permissão de notificação não concedida')
      return null
    }

    const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey) as any

    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    })

    return subscription
  } catch (error) {
    console.error('❌ Erro ao se inscrever em notificações push:', error)
    return null
  }
}

// 🛡️ BLINDADO: Recebe o JWT Token, não recebe mais o customerId
export async function sendSubscriptionToBackend(
  subscription: PushSubscription,
  token: string // <-- Agora exige o token
): Promise<boolean> {
  try {
    // 🐛 Corrigido o typo: registar -> registrar
    const response = await fetch(`${BACKEND_URL}/api/registrar-token`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` // 🔑 Crachá de acesso obrigatório
      },
      body: JSON.stringify({
        subscription,
        userAgent: navigator.userAgent,
      }),
    })

    if (!response.ok) {
      throw new Error(`Erro ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()
    console.log('✅ Subscription registrada no backend:', data)
    return true
  } catch (error) {
    console.error('❌ Erro ao enviar subscription para backend:', error)
    return false
  }
}

export async function getVapidPublicKey(): Promise<string> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/vapid-public-key`)
    const data = await response.json()
    // 🐛 Corrigido: Lendo o caminho correto de acordo com a resposta do backend
    return data.data.vapidPublicKey 
  } catch (error) {
    console.error('❌ Erro ao obter chave VAPID:', error)
    throw error
  }
}

// 🛡️ BLINDADO: A simulação de cron agora também requer autenticação (Gestor)
export async function triggerTestNotification(token: string): Promise<boolean> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/simular-cron-vencimento`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` // 🔑 Crachá de acesso obrigatório
      },
      body: JSON.stringify({}),
    })

    if (!response.ok) {
      throw new Error(`Erro ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()
    console.log('✅ Teste de notificação disparado:', data)
    return true
  } catch (error) {
    console.error('❌ Erro ao disparar teste de notificação:', error)
    return false
  }
}
