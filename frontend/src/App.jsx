import { lazy, Suspense, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import AdminDashboard from './pages/AdminDashboard'
import FarmerDashboard from './pages/FarmerDashboard'
import ForgotPassword from './pages/ForgotPassword'
import LandingPage from './pages/LandingPage'
import Login from './pages/Login'
import Register from './pages/Register'
import BrowseProduce from './pages/BrowseProduce'
import Cart from './pages/Cart'
import FarmerEarnings from './pages/FarmerEarnings'
import { getAuthenticatedUser } from './utils/auth'
import Payments from './pages/Payments'
import Subscription from './pages/Subscription'
import PaymentResult from './pages/PaymentResult'
import VerifyPhone from './pages/VerifyPhone'
import ManualPayment from './pages/ManualPayment'
import AdminPayments from './pages/AdminPayments'

const BuyerDashboard = lazy(() => import('./pages/BuyerDashboard'))

function ProtectedRoute({ user, role, children }) {
  if (!user || (role && user.role !== role)) {
    return <Navigate to="/login" replace />
  }
  return children
}

// Member-1, Rifat (Routing - Single Suspense Routes & Lazy-Loaded BuyerDashboard)
function App() {
  const [user, setUser] = useState(getAuthenticatedUser)

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-emerald-50/60 text-slate-800">
        <Navbar onLogout={() => setUser(null)} />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Suspense fallback={<p className="py-16 text-center text-slate-500">Loading marketplace workspace…</p>}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login onLogin={setUser} />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute user={user} role="admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer"
                element={
                  <ProtectedRoute user={user} role="farmer">
                    <FarmerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/earnings"
                element={
                  <ProtectedRoute user={user} role="farmer">
                    <FarmerEarnings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/buyer"
                element={
                  <ProtectedRoute user={user} role="buyer">
                    <BuyerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/buyer/browse"
                element={
                  <ProtectedRoute user={user} role="buyer">
                    <BrowseProduce />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/buyer/cart"
                element={
                  <ProtectedRoute user={user} role="buyer">
                    <Cart />
                  </ProtectedRoute>
                }
              />
              {/* ===== Payments & Subscriptions (Member 3) ===== */}
              <Route path="/buyer/payments" element={<ProtectedRoute user={user} role="buyer"><Payments /></ProtectedRoute>} />
              <Route path="/farmer/subscription" element={<ProtectedRoute user={user} role="farmer"><Subscription /></ProtectedRoute>} />
              <Route path="/payment/result" element={<PaymentResult />} />
              {/* ===== end Payments & Subscriptions ===== */}
              {/* ===== OTP (Member 3) ===== */}
              <Route path="/verify-phone" element={<VerifyPhone />} />
              {/* ===== end OTP ===== */}
              {/* ===== Manual Payments (Member 3) ===== */}
              <Route path="/pay/manual" element={<ProtectedRoute user={user}><ManualPayment /></ProtectedRoute>} />
              <Route path="/admin/payments" element={<ProtectedRoute user={user} role="admin"><AdminPayments /></ProtectedRoute>} />
              {/* ===== end Manual Payments ===== */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
