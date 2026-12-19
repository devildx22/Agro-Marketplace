import { useState } from 'react'
import { sendOtp, verifyOtp } from '../services/otpApi'

function OtpVerify({ purpose, onVerified }) {
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState('phone')
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)

  async function send() {
    setBusy(true)
    setNotice(null)
    try {
      const { data } = await sendOtp(phone, purpose)
      setStep('code')
      setNotice({
        type: 'success',
        text: data.devOtp ? `Demo mode: your code is ${data.devOtp}` : 'Code sent. Check your phone.',
      })
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Could not send the code.' })
    } finally {
      setBusy(false)
    }
  }

  async function verify() {
    setBusy(true)
    setNotice(null)
    try {
      const { data } = await verifyOtp(phone, purpose, code)
      setStep('done')
      setNotice({ type: 'success', text: 'Phone number verified.' })
      onVerified?.(data)
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Verification failed.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
      <h3 className="font-bold text-slate-900">Verify your phone number</h3>

      <div className="mt-3 flex flex-wrap gap-2">
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          disabled={step === 'done'}
          placeholder="01XXXXXXXXX"
          className="min-w-[10rem] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={send}
          disabled={busy || step === 'done' || !phone}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {step === 'phone' ? 'Send code' : 'Resend'}
        </button>
      </div>

      {step === 'code' && (
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="6-digit code"
            className="min-w-[10rem] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={verify}
            disabled={busy || code.length !== 6}
            className="rounded-lg border border-emerald-300 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
          >
            Verify
          </button>
        </div>
      )}

      {notice && (
        <p
          role="alert"
          className={`mt-3 rounded-xl p-3 text-sm ${
            notice.type === 'success' ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-50 text-rose-800'
          }`}
        >
          {notice.text}
        </p>
      )}
    </div>
  )
}

export default OtpVerify
