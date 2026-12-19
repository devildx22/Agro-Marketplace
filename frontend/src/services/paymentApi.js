import api from './api'

const otpBody = (otp) => ({ phone: otp?.phone, otpToken: otp?.otpToken })

export const getPayableOrders = () => api.get('/payments/orders')
export const startOrderPayment = (orderId, otp) => api.post(`/payments/order/${orderId}/init`, otpBody(otp))
export const getPlans = () => api.get('/subscriptions/plans')
export const getMySubscription = () => api.get('/subscriptions/me')
export const startSubscription = (plan, otp) => api.post('/payments/subscription/init', { plan, ...otpBody(otp) })
