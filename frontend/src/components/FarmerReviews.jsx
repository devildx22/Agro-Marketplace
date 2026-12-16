import { useEffect, useState } from 'react'
import api from '../services/api'

function Stars({ value }) {
  return (
    <span className="text-amber-400" aria-label={`${value} out of 5 stars`}>
      {'★'.repeat(value)}<span className="text-slate-300">{'★'.repeat(5 - value)}</span>
    </span>
  )
}

function FarmerReviews({ farmerId }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get(`/reviews/farmer/${farmerId}`)
      .then(({ data: result }) => {
        if (active) setData(result)
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.error || 'Unable to load your reviews.')
      })
    return () => {
      active = false
    }
  }, [farmerId])

  if (error) return <p role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>
  if (!data) return <p className="pt-6 text-sm text-slate-500">Loading your reviews…</p>

  const maxCount = Math.max(1, ...Object.values(data.breakdown))

  return (
    <div className="pt-6">
      <div className="grid gap-4 md:grid-cols-[minmax(220px,0.4fr)_1fr]">
        <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Your rating</p>
          <p className="mt-2 text-4xl font-bold text-emerald-900">{data.totalReviews ? data.averageRating.toFixed(1) : '–'}</p>
          <p className="mt-1 text-xl"><Stars value={Math.round(data.averageRating)} /></p>
          <p className="mt-1 text-sm text-slate-500">{data.totalReviews} review{data.totalReviews === 1 ? '' : 's'} from verified buyers</p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Rating breakdown</p>
          <div className="mt-3 space-y-2">
            {[5, 4, 3, 2, 1].map((star) => (
              <div key={star} className="flex items-center gap-3 text-sm">
                <span className="w-10 text-slate-600">{star} ★</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${(data.breakdown[star] / maxCount) * 100}%` }} />
                </div>
                <span className="w-6 text-right text-slate-500">{data.breakdown[star]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <h2 className="mt-7 text-xl font-bold text-slate-900">Buyer reviews</h2>
      {data.reviews.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
          <p className="font-semibold text-slate-800">No reviews yet</p>
          <p className="mt-1 text-sm text-slate-500">Buyers can review you after an order is delivered.</p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {data.reviews.map((review) => (
            <article key={review._id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Stars value={review.rating} />
                  <span className="text-sm font-semibold text-slate-800">{review.buyerName || 'Buyer'}</span>
                  {review.verifiedPurchase && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">Verified purchase</span>
                  )}
                </div>
                <span className="text-xs text-slate-400">{new Date(review.createdAt).toLocaleDateString()}</span>
              </div>
              {review.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {review.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{tag}</span>
                  ))}
                </div>
              )}
              {review.comment && <p className="mt-3 text-sm text-slate-700">{review.comment}</p>}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export default FarmerReviews