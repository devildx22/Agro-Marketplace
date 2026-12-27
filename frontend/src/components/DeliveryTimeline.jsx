const statuses = ['Pending', 'Processing', 'Dispatched', 'Delivered']

// Member-1, Rifat (Module 3B - 4-Stage Delivery Tracking Timeline Component)
function DeliveryTimeline({ status, updatedAt }) {
  const activeIndex = statuses.indexOf(status)

  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <ol className="grid grid-cols-4">
        {statuses.map((step, index) => {
          const complete = index < activeIndex
          const active = index === activeIndex
          return (
            <li key={step} className="relative flex flex-col items-center text-center">
              {index < statuses.length - 1 && (
                <span className={`absolute left-1/2 top-3 h-0.5 w-full ${index < activeIndex ? 'bg-emerald-600' : 'bg-slate-200'}`} />
              )}
              <span className={`relative z-10 grid h-6 w-6 place-items-center rounded-full border text-[10px] font-bold ${
                complete || active
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-300 bg-white text-slate-400'
              } ${active ? 'ring-4 ring-emerald-100' : ''}`}>
                {complete ? '✓' : index + 1}
              </span>
              <span className={`mt-2 text-[10px] font-semibold sm:text-xs ${complete || active ? 'text-emerald-800' : 'text-slate-400'}`}>
                {step}
              </span>
            </li>
          )
        })}
      </ol>
      {updatedAt && (
        <p className="mt-3 text-right text-[11px] text-slate-500">
          Last updated {new Date(updatedAt).toLocaleString()}
        </p>
      )}
    </div>
  )
}

export default DeliveryTimeline
