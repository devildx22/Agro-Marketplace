import api from './api'

export const sendOtp = (phone, purpose) => api.post('/otp/send', { phone, purpose })
export const verifyOtp = (phone, purpose, code) => api.post('/otp/verify', { phone, purpose, code })
