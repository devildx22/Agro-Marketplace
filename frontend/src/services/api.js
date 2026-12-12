import axios from 'axios'

const api = axios.create({
  baseURL: 'http://127.0.0.1:1353/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ---- Produce (buyer browsing) ----
export const getListings = () => api.get('/listings')

// ---- Cart ----
export const getCart = () => api.get('/cart')
export const addToCart = (produceId, quantityKg) => api.post('/cart/items', { produceId, quantityKg })
export const updateCartItem = (produceId, quantityKg) => api.put(`/cart/items/${produceId}`, { quantityKg })
export const removeCartItem = (produceId) => api.delete(`/cart/items/${produceId}`)
export const clearCart = () => api.delete('/cart')

// ---- Checkout / orders ----
export const checkout = () => api.post('/orders/checkout')

// ---- Farmer earnings ----
export const getEarningsSummary = () => api.get('/earnings/summary')
export const getEarningsTransactions = () => api.get('/earnings/transactions')

export default api
