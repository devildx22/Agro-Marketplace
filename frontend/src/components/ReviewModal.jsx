import { useState } from 'react'
import api from '../services/api'

const TAGS = ['Fresh', 'Good packaging', 'On-time']

function ReviewModal({ order, existing, onClose, onSaved }) {
  const [rating, setRating] = useState(existing?.rating || 0)
  const [tags, setTags] = useState(existing?.tags || [])
  const [comment, setComment] = useState(existing?.comment || '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function toggleTag(tag) {
    setTags((current) => (current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]))
  }

  async function submit() {
    if (!rating) {
      setError('Please choose a star rating.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const body = { rating, tags, comment }
      if (existing) await api.put(`/reviews/${existing._id}`, body)
      else await api.post('/reviews', { orderId: order._id, ...body })
      onSaved()
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not save your review.')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    setSaving(true)
    setError('')
    try {
      await api.delete(`/reviews/${existing._id}`)
      onSaved()
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not delete your review.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[1100] grid place-items-center bg-slate-950/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900">{existing ? 'Edit review' : 'Write a review'}</h2>
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">Verified purchase</span>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          {order.cropType} · {order.quantityKg} kg · Farmer: <strong>{order.farmerName}</strong>
        </p>

        <div className="mt-4 flex gap-1" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              className={`text-3xl leading-none ${n <= rating ? 'text-amber-400' : 'text-slate-300'}`}
            >
              ★
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                tags.includes(tag) ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <textarea
          value={comment}
          onChange={(event) => setComment(event.target.value.slice(0, 500))}
          rows={4}
          placeholder="Tell other buyers about the produce quality…"
          className="mt-4 w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-emerald-600"
        />
        <p className="text-right text-xs text-slate-400">{comment.length}/500</p>

        {error && <p role="alert" className="mt-2 rounded-lg bg-rose-50 p-2 text-sm text-rose-800">{error}</p>}

        <div className="mt-4 flex items-center justify-between gap-2">
          <div>
            {existing && (
              <button type="button" onClick={remove} disabled={saving} className="text-sm font-semibold text-rose-700 hover:underline disabled:opacity-60">
                Delete review
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={submit} disabled={saving} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
              {saving ? 'Saving…' : existing ? 'Save changes' : 'Submit review'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ReviewModal
