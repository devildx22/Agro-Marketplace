import { Link } from 'react-router-dom'
import { getAuthenticatedUser, getDashboardPath } from '../utils/auth'

const currentYear = new Date().getFullYear()

const features = [
  {
    icon: '🌾',
    title: 'Direct Farm Listings',
    description: 'Farmers publish fresh harvest quantities and per-kilogram pricing, connecting directly with local retailers.',
  },
  {
    icon: '📍',
    title: 'Geo-Spatial Radius Search',
    description: 'Buyers discover nearby produce using live coordinates and a flexible 5 km to 200 km search radius.',
  },
  {
    icon: '🗺️',
    title: 'Interactive Route Mapping',
    description: 'Preview the farm-to-shop route, calculate distance, and get an estimated delivery time.',
  },
  {
    icon: '📦',
    title: 'Live Delivery Tracking',
    description: 'Follow every order through four transparent stages, from Pending to Delivered.',
  },
]

// Member-1, Rifat (UI - Public Landing Page with Role-Aware CTAs)
function LandingPage() {
  const authenticatedUser = getAuthenticatedUser()

  return (
    <div className="space-y-16 pb-8">
      {/* Member-1, Rifat (UI - Public Landing Page with Role-Aware CTAs) */}
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-950 via-emerald-800 to-emerald-700 px-6 py-14 text-white shadow-xl sm:px-12 sm:py-20 lg:px-16">
        <div aria-hidden="true" className="absolute -right-20 -top-20 -z-10 h-80 w-80 rounded-full border-[40px] border-white/5" />
        <div aria-hidden="true" className="absolute -bottom-36 right-1/4 -z-10 h-80 w-80 rounded-full bg-lime-300/10 blur-3xl" />
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100">
              <span className="h-2 w-2 rounded-full bg-lime-300" />
              Bangladesh's farm-to-market network
            </span>
            <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Fresh from the farm, <span className="text-lime-300">closer to your shop.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-emerald-100 sm:text-lg">
              Agro Marketplace connects Bangladesh's farmers and retailers for direct produce trading—with clear pricing, nearby discovery, and delivery updates in one place.
            </p>

            {authenticatedUser ? (
              <div className="mt-8 flex flex-col items-start gap-4">
                <span className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-emerald-50">
                  Welcome back, {authenticatedUser.name}
                </span>
                <Link
                  to={getDashboardPath(authenticatedUser.role)}
                  className="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-5 py-3.5 font-bold text-emerald-950 shadow-lg shadow-emerald-950/20 transition hover:bg-lime-200"
                >
                  Go to Your Dashboard <span aria-hidden="true">→</span>
                </Link>
              </div>
            ) : (
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/register" className="rounded-xl bg-lime-300 px-5 py-3.5 font-bold text-emerald-950 shadow-lg shadow-emerald-950/20 transition hover:bg-lime-200">
                  Get Started (Register)
                </Link>
                <Link to="/login" className="rounded-xl border border-white/30 bg-white/10 px-5 py-3.5 font-semibold text-white transition hover:bg-white/15">
                  Sign In
                </Link>
              </div>
            )}
          </div>

          <div className="mx-auto w-full max-w-md">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-sm sm:p-7">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">A shorter journey</p>
                  <h2 className="mt-1 text-xl font-bold">From harvest to doorstep</h2>
                </div>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lime-300 text-2xl" aria-hidden="true">🌱</span>
              </div>
              <div className="mt-7 space-y-3">
                <div className="flex items-center gap-4 rounded-2xl bg-white/10 p-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-600 text-xl" aria-hidden="true">🌾</span>
                  <div>
                    <p className="font-semibold">Local farm</p>
                    <p className="text-sm text-emerald-100">Fresh produce, clear prices</p>
                  </div>
                  <span className="ml-auto text-lime-300" aria-hidden="true">•••</span>
                </div>
                <div className="ml-5 h-8 border-l-2 border-dashed border-lime-300/70" />
                <div className="flex items-center gap-4 rounded-2xl bg-white/10 p-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-500 text-xl" aria-hidden="true">🏪</span>
                  <div>
                    <p className="font-semibold">Retail shop</p>
                    <p className="text-sm text-emerald-100">Nearby sourcing, tracked delivery</p>
                  </div>
                  <span className="ml-auto rounded-full bg-lime-300/15 px-2.5 py-1 text-xs font-semibold text-lime-200">Connected</span>
                </div>
              </div>
              <p className="mt-5 border-t border-white/15 pt-4 text-sm text-emerald-100">
                Less distance between the people who grow food and the people who bring it to market.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="features-title">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">One connected marketplace</span>
          <h2 id="features-title" className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Tools for a fresher supply chain</h2>
          <p className="mt-3 text-slate-600">Everything farmers and local buyers need to find each other and keep orders moving.</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {features.map((feature, index) => (
            <article key={feature.title} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-2xl" aria-hidden="true">{feature.icon}</span>
                <span className="text-sm font-bold text-emerald-200">0{index + 1}</span>
              </div>
              <h3 className="mt-5 font-bold text-slate-900">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="how-title" className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-10">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Simple by design</span>
          <h2 id="how-title" className="mt-3 text-3xl font-bold tracking-tight text-slate-900">How it works</h2>
          <p className="mt-3 text-slate-600">A straightforward path from listing a harvest to tracking a delivery.</p>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <article className="rounded-2xl bg-emerald-50 p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-700 text-2xl text-white" aria-hidden="true">🌿</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Grow and sell</p>
                <h3 className="text-xl font-bold text-emerald-950">For Farmers</h3>
              </div>
            </div>
            <ol className="mt-6 space-y-4">
              {[
                ['Create your profile', 'Register your farm and location.'],
                ['List your harvest', 'Set available quantity, price, and farm coordinates.'],
                ['Prepare and dispatch', 'Review buyer orders and update delivery progress.'],
              ].map(([title, detail], index) => (
                <li key={title} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-emerald-800">{index + 1}</span>
                  <p className="text-sm leading-5 text-emerald-950"><strong>{title}.</strong> {detail}</p>
                </li>
              ))}
            </ol>
          </article>
          <article className="rounded-2xl bg-sky-50 p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-sky-700 text-2xl text-white" aria-hidden="true">🧺</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-sky-700">Discover and source</p>
                <h3 className="text-xl font-bold text-sky-950">For Buyers / Retailers</h3>
              </div>
            </div>
            <ol className="mt-6 space-y-4">
              {[
                ['Set your location', 'Find farms within a useful delivery radius.'],
                ['Compare fresh produce', 'Filter by crop, district, and price.'],
                ['Order and follow along', 'Place an order, view the route, and track each update.'],
              ].map(([title, detail], index) => (
                <li key={title} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-sky-800">{index + 1}</span>
                  <p className="text-sm leading-5 text-sky-950"><strong>{title}.</strong> {detail}</p>
                </li>
              ))}
            </ol>
          </article>
        </div>
      </section>

      <footer className="flex flex-col items-center justify-between gap-3 border-t border-emerald-100 pt-6 text-sm text-slate-500 sm:flex-row">
        <p>© {currentYear} Agro Marketplace · Connecting Bangladesh's food community</p>
        <div className="flex gap-4">
          <Link to="/login" className="font-medium text-emerald-800 hover:underline">Sign in</Link>
          <Link to="/register" className="font-medium text-emerald-800 hover:underline">Join the marketplace</Link>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
