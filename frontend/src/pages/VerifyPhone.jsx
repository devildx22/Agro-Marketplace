import OtpVerify from '../components/OtpVerify'

function VerifyPhone() {
  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold text-emerald-900">Phone verification</h1>
      <p className="mt-1 text-slate-600">Enter your mobile number to receive a one-time code.</p>
      <div className="mt-5">
        <OtpVerify purpose="register" onVerified={(result) => console.log('Verified:', result)} />
      </div>
    </section>
  )
}

export default VerifyPhone
