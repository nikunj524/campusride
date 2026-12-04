import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  CarFront,
  CheckCircle2,
  IndianRupee,
  LoaderCircle,
  MapPin,
  UserRound,
  X,
} from 'lucide-react'
import { bookingApi, rideApi } from '../api/client'
import useAuth from '../hooks/useAuth'
import { canPayForBooking, paymentActionLabel, paymentStatusLabel } from '../utils/paymentUi'
import { openBookingPayment } from '../utils/bookingPayment'
import { loadBookingRide } from '../utils/bookingRideView'
import ProfileDetailsModal from '../components/ProfileDetailsModal'

function MyRidesPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [offeredRides, setOfferedRides] = useState([])
  const [bookedRides, setBookedRides] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [payingBookingId, setPayingBookingId] = useState(null)
  const [profileRequest, setProfileRequest] = useState(null)
  
  // Determine if user is a driver - recalculate whenever user changes
  const isDriver = user?.role === 'DRIVER'
  const [driverActiveTab, setDriverActiveTab] = useState('offered')
  const activeTab = isDriver ? driverActiveTab : 'booked'

  const loadRideForBooking = useCallback(
    (booking) => loadBookingRide(booking, async () => {
      const { data } = await bookingApi.get(`/api/bookings/${booking.id}/ride-summary`)
      return { id: data.rideId, ...data }
    }),
    []
  )

  const loadRideForDriverBooking = useCallback(
    (booking) => loadBookingRide(booking, async (rideId) => {
      const { data } = await rideApi.get(`/api/rides/${rideId}`)
      return data
    }),
    []
  )

  const loadMyRides = useCallback(async () => {
    if (!user?.id) return

    setIsLoading(true)
    setError('')

    try {
      // Drivers see rides they offer and the bookings made against those rides.
      if (isDriver) {
        const offeredResponse = await rideApi.get(`/api/rides/driver/${user.id}`)
        const bookingResponses = await Promise.all(
          offeredResponse.data.map((ride) => bookingApi.get(`/api/bookings/ride/${ride.id}`))
        )
        setOfferedRides(offeredResponse.data)
        setBookedRides(await Promise.all(
          bookingResponses
            .flatMap((response) => response.data)
            .map(loadRideForDriverBooking)
        ))
      } else {
        // Passenger booking records are the source of truth for this list.
        const bookedResponse = await bookingApi.get(`/api/bookings/passenger/${user.id}`)
        setBookedRides(await Promise.all(bookedResponse.data.map(loadRideForBooking)))
        setOfferedRides([])
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load your rides. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [isDriver, loadRideForBooking, loadRideForDriverBooking, user])

  const handlePayNow = async (booking, event) => {
    event.stopPropagation()
    if (payingBookingId) return

    setError('')
    setSuccess('')
    setPayingBookingId(booking.bookingId)
    try {
      await openBookingPayment(booking.bookingId, {
        onVerified: async ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) => {
          try {
            await bookingApi.post(`/api/bookings/${booking.bookingId}/payments/verify`, {
              razorpayOrderId: razorpay_order_id,
              razorpayPaymentId: razorpay_payment_id,
              razorpaySignature: razorpay_signature,
            })
            setSuccess('Payment successful. Your payment has been verified.')
            await loadMyRides()
          } catch (err) {
            setError(err.response?.data?.message || 'Payment could not be verified. Please try again.')
          } finally {
            setPayingBookingId(null)
          }
        },
        onDismissed: () => {
          setPayingBookingId(null)
          setError('Payment was cancelled before completion.')
        },
        onFailed: () => {
          setPayingBookingId(null)
          setError('Payment failed. Your booking and reserved seats are unchanged.')
        },
      })
    } catch (err) {
      setPayingBookingId(null)
      setError(err.response?.data?.message || err.message || 'Unable to start payment.')
    }
  }

  const handleBookingAction = async (booking, status, event) => {
    event.stopPropagation()
    if (payingBookingId) return
    if (status === 'REJECTED' && !window.confirm('Reject this pending booking? This does not reserve any seats.')) return

    setError('')
    setSuccess('')
    setPayingBookingId(booking.bookingId)
    try {
      await bookingApi.patch(`/api/bookings/${booking.bookingId}/status`, { status })
      await loadMyRides()
      setSuccess(status === 'CONFIRMED'
        ? 'Booking accepted. Seats have been reserved and the passenger can now pay.'
        : 'Booking rejected. No seats were reserved.')
    } catch (err) {
      setError(err.response?.data?.message || (status === 'CONFIRMED'
        ? 'Unable to accept this booking. Seats may no longer be available.'
        : 'Unable to reject this booking.'))
    } finally {
      setPayingBookingId(null)
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      loadMyRides()
    })
  }, [loadMyRides])

  if (isLoading) {
    return (
      <section className="grid min-h-[400px] place-items-center">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle className="animate-spin text-[#2563eb]" size={32} />
          <p className="text-sm font-medium text-[#53637f]">Loading your rides...</p>
        </div>
      </section>
    )
  }

  const displayRides = activeTab === 'offered' ? offeredRides : bookedRides

  return (
    <section className="bg-[#f6f9ff] px-1 py-1 sm:px-2 sm:py-2">
      <div className="mx-auto max-w-[1120px]">
        <div className="mb-6">
          <h1 className="m-0 text-2xl font-bold tracking-[-0.035em] text-[#12214a] sm:text-[1.8rem]">
            {isDriver ? 'My Rides' : 'My Bookings'}
          </h1>
          <p className="mt-1 text-sm text-[#647590]">
            {isDriver ? 'Manage your offered rides and bookings' : 'View and manage your ride bookings'}
          </p>
        </div>

        {/* Show tabs only for drivers */}
        {isDriver ? (
          <div className="mb-6 flex gap-2 overflow-hidden rounded-lg border border-[#e0e9f7] bg-white p-1">
            <button
              className={`flex-1 rounded-md px-4 py-2.5 text-sm font-bold transition ${
                activeTab === 'offered'
                  ? 'bg-[#2563eb] text-white shadow-sm'
                  : 'text-[#647590] hover:bg-slate-50'
              }`}
              onClick={() => setDriverActiveTab('offered')}
              type="button"
            >
              Offered Rides ({offeredRides.length})
            </button>
            <button
              className={`flex-1 rounded-md px-4 py-2.5 text-sm font-bold transition ${
                activeTab === 'booked'
                  ? 'bg-[#2563eb] text-white shadow-sm'
                  : 'text-[#647590] hover:bg-slate-50'
              }`}
              onClick={() => setDriverActiveTab('booked')}
              type="button"
            >
              My Bookings ({bookedRides.length})
            </button>
          </div>
        ) : null}

        {error && (
          <div className="mb-5 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-100 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            {success}
          </div>
        )}

        {displayRides.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-[#e0e9f7] bg-white px-8 py-10 text-center">
            <CarFront className="text-[#647590]" size={40} />
            <p className="mt-3 max-w-md text-sm font-medium text-[#53637f]">
              {isDriver && activeTab === 'offered'
                ? 'You have not offered any rides yet. Create a ride to get started!'
                : 'You have not booked any rides yet. Find a ride to get started!'}
            </p>
            <button
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#164bc7]"
              onClick={() =>
                navigate(
                  isDriver && activeTab === 'offered'
                    ? '/driver/rides/create'
                    : isDriver
                    ? '/driver/rides/find'
                    : '/rides/find'
                )
              }
              type="button"
            >
              {isDriver && activeTab === 'offered' ? 'Create Ride' : 'Find Rides'}
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {displayRides.map((ride) => (
              <RideCard
                key={ride.bookingId || ride.id}
                ride={ride}
                showExpiredStatus={isDriver && activeTab === 'offered'}
                onPayNow={!isDriver ? handlePayNow : undefined}
                onBookingAction={isDriver && activeTab === 'booked' ? handleBookingAction : undefined}
                isPaying={payingBookingId === ride.bookingId}
                onViewProfile={(request) => setProfileRequest(request)}
                onClick={ride.rideDetailsUnavailable ? undefined : () => navigate(
                  isDriver && activeTab === 'booked'
                    ? `/driver/bookings/${ride.bookingId}`
                    : isDriver ? `/driver/rides/${ride.id}` : `/rides/bookings/${ride.bookingId}`
                )}
              />
            ))}
          </div>
        )}
      </div>
      {profileRequest && <ProfileDetailsModal {...profileRequest} onClose={() => setProfileRequest(null)} />}
    </section>
  )
}

function RideCard({ ride, showExpiredStatus, onPayNow, onBookingAction, onViewProfile, isPaying, onClick }) {
  const { user } = useAuth()
  const departureDate = new Date(ride.departureTime).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  const departureTime = new Date(ride.departureTime).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const statusColors = {
    PENDING: 'bg-yellow-100 text-yellow-700',
    ACCEPTED: 'bg-blue-100 text-blue-700',
    STARTED: 'bg-purple-100 text-purple-700',
    COMPLETED: 'bg-green-100 text-green-700',
    REJECTED: 'bg-red-100 text-red-700',
    CANCELLED: 'bg-red-100 text-red-700',
    EXPIRED: 'bg-orange-100 text-orange-700',
  }

  // Check if current user is the driver or passenger
  const isDriver = ride.driverId === user?.id
  const isPassenger = ride.passengerId === user?.id
  const displayStatus = showExpiredStatus ? (ride.displayStatus || ride.status) : (ride.bookingStatus || ride.status)
  const isDriverBooking = Boolean(onBookingAction && isDriver && ride.bookingId)
  const bookedAt = ride.bookedAt ? new Date(ride.bookedAt).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }) : 'Not available'

  return (
    <article
      className={`group overflow-hidden rounded-xl border border-[#e0e9f7] bg-white p-5 shadow-sm transition ${ride.rideDetailsUnavailable ? '' : 'cursor-pointer hover:border-[#2563eb] hover:shadow-md'}`}
      onClick={onClick}
    >
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-full bg-[#eef5ff] text-sm font-bold text-[#2563eb]">
            <UserRound size={18} />
          </div>
          <div>
            <p className="text-sm font-bold text-[#182950]">
              {isDriver ? 'You (Driver)' : isPassenger ? 'Your Booking' : 'Ride'}
            </p>
            <p className="text-xs text-[#647590]">Ride ID: {ride.id}{ride.bookingId ? ` · Booking ID: ${ride.bookingId}` : ''}</p>
            {ride.vehicleInfo?.vehicleNumber && (
              <p className="mt-1 text-sm font-bold text-[#12214a]">
                🚗 {ride.vehicleInfo.vehicleNumber}
              </p>
            )}
          </div>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            statusColors[displayStatus] || 'bg-gray-100 text-gray-700'
          }`}
        >
          {displayStatus === 'EXPIRED' ? 'EXPIRED – Departure time passed' : displayStatus}
        </span>
      </div>

      <div className="mb-4 space-y-3">
        <div className="flex items-start gap-2">
          <MapPin className="mt-0.5 flex-shrink-0 text-[#2563eb]" size={16} />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#647590]">From</p>
            <p className="truncate text-sm font-bold text-[#182950]">{ride.source}</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <MapPin className="mt-0.5 flex-shrink-0 text-[#f97316]" size={16} />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#647590]">To</p>
            <p className="truncate text-sm font-bold text-[#182950]">{ride.destination}</p>
          </div>
        </div>
      </div>

      <div className="mb-4 flex items-center gap-4 text-xs text-[#647590]">
        <div className="flex items-center gap-1">
          <CalendarDays size={14} />
          <span>{departureDate}</span>
        </div>
        <div className="font-medium">{departureTime}</div>
      </div>

      <div className="flex items-center justify-between border-t border-[#edf1f8] pt-4">
        <div className="flex items-center gap-1">
          <IndianRupee size={16} className="text-[#2563eb]" />
          <span className="text-lg font-bold text-[#182950]">
            {ride.rideDetailsUnavailable ? ride.totalPrice : ride.pricePerSeat}
          </span>
          <span className="text-xs text-[#647590]">
            {ride.rideDetailsUnavailable ? 'total fare' : 'per seat'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-[#647590]">
            {ride.rideDetailsUnavailable ? `${ride.bookedSeats} booked` : `${ride.availableSeats} seats`}
          </span>
          {!ride.rideDetailsUnavailable && <ArrowRight className="text-[#2563eb] transition group-hover:translate-x-1" size={18} />}
        </div>
      </div>
      {!isDriver && ride.bookingId && !ride.rideDetailsUnavailable && (
        <div className="mt-4 grid gap-1 border-t border-[#edf1f8] pt-4 text-xs text-[#53637f] sm:grid-cols-2">
          <p className="m-0"><span className="font-bold text-[#182950]">Driver ID:</span> {ride.driverId ?? 'Unavailable'}</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Vehicle:</span> {ride.vehicleNumber || 'Unavailable'}</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Booking status:</span> {ride.bookingStatus}</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Total fare:</span> ₹{ride.totalPrice ?? 'Unavailable'}</p>
          <button className="mt-2 justify-self-start font-bold text-[#2563eb] hover:underline" onClick={(event) => { event.stopPropagation(); onClick() }} type="button">View Details</button>
        </div>
      )}
      {isDriverBooking && (
        <div className="mt-4 grid gap-2 border-t border-[#edf1f8] pt-4 text-sm text-[#53637f] sm:grid-cols-2">
          <p className="m-0 sm:col-span-2 text-xs font-bold uppercase tracking-[0.035em] text-[#72829d]">Student Booking Information</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Booking ID:</span> {ride.bookingId}</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Booking Status:</span> {ride.bookingStatus}</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Passenger:</span> ID {ride.passengerId}</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Booking ID:</span> {ride.bookingId}</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Seats:</span> {ride.bookedSeats}</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Total fare:</span> ₹{ride.totalPrice}</p>
          <p className="m-0 sm:col-span-2"><span className="font-bold text-[#182950]">Booked:</span> {bookedAt}</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Payment Status:</span> {ride.paymentStatus || 'NOT_STARTED'}</p>
          <p className="m-0 sm:col-span-2 pt-2 text-xs font-bold uppercase tracking-[0.035em] text-[#72829d]">Ride Information</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Driver ID:</span> {ride.driverId}</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Available Seats:</span> {ride.availableSeats}</p>
          {ride.vehicleInfo?.vehicleNumber && <p className="m-0"><span className="font-bold text-[#182950]">Vehicle:</span> {ride.vehicleInfo.vehicleNumber}</p>}
          <button className="justify-self-start text-xs font-bold text-[#2563eb] hover:underline" onClick={(event) => { event.stopPropagation(); onClick() }} type="button">View Booking Details</button>
          {['PENDING', 'CONFIRMED'].includes(ride.bookingStatus) && <button className="justify-self-start text-xs font-bold text-[#2563eb] hover:underline" onClick={(event) => { event.stopPropagation(); onViewProfile({ bookingId: ride.bookingId, personId: ride.passengerId, title: 'Student Details' }) }} type="button">View Student Details</button>}
        </div>
      )}
      {!isDriver && ride.bookingId && ride.driverId && !ride.rideDetailsUnavailable && (
        <div className="mt-4 border-t border-[#edf1f8] pt-4">
          <button className="text-xs font-bold text-[#2563eb] hover:underline" onClick={(event) => { event.stopPropagation(); onViewProfile({ bookingId: ride.bookingId, personId: ride.driverId, title: 'Driver Details' }) }} type="button">View Driver Details</button>
        </div>
      )}
      {ride.rideDetailsUnavailable && (
        <div className="mt-4 grid gap-2 border-t border-[#edf1f8] pt-4 text-sm text-[#53637f] sm:grid-cols-2">
          <p className="m-0"><span className="font-bold text-[#182950]">Booking ID:</span> {ride.bookingId}</p>
          <p className="m-0"><span className="font-bold text-[#182950]">Seats booked:</span> {ride.bookedSeats}</p>
          <p className="m-0 sm:col-span-2">Ride details could not be loaded. Your booking and payment records are still available.</p>
        </div>
      )}
      {isDriverBooking && ride.bookingStatus === 'PENDING' && (
        <div className="mt-4 flex flex-wrap gap-3 border-t border-[#edf1f8] pt-4">
          <button
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#164bc7] disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isPaying}
            onClick={(event) => onBookingAction(ride, 'CONFIRMED', event)}
            type="button"
          >
            <CheckCircle2 size={15} />
            {isPaying ? 'Accepting...' : 'Accept Booking'}
          </button>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isPaying}
            onClick={(event) => onBookingAction(ride, 'REJECTED', event)}
            type="button"
          >
            <X size={15} />
            {isPaying ? 'Rejecting...' : 'Reject Booking'}
          </button>
        </div>
      )}
      {onPayNow && (
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#edf1f8] pt-4">
          <span className="text-xs font-bold text-[#647590]">{paymentStatusLabel(ride.paymentStatus)}</span>
          {canPayForBooking({ status: ride.bookingStatus, paymentStatus: ride.paymentStatus }) && (
            <button
              className="rounded-lg bg-[#2563eb] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#164bc7] disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isPaying}
              onClick={(event) => onPayNow(ride, event)}
              type="button"
            >
              {isPaying ? 'Opening payment...' : paymentActionLabel(ride.paymentStatus)}
            </button>
          )}
        </div>
      )}
    </article>
  )
}

export default MyRidesPage
