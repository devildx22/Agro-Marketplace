import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

function BuyerDashboard() {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/auth/me')
      .then(({ data }) => setProfile(data))
      .catch((requestError) => {
        setError(requestError.response?.data?.message || 'Unable to load your profile.')
        if (requestError.response?.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          navigate('/login', { replace: true })
        }
      })
  }, [navigate])

  if (error) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{error}</p>
  if (!profile) return <p className="text-center text-slate-500">Loading your profile…</p>

  return (
    <section className="mx-auto max-w-3xl">
      <div className="rounded-3xl bg-emerald-800 p-7 text-white sm:p-10">
        <span className="text-sm font-semibold uppercase tracking-wider text-emerald-200">Buyer workspace</span>
        <h1 className="mt-2 text-3xl font-bold">Welcome, {profile.name}</h1>
        <p className="mt-2 text-emerald-100">Your marketplace profile is ready to find fresh local produce.</p>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {[
          ['Name', profile.name],
          ['Retail shop', profile.retailShopName || 'Not provided'],
          ['District', profile.district || 'Not provided'],
          ['Account status', profile.status],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
            <p className="mt-2 text-lg font-semibold capitalize text-slate-900">{value}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export default BuyerDashboard
