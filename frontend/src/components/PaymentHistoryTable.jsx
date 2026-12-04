/* eslint-disable react-refresh/only-export-components */
export function paymentStatusClass(status) {
  return ({ PAID: 'bg-green-100 text-green-800', FAILED: 'bg-red-100 text-red-800', CANCELLED: 'bg-slate-200 text-slate-700', ORDER_CREATED: 'bg-amber-100 text-amber-800', NOT_STARTED: 'bg-blue-100 text-blue-800' })[status] || 'bg-slate-100 text-slate-700'
}
export const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value || 0)
export const dateTime = (value) => value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'

export default function PaymentHistoryTable({ payments, role }) {
  const personLabel = role === 'student' ? 'Driver' : 'Student'
  return <div className="overflow-x-auto rounded-xl border border-[#e0e9f7] bg-white"><table className="min-w-full text-left text-sm"><thead className="bg-[#f6f9ff] text-xs uppercase text-[#60718d]"><tr>{['Booking', 'Ride / Route', 'Departure', personLabel, 'Seats', 'Amount', 'Booking', 'Payment', 'Payment date', 'Payment ID'].map(x => <th className="px-4 py-3 font-bold" key={x}>{x}</th>)}</tr></thead><tbody>{payments.map(p => <tr className="border-t border-[#edf1f7] text-[#24375b]" key={p.bookingId}><td className="px-4 py-3 font-semibold">#{p.bookingId}</td><td className="px-4 py-3"><div className="font-semibold">#{p.rideId}</div><div className="text-xs text-[#667794]">{p.source} → {p.destination}</div></td><td className="px-4 py-3 whitespace-nowrap">{dateTime(p.departureTime)}</td><td className="px-4 py-3">{role === 'student' ? p.driverName || '—' : p.studentName || '—'}</td><td className="px-4 py-3">{p.seats}</td><td className="px-4 py-3 font-semibold whitespace-nowrap">{money(p.amount)}</td><td className="px-4 py-3">{p.bookingStatus}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${paymentStatusClass(p.paymentStatus)}`}>{p.paymentStatus}</span></td><td className="px-4 py-3 whitespace-nowrap">{dateTime(p.paymentVerifiedAt)}</td><td className="px-4 py-3 font-mono text-xs">{p.paymentId || '—'}</td></tr>)}</tbody></table></div>
}
