// Fonte única de verdade para a URL da API
export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_BACKEND_URL ||
  'https://gateway-backend-imperial.onrender.com'
