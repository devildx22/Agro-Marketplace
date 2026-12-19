import { useEffect, useState } from 'react'
import api from '../services/api'

function CropRecommendations({ onPick }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/recommendations')
      .then(({ data: result }) => {
        if (active) setData(result)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error || 'Unable to load recommendations.')
      })
    return () => {
      active = false
    }
  }, [])

  if (error) return <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>
  if (!data) return <p className="mb-5 text-sm text-slate-500">Loading recommendations…</p>
  if (data.recommendations.length === 0) return null

  return (
    <div className="mb-5 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900">Recommended for you</h2>
        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">Current season: {data.season}</span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.recommendations.map((item) => (
          <div key={item.cropType} className="flex flex-col justify-between rounded-xl border border-slate-100 bg-emerald-50/40 p-4">
            <div>
              <p className="text-base font-bold text-slate-900">{item.cropType}</p>
              <p className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{item.reason}</p>
              <p className="mt-2 text-sm text-slate-600">{item.availableKg} kg available · {item.listings} listing{item.listings === 1 ? '' : 's'}</p>
              <p className="text-sm text-slate-600">From ৳{item.lowestPrice}/kg{item.districts.length ? ` · ${item.districts.join(', ')}` : ''}</p>
            </div>
            <button type="button" onClick={() => onPick(item.cropType)} className="mt-3 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
              Find {item.cropType} nearby
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default CropRecommendations