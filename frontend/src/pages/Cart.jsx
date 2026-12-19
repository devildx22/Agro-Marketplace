import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { checkout, clearCart, getCart, removeCartItem, updateCartItem } from '../services/api'

const money = (n) => `৳${Number(n || 0).toFixed(2)}`

function QuantityInput({ value, max, disabled, onCommit }) {
  const [draft, setDraft] = useState(String(value))

  useEffect(() => {
    setDraft(String(value))
  }, [value])

  function commit() {
    const qty = parseFloat(draft)
    if (!Number.isFinite(qty) || qty <= 0) {
      setDraft(String(value))
      return
    }
    if (qty !== value) onCommit(qty)
  }

  return (
    <input
      type="number"
      min="0.1"
      step="0.1"
      max={max}
      value={draft}
      disabled={disabled}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur() }}
      className="w-24 rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
    />
  )
}

function Cart() {
  const [cart, setCart] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    getCart()
      .then(({ data }) => setCart(data))
      .catch((err) => {
        setError(err.response?.data?.message || 'Unable to load your cart.')
        if (err.response?.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          navigate('/login', { replace: true })
        }
      })
  }, [navigate])

  async function mutate(request) {
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const { data } = await request()
      setCart(data)
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  async function handleCheckout() {
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const { data } = await checkout()
      setSuccess(`${data.message} Order total: ${money(data.order.totalAmount)}`)
      const { data: fresh } = await getCart()
      setCart(fresh)
    } catch (err) {
      setError(err.response?.data?.message || 'Checkout failed.')
    } finally {
      setBusy(false)
    }
  }

  if (!cart && error) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{error}</p>
  if (!cart) return <p className="text-center text-slate-500">Loading your cart…</p>

  const groups = cart.items.reduce((acc, item) => {
    (acc[item.farmerId] ||= { farmerName: item.farmerName, items: [] }).items.push(item)
    return acc
  }, {})

  return (
    <section className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-emerald-900">Your cart</h1>
        <Link to="/buyer/browse" className="text-sm font-semibold text-emerald-800 hover:underline">
          ← Continue shopping
        </Link>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {success && <p role="status" className="mt-4 rounded-xl bg-emerald-100 p-3 text-sm text-emerald-900">{success}</p>}
      {success && (
        <Link to="/buyer/payments" className="mt-3 inline-block rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
          Pay for your order →
        </Link>
      )}

      {cart.items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-emerald-100 bg-white p-8 text-center shadow-sm">
          <p className="text-slate-600">Your cart is empty.</p>
          <Link to="/buyer/browse" className="mt-4 inline-block rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
            Browse produce
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-5 space-y-5">
            {Object.entries(groups).map(([farmerId, group]) => (
              <div key={farmerId} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                  Farmer: {group.farmerName}
                </h2>
                <div className="mt-3 divide-y divide-slate-100">
                  {group.items.map((item) => (
                    <div key={item.produceId} className="flex flex-wrap items-center gap-4 py-3">
                      <div className="min-w-[8rem] flex-1">
                        <p className="font-semibold text-slate-900">{item.cropType}</p>
                        <p className="text-xs text-slate-500">
                          {money(item.pricePerKg)} / kg · {item.availableKg} kg available
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <QuantityInput
                          value={item.quantityKg}
                          max={item.availableKg}
                          disabled={busy}
                          onCommit={(qty) => mutate(() => updateCartItem(item.produceId, qty))}
                        />
                        <span className="text-sm text-slate-500">kg</span>
                      </div>
                      <p className="w-24 text-right font-semibold text-slate-900">{money(item.lineTotal)}</p>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => mutate(() => removeCartItem(item.produceId))}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-2xl bg-emerald-800 p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm text-emerald-200">
                  {cart.itemCount} item(s) from {cart.farmerCount} farmer(s)
                </p>
                <p className="mt-1 text-3xl font-bold">{money(cart.totalAmount)}</p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => mutate(clearCart)}
                  className="rounded-lg border border-emerald-300 px-4 py-2 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
                >
                  Clear cart
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCheckout}
                  className="rounded-lg bg-white px-5 py-2 text-sm font-bold text-emerald-900 hover:bg-emerald-50 disabled:opacity-50"
                >
                  {busy ? 'Please wait…' : 'Checkout'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

export default Cart
