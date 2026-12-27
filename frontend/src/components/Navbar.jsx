import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getAuthenticatedUser, getDashboardPath } from '../utils/auth'

// Member-1, Rifat (UI - Auth-Aware Navbar Preserving Session on Logo Click)
function Navbar({ onLogout }) {
  const navigate = useNavigate()
  const location = useLocation()
  const user = getAuthenticatedUser()

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    onLogout()
    navigate('/login')
  }

  return (
    <header className="border-b border-emerald-100 bg-white">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link to="/" aria-current={location.pathname === '/' ? 'page' : undefined} className="flex items-center gap-3 font-bold tracking-tight text-emerald-900">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-700 text-lg text-white">A</span>
          <span className="text-lg">Agro Marketplace</span>
        </Link>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link
                to={getDashboardPath(user.role)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                Dashboard
              </Link>
              {user.role === 'buyer' && (
                <>
                  <Link to="/buyer/browse" className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
                    Browse
                  </Link>
                  <Link to="/buyer/cart" className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
                    Cart
                  </Link>
                </>
              )}
              {user.role === 'farmer' && (
                <>
                  <Link to="/farmer/earnings" className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
                    Earnings
                  </Link>
                  {/* ===== Payments & Subscriptions (Member 3) ===== */}
                  <Link to="/farmer/subscription" className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
                    Subscription
                  </Link>
                  {/* ===== end Payments & Subscriptions ===== */}
                </>
              )}
              <div className="hidden items-center gap-2 sm:flex">
                <span className="text-sm font-medium text-slate-700">{user.name}</span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold capitalize text-emerald-800">
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-emerald-50">
                Login
              </Link>
              <Link to="/register" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}

export default Navbar
