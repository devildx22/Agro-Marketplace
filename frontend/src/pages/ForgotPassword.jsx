import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api'

const inputClass = 'mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100'

// Member-1, Rifat (Password Reset - 2-Step Phone OTP UI, Raw 6-Digit Input & Auto-Fill)
function ForgotPassword() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [maskedPhone, setMaskedPhone] = useState('')
  const [demoOtp, setDemoOtp] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const redirectTimer = useRef(null)

  useEffect(() => () => window.clearTimeout(redirectTimer.current), [])

  // Member-1, Rifat (Password Reset - 2-Step Phone OTP UI, Raw 6-Digit Input & Auto-Fill)
  async function requestCode(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const { data } = await api.post('/auth/forgot-password', { email, phone })
      setMaskedPhone(data.maskedPhone)
      setDemoOtp(data.demoOtp)
      setSuccess(data.message)
      setStep(2)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to send a verification code. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Member-1, Rifat (Password Reset - 2-Step Phone OTP UI, Raw 6-Digit Input & Auto-Fill)
  async function resetPassword(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (newPassword.length < 6) {
      setError('Your new password must be at least 6 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const { data } = await api.post('/auth/reset-password', {
        email,
        phone,
        otp,
        newPassword,
      })
      setSuccess(data.message)
      setOtp('')
      redirectTimer.current = window.setTimeout(() => {
        navigate('/login', { replace: true })
      }, 2000)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to reset your password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto max-w-md">
      {/* Member-1, Rifat (Password Reset - 2-Step Phone OTP UI, Raw 6-Digit Input & Auto-Fill) */}
      <div className="mb-7 text-center">
        <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
          Account recovery · Step {step} of 2
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">Reset your password</h1>
        <p className="mt-2 text-slate-600">
          {step === 1
            ? 'Confirm your registered email and phone to receive a verification code.'
            : `Enter the code sent to ${maskedPhone} and choose a new password.`}
        </p>
      </div>

      <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
        {error && <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-800">{error}</p>}
        {success && <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-900">{success}</p>}

        {step === 1 ? (
          <form onSubmit={requestCode} className="space-y-5">
            <label className="block text-sm font-medium text-slate-700">
              Registered Email
              <input
                className={inputClass}
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Registered Phone Number
              <input
                className={inputClass}
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                autoComplete="tel"
                required
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-700 px-4 py-3.5 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Sending code…' : 'Send verification code'}
            </button>
          </form>
        ) : (
          <>
            <div className="mb-5 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950">
              <p className="font-semibold">Simulated SMS to {maskedPhone}</p>
              <p className="mt-1">Your demo verification code is <span className="font-mono font-bold tracking-[0.3em]">{demoOtp}</span></p>
              <p className="mt-1 text-xs text-sky-800">This code expires in 10 minutes.</p>
              <button
                type="button"
                onClick={() => setOtp(String(demoOtp).replace(/\D/g, '').slice(0, 6))}
                className="mt-3 rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100"
              >
                Auto-fill code
              </button>
            </div>
            <form onSubmit={resetPassword} className="space-y-5">
              <label className="block text-sm font-medium text-slate-700">
                6-digit Verification Code
                <input
                  className={`${inputClass} font-mono tracking-[0.3em]`}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength="6"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                New Password
                <input
                  className={inputClass}
                  type="password"
                  autoComplete="new-password"
                  minLength="6"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Confirm New Password
                <input
                  className={inputClass}
                  type="password"
                  autoComplete="new-password"
                  minLength="6"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
              </label>
              <button
                type="submit"
                disabled={!(otp.length === 6 && newPassword.length >= 6 && newPassword === confirmPassword && !loading)}
                className="w-full rounded-xl bg-emerald-700 px-4 py-3.5 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Resetting password…' : 'Reset Password'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep(1)
                  setSuccess('')
                  setError('')
                }}
                className="w-full text-sm font-semibold text-emerald-800 hover:underline"
              >
                Use a different phone or email
              </button>
            </form>
          </>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          Remembered your password? <Link to="/login" className="font-semibold text-emerald-800 hover:underline">Back to login</Link>
        </p>
      </div>
    </section>
  )
}

export default ForgotPassword
