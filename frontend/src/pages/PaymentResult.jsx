import { Link, useSearchParams } from 'react-router-dom'

const messages = {
  success: ['Payment successful', 'text-emerald-800', 'bg-emerald-100'],
  failed: ['Payment failed', 'text-rose-800', 'bg-rose-50'],
  cancelled: ['Payment cancelled', 'text-amber-800', 'bg-amber-100'],
}

function PaymentResult() {
  const [params] = useSearchParams()
  const status = params.get('status') || 'failed'
  const purpose = params.get('purpose')
  const tranId = params.get('tranId')
  const [title, text, bg] = messages[status] || messages.failed

  const back = purpose === 'subscription'
    ? ['/farmer/subscription', 'Back to subscription']
    : ['/buyer/payments', 'Back to payments']

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-emerald-100 bg-white p-8 text-center shadow-sm">
      <span className={`inline-block rounded-full px-4 py-1.5 text-sm font-semibold ${bg} ${text}`}>{title}</span>
      {tranId && <p className="mt-4 font-mono text-xs text-slate-500">Reference: {tranId}</p>}
      <Link to={back[0]} className="mt-6 inline-block rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
        {back[1]}
      </Link>
    </section>
  )
}

export default PaymentResult
