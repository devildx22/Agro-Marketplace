import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { getAuthenticatedUser, getDashboardPath } from '../utils/auth'

// Member-1, Rifat (Shared Auth - Login Page, Redirect & Forgot Password Link)
function Login({ onLogin }) {
  const navigate = useNavigate()
  const storedUser = getAuthenticatedUser()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submitLogin(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const { data } = await api.post('/auth/login', { email, password })
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      onLogin(data.user)
      navigate(getDashboardPath(data.user.role), { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to log in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (storedUser) {
    return <Navigate to={getDashboardPath(storedUser.role)} replace />
  }

  return (
    <section className="mx-auto max-w-md">
      {/* Member-1, Rifat (Shared Auth - Login Page, Redirect & Forgot Password Link) */}
      <div className="mb-7 text-center">
        <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">Welcome back</span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">Sign in to Agro</h1>
        <p className="mt-2 text-slate-600">Your local food network is one step away.</p>
      </div>
      <form onSubmit={submitLogin} className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
        {error && <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-800">{error}</p>}
        <label className="block text-sm font-medium text-slate-700">
          Email
          <input
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <div className="mt-5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="login-password" className="text-sm font-medium text-slate-700">Password</label>
            <Link to="/forgot-password" className="text-xs font-semibold text-emerald-800 hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="mt-6 w-full rounded-xl bg-emerald-700 px-4 py-3.5 font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
        <div className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          <span className="font-semibold">Default Admin for testing:</span><br />
          admin@agromarket.com / admin123
        </div>
        <p className="mt-5 text-center text-sm text-slate-600">
          New to the marketplace? <Link to="/register" className="font-semibold text-emerald-800 hover:underline">Create an account</Link>
        </p>
      </form>
    </section>
  )
}

export default Login
