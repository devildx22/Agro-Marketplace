import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getPayInstructions, submitOrderPayment, submitSubscriptionPayment } from '../services/manualPaymentApi'

const labels = { bkash: 'bKash', nagad: 'Nagad', bank: 'Bank transfer' }

function ManualPayment() {
  const [params] = useSearchParams()
  const purpose = params.get('purpose')
  const orderId = params.get('orderId')
  const plan = params.get('plan')
  const amount = Number(params.get('amount') || 0)

  const [info, setInfo] = useState(null)
  const [method, setMethod] = useState('bkash')
  const [senderNumber, setSenderNumber] = useState('')
  const [trxId, setTrxId] = useState('')
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    getPayInstructions().then(({ data }) => setInfo(data)).catch(() => setInfo({}))
  }, [])

  const backTo = purpose === 'subscription' ? '/farmer/subscription' : '/buyer/payments'

  async function submit() {
    setBusy(true)
    setNotice(null)
    try {
      const body = { method, senderNumber, trxId }
      const { data } = purpose === 'subscription'
        ? await submitSubscriptionPayment({ ...body, plan })
        : await submitOrderPayment(orderId, body)
      setDone(true)
      setNotice({ type: 'success', text: data.message })
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Could not submit the payment.' })
    } finally {
      setBusy(false)
    }
  }

  const target = info?.[method]

  return (
    <section className="mx-auto max-w-lg">
      <h1 className="text-3xl font-bold text-emerald-900">Pay by bKash / Nagad / bank</h1>
      <p className="mt-1 text-slate-600">Send the exact amount, then enter your transaction ID. An admin will verify it.</p>

      <div className="mt-5 rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-500">Amount to send</p>
        <p className="text-3xl font-bold text-emerald-800">৳{amount.toFixed(2)}</p>

        <div className="mt-4 flex gap-2">
          {Object.keys(labels).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setMethod(key)}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold ${
                method === key ? 'border-emerald-700 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'
              }`}
            >
              {labels[key]}
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-slate-700">
          {target ? (
            <>
              <p className="font-semibold">Send to:</p>
              <p className="mt-1 font-mono text-base">{target}</p>
            </>
          ) : (
            <p>{labels[method]} is not set up yet. Choose another method.</p>
          )}
        </div>

        <label className="mt-4 block text-sm font-semibold text-slate-700">
          {method === 'bank' ? 'Your account number or reference' : 'Number you paid from'}
          <input
            value={senderNumber}
            onChange={(e) => setSenderNumber(e.target.value)}
            disabled={done}
            placeholder={method === 'bank' ? 'Account number' : '01XXXXXXXXX'}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal"
          />
        </label>
        <label className="mt-3 block text-sm font-semibold text-slate-700">
          Transaction ID (TrxID)
          <input
            value={trxId}
            onChange={(e) => setTrxId(e.target.value)}
            disabled={done}
            placeholder="e.g. 9AB3C4D5EF"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm font-normal uppercase"
          />
        </label>

        <button
          type="button"
          onClick={submit}
          disabled={busy || done || !target || !trxId || !senderNumber}
          className="mt-4 w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {busy ? 'Submitting…' : 'Submit payment for review'}
        </button>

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

      <Link to={backTo} className="mt-4 inline-block text-sm font-semibold text-emerald-800 hover:underline">← Back</Link>
    </section>
  )
}

export default ManualPayment
