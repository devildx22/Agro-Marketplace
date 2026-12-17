import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import api from '../services/api'

const arrow = { up: '▲', down: '▼', same: '–', none: '–' }
const arrowColor = { up: 'text-emerald-700', down: 'text-rose-700', same: 'text-slate-500', none: 'text-slate-400' }

function Change({ percent, direction }) {
  if (percent === null || percent === undefined) return <span className="text-slate-400">No earlier data</span>
  return (
    <span className={`font-semibold ${arrowColor[direction]}`}>
      {arrow[direction]} {Math.abs(percent)}%
    </span>
  )
}

function PriceTrends() {
  const [options, setOptions] = useState({ crops: [], districts: ['All'], seasons: ['All'] })
  const [filters, setFilters] = useState({ crop: '', district: 'All', season: 'All' })
  const [trend, setTrend] = useState(null)
  const [compare, setCompare] = useState(null)
  const [view, setView] = useState('dashboard')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/price-trends/filters')
      .then(({ data }) => {
        setOptions(data)
        const crop = data.crops.includes('Tomato') ? 'Tomato' : data.crops[0] || ''
        setFilters((current) => ({ ...current, crop }))
        if (!crop) setLoading(false)
      })
      .catch((e) => {
        setError(e.response?.data?.error || 'Unable to load price-trend filters.')
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    if (!filters.crop) return
    let active = true
    setLoading(true)
    setError('')
    Promise.allSettled([
      api.get('/price-trends', { params: filters }),
      api.get('/price-trends/districts', { params: { crop: filters.crop, season: filters.season } }),
    ]).then(([trendResult, compareResult]) => {
      if (!active) return
      setTrend(trendResult.status === 'fulfilled' ? trendResult.value.data : null)
      setCompare(compareResult.status === 'fulfilled' ? compareResult.value.data : null)
      if (trendResult.status === 'rejected') {
        setError(trendResult.reason.response?.data?.error || 'Unable to load price trends.')
      }
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [filters])

  function update(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const selectClass = 'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600'

  return (
    <div className="pt-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold text-slate-900">{view === 'dashboard' ? 'Price Trends' : 'District Comparison'}</h2>
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Premium</span>
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:grid-cols-3">
        <label className="text-xs font-semibold text-slate-600">
          Crop
          <select name="crop" value={filters.crop} onChange={update} className={selectClass}>
            {options.crops.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          District
          <select name="district" value={filters.district} onChange={update} className={selectClass} disabled={view === 'compare'}>
            {options.districts.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          Season
          <select name="season" value={filters.season} onChange={update} className={selectClass}>
            {options.seasons.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>

      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {loading && <p className="mt-5 text-sm text-slate-500">Loading price data…</p>}

      {view === 'dashboard' && trend && !loading && (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Average price</p>
              <p className="mt-2 text-2xl font-bold text-emerald-900">৳{trend.averagePrice}<span className="text-sm font-medium text-slate-500"> /kg</span></p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Highest-priced district</p>
              <p className="mt-2 text-2xl font-bold text-emerald-900">{trend.topDistrict ? trend.topDistrict.name : '–'}</p>
              {trend.topDistrict && <p className="text-sm text-slate-500">৳{trend.topDistrict.avgPrice} /kg</p>}
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">vs previous season</p>
              <p className="mt-2 text-2xl">
                {trend.priceChange ? <Change {...trend.priceChange} /> : <span className="text-base text-slate-400">Pick a season</span>}
              </p>
              {trend.priceChange && <p className="text-sm text-slate-500">compared with {trend.priceChange.comparedWith}</p>}
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <p className="font-bold text-slate-900">{trend.filters.crop} price through the year (৳ per kg)</p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend.monthlyPrices}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} domain={['auto', 'auto']} />
                  <Tooltip formatter={(v) => [`৳${v}`, 'Avg price']} />
                  <Line type="monotone" dataKey="avgPrice" stroke="#047857" strokeWidth={3} dot={{ r: 4 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <button type="button" onClick={() => setView('compare')} className="mt-5 text-sm font-semibold text-emerald-800 hover:underline">
            View district comparison →
          </button>
        </>
      )}

      {view === 'compare' && !loading && (
        <>
          {compare ? (
            <>
              <div className="mt-5 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <p className="font-bold text-slate-900">Average {compare.crop} price by district (৳ per kg)</p>
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={compare.districts}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="district" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(v) => [`৳${v}`, 'Avg price']} />
                      <Bar dataKey="avgPrice" fill="#059669" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto rounded-2xl border border-emerald-100 bg-white shadow-sm">
                <p className="px-5 pt-4 font-bold text-slate-900">District breakdown</p>
                <table className="mt-3 w-full text-left text-sm">
                  <thead className="bg-emerald-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr><th className="px-5 py-3">District</th><th className="px-5 py-3">Season</th><th className="px-5 py-3">Avg price</th><th className="px-5 py-3">Change</th></tr>
                  </thead>
                  <tbody>
                    {compare.districts.map((d) => (
                      <tr key={d.district} className="border-t border-slate-100">
                        <td className="px-5 py-3 font-semibold text-slate-800">{d.district}</td>
                        <td className="px-5 py-3 text-slate-600">{d.season}</td>
                        <td className="px-5 py-3 text-slate-800">৳{d.avgPrice}</td>
                        <td className="px-5 py-3"><Change percent={d.changePercent} direction={d.direction} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            !error && <p className="mt-5 text-sm text-slate-500">No delivered order data for these filters.</p>
          )}
          <button type="button" onClick={() => setView('dashboard')} className="mt-5 text-sm font-semibold text-emerald-800 hover:underline">
            ← Back to dashboard
          </button>
        </>
      )}
    </div>
  )
}

export default PriceTrends