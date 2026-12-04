import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, CalendarDays, Car, CarFront, Clock, IndianRupee, LoaderCircle, MapPin, UserRound } from 'lucide-react'
import { bookingApi, rideApi } from '../api/client'
import useAuth from '../hooks/useAuth'
import ProfileDetailsModal from '../components/ProfileDetailsModal'

const statusColors = {
  PENDING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  ACCEPTED: 'bg-blue-100 text-blue-700 border-blue-200',
  CONFIRMED: 'bg-blue-100 text-blue-700 border-blue-200',
  STARTED: 'bg-purple-100 text-purple-700 border-purple-200',
  COMPLETED: 'bg-green-100 text-green-700 border-green-200',
  PAID: 'bg-green-100 text-green-700 border-green-200',
  REJECTED: 'bg-red-100 text-red-700 border-red-200',
  CANCELLED: 'bg-red-100 text-red-700 border-red-200',
}

function DriverBookingDetailsPage() {
  const { bookingId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [booking, setBooking] = useState(null)
  const [ride, setRide] = useState(null)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isProfileOpen, setIsProfileOpen] = useState(false)

  const loadDetails = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const { data: bookingData } = await bookingApi.get(`/api/bookings/${bookingId}`)
      const { data: rideData } = await rideApi.get(`/api/rides/${bookingData.rideId}`)
      if (rideData.driverId !== user?.id) throw new Error('You do not have access to this booking.')
      setBooking(bookingData)
      setRide(rideData)
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Unable to load booking details.')
    } finally {
      setIsLoading(false)
    }
  }, [bookingId, user])

  useEffect(() => { queueMicrotask(loadDetails) }, [loadDetails])

  if (isLoading) return <section className="grid min-h-[400px] place-items-center"><div className="flex flex-col items-center gap-3"><LoaderCircle className="animate-spin text-[#2563eb]" size={32} /><p className="text-sm font-medium text-[#53637f]">Loading booking details...</p></div></section>

  if (!booking || !ride) return <section className="bg-[#f6f9ff] px-1 py-1 sm:px-2 sm:py-2"><div className="mx-auto max-w-[720px] rounded-2xl border border-[#e0e9f7] bg-white px-8 py-10 text-center"><AlertCircle className="mx-auto text-red-500" size={40} /><p className="mt-3 text-sm font-medium text-[#53637f]">{error || 'Booking not found.'}</p><button className="mt-4 rounded-lg bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white" onClick={() => navigate('/driver/rides/my')} type="button">Back to My Rides</button></div></section>

  const date = new Date(ride.departureTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  const time = new Date(ride.departureTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  const canViewStudent = ['PENDING', 'CONFIRMED'].includes(booking.status)
  const badge = (label, status) => <span className={`rounded-lg border px-3 py-2 text-xs font-bold ${statusColors[status] || 'bg-gray-100 text-gray-700 border-gray-200'}`}>{label}: {status || 'NOT_STARTED'}</span>

  return (
    <section className="bg-[#f6f9ff] px-1 py-1 sm:px-2 sm:py-2">
      <div className="mx-auto max-w-[720px]">
        <button className="mb-4 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-[#2563eb] hover:bg-blue-50" onClick={() => navigate('/driver/rides/my')} type="button"><ArrowLeft size={16} />Back to My Rides</button>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3"><div><h1 className="m-0 text-2xl font-bold tracking-[-0.035em] text-[#12214a]">Booking Details</h1><p className="mt-1 text-sm text-[#647590]">Booking ID: {booking.id} · Ride ID: {ride.id}</p></div><div className="flex flex-wrap justify-end gap-2">{badge('Ride Status', ride.status)}{badge('Your Booking Status', booking.status)}{badge('Payment Status', booking.paymentStatus)}</div></div>
        <article className="overflow-hidden rounded-2xl border border-[#e0e9f7] bg-white shadow-sm"><div className="p-5 sm:p-7">
          <SectionTitle title="Ride Information" />
          <div className="grid gap-5 sm:grid-cols-2"><Item icon={UserRound} label="Ride ID" value={ride.id} /><Item icon={UserRound} label="Driver ID" value={ride.driverId} /><Item icon={UserRound} label="Passenger ID" value={booking.passengerId} /><Item icon={MapPin} label="Pickup Location" value={ride.source} /><Item icon={MapPin} label="Drop Location" value={ride.destination} /><Item icon={CalendarDays} label="Departure Date" value={date} /><Item icon={Clock} label="Departure Time" value={time} /><Item icon={IndianRupee} label="Price Per Seat" value={`₹${ride.pricePerSeat}`} /><Item icon={CarFront} label="Available Seats" value={ride.availableSeats} /></div>
          {ride.vehicleInfo && <div className="mt-6 rounded-lg border border-[#e0e9f7] bg-[#f6f9ff] p-5"><SectionTitle title="Driver Vehicle Details" icon={Car} /><div className="grid gap-4 sm:grid-cols-2"><PlainItem label="Vehicle Number" value={ride.vehicleInfo.vehicleNumber} /><PlainItem label="Vehicle Type" value={ride.vehicleInfo.vehicleType} /><PlainItem label="Model" value={ride.vehicleInfo.vehicleModel} /><PlainItem label="Color" value={ride.vehicleInfo.vehicleColor} /><PlainItem label="Total Seats" value={ride.vehicleInfo.totalSeats} /></div></div>}
          <div className="mt-6 border-t border-[#edf1f8] pt-6"><SectionTitle title="Student Booking Information" /><div className="grid gap-5 sm:grid-cols-2"><Item icon={UserRound} label="Booking ID" value={booking.id} /><Item icon={UserRound} label="Student ID" value={booking.passengerId} /><Item icon={CarFront} label="Seats Booked" value={booking.seats} /><Item icon={IndianRupee} label="Total Fare" value={`₹${booking.totalPrice}`} /><PlainItem label="Booking Status" value={booking.status} /><PlainItem label="Payment Status" value={booking.paymentStatus || 'NOT_STARTED'} /></div>{canViewStudent && <button className="mt-6 inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-5 py-2.5 text-sm font-bold text-[#2563eb] hover:bg-blue-50" onClick={() => setIsProfileOpen(true)} type="button"><UserRound size={16} />View Student Details</button>}</div>
        </div></article>
      </div>
      {isProfileOpen && <ProfileDetailsModal bookingId={booking.id} personId={booking.passengerId} title="Student Details" onClose={() => setIsProfileOpen(false)} />}
    </section>
  )
}

function SectionTitle({ title, icon: Icon }) { return <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.035em] text-[#72829d]">{Icon && <Icon className="text-[#2563eb]" size={16} />}{title}</h2> }
function Item({ icon: Icon, label, value }) { return <div><dt className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.035em] text-[#72829d]"><Icon className="text-[#2563eb]" size={14} />{label}</dt><dd className="text-sm font-bold text-[#182950]">{value ?? 'Unavailable'}</dd></div> }
function PlainItem({ label, value }) { return <div><dt className="mb-1 text-xs font-semibold text-[#72829d]">{label}</dt><dd className="text-sm font-bold text-[#182950]">{value ?? 'Unavailable'}</dd></div> }

export default DriverBookingDetailsPage
