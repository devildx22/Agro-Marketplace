import api from './api'

export const getPayInstructions = () => api.get('/manual-payments/instructions')
export const submitOrderPayment = (orderId, body) => api.post(`/manual-payments/order/${orderId}`, body)
export const submitSubscriptionPayment = (body) => api.post('/manual-payments/subscription', body)
export const getPendingPayments = () => api.get('/manual-payments/pending')
export const approvePayment = (id) => api.post(`/manual-payments/${id}/approve`)
export const rejectPayment = (id, note) => api.post(`/manual-payments/${id}/reject`, { note })
