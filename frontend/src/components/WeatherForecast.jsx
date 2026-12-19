import { useCallback, useEffect, useState } from 'react'
import api from '../services/api'

const ICONS = {
  Clear: '☀️', Clouds: '☁️', Rain: '🌧️', Drizzle: '🌦️', Thunderstorm: '⛈️', Snow: '❄️',
  Mist: '🌫️', Haze: '🌫️', Fog: '🌫️', Smoke: '🌫️', Dust: '🌫️',
}

function WeatherForecast({ coordinates }) {
  const [forecast, setForecast] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [lng, lat] = coordinates

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/weather/forecast', { params: { lat, lng } })
      setForecast(data)
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to load the weather forecast.')
    } finally {
      setLoading(false)
    }
  }, [lat, lng])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="mt-6 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">5-day weather forecast</h2>
          {forecast && <p className="text-xs text-slate-500">{forecast.location}</p>}
        </div>
        <button type="button" onClick={load} disabled={loading} className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60">
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-2 text-sm text-rose-800">{error}</p>}
      {forecast?.source === 'sample' && (
        <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{forecast.notice}</p>
      )}

      {forecast && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {forecast.days.map((day) => (
            <div key={day.date} className="rounded-xl border border-slate-100 bg-emerald-50/40 p-3">
              <p className="text-sm font-bold text-slate-800">{day.label} <span className="text-xs font-normal text-slate-400">{day.date.slice(5)}</span></p>
              <p className="mt-1 text-3xl" aria-hidden="true">{ICONS[day.condition] || '🌤️'}</p>
              <p className="text-sm capitalize text-slate-600">{day.description}</p>
              <p className="mt-1 text-lg font-bold text-emerald-900">{day.tempMax}° <span className="text-sm font-medium text-slate-400">/ {day.tempMin}°</span></p>
              <p className="text-xs text-slate-500">Rain {day.rainChance}% · {day.rainMm} mm</p>
              <p className="text-xs text-slate-500">Wind {day.windKmh} km/h · Humidity {day.humidity}%</p>
              <p className="mt-2 text-xs font-medium text-emerald-800">{day.advice}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default WeatherForecast