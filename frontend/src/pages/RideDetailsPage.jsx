import { useCallback, useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Car,
  CarFront,
  CheckCircle2,
  Clock,
  IndianRupee,
  LoaderCircle,
  MapPin,
  UserRound,
  X,
} from 'lucide-react'
import { bookingApi, rideApi } from '../api/client'
import useAuth from '../hooks/useAuth'
import ProfileDetailsModal from '../components/ProfileDetailsModal'
import { openBookingPayment } from '../utils/bookingPayment'
import { canPayForBooking, paymentActionLabel, paymentStatusLabel } from '../utils/paymentUi'

function RideDetailsPage() {
  const { rideId } = useParams()
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [ride, setRide] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isActionLoading, setIsActionLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [existingBooking, setExistingBooking] = useState(null)
  const [isBookingLoading, setIsBookingLoading] = useState(true)
  const [isProfileOpen, setIsProfileOpen] = useState(false)

  const loadRideDetails = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const { data } = await rideApi.get(`/api/rides/${rideId}`)
      setRide(data)
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load ride details.')
    } finally {
      setIsLoading(false)
    }
  }, [rideId])

  useEffect(() => {
    queueMicrotask(() => {
      loadRideDetails()
    })
  }, [loadRideDetails])

  const loadExistingBooking = useCallback(async () => {
    if (!user?.id) return
    setIsBookingLoading(true)
    try {
      const { data } = await bookingApi.get(`/api/bookings/passenger/${user.id}`)
      setExistingBooking(data.find((booking) => Number(booking.rideId) === Number(rideId)) || null)
    } catch {
      // Booking creation remains protected by the backend; do not render fake state here.
      setExistingBooking(null)
    } finally {
      setIsBookingLoading(false)
    }
  }, [rideId, user])

  useEffect(() => {
    queueMicrotask(() => {
      loadExistingBooking()
    })
  }, [loadExistingBooking])

  const handleAcceptRide = async () => {
    setError('')
    setSuccess('')
    setIsActionLoading(true)

    try {
      await bookingApi.post('/api/bookings', {
        rideId: Number(rideId),
        passengerId: user.id,
        seats: 1,
      })
      await loadRideDetails()
      await loadExistingBooking()
      setSuccess('Ride booked successfully! The driver will be notified.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to book ride.')
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleStartRide = async () => {
    setError('')
    setSuccess('')
    setIsActionLoading(true)

    try {
      const { data } = await rideApi.patch(`/api/rides/${rideId}/start`)
      setRide(data)
      setSuccess('Ride started successfully!')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start ride.')
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleCompleteRide = async () => {
    setError('')
    setSuccess('')
    setIsActionLoading(true)

    try {
      const { data } = await rideApi.patch(`/api/rides/${rideId}/complete`)
      setRide(data)
      setSuccess('Ride completed successfully!')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to complete ride.')
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleCancelRide = async () => {
    if (!confirm('Are you sure you want to cancel this ride?')) return

    setError('')
    setSuccess('')
    setIsActionLoading(true)

    try {
      const { data } = await rideApi.patch(`/api/rides/${rideId}/cancel`)
      setRide(data)
      setSuccess('Ride cancelled successfully.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel ride.')
    } finally {
      setIsActionLoading(false)
    }
  }

  const handlePayNow = async () => {
    if (!existingBooking || isActionLoading) return

    setError('')
    setSuccess('')
    setIsActionLoading(true)
    try {
      await openBookingPayment(existingBooking.id, {
        onVerified: async ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) => {
          try {
            await bookingApi.post(`/api/bookings/${existingBooking.id}/payments/verify`, {
              razorpayOrderId: razorpay_order_id,
              razorpayPaymentId: razorpay_payment_id,
              razorpaySignature: razorpay_signature,
            })
            setSuccess('Payment successful. Your payment has been verified.')
            await loadExistingBooking()
          } catch (err) {
            setError(err.response?.data?.message || 'Payment could not be verified. Please try again.')
          } finally {
            setIsActionLoading(false)
          }
        },
        onDismissed: () => {
          setIsActionLoading(false)
          setError('Payment was cancelled before completion.')
        },
        onFailed: () => {
          setIsActionLoading(false)
          setError('Payment failed. Your booking and reserved seats are unchanged.')
        },
      })
    } catch (err) {
      setIsActionLoading(false)
      setError(err.response?.data?.message || err.message || 'Unable to start payment.')
    }
  }

  if (isLoading) {
    return (
      <section className="grid min-h-[400px] place-items-center">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle className="animate-spin text-[#2563eb]" size={32} />
          <p className="text-sm font-medium text-[#53637f]">Loading ride details...</p>
        </div>
      </section>
    )
  }

  if (!ride) {
    return (
      <section className="bg-[#f6f9ff] px-1 py-1 sm:px-2 sm:py-2">
        <div className="mx-auto max-w-[720px]">
          <div className="flex flex-col items-center rounded-2xl border border-[#e0e9f7] bg-white px-8 py-10 text-center">
            <AlertCircle className="text-red-500" size={40} />
            <p className="mt-3 max-w-md text-sm font-medium text-[#53637f]">
              {error || 'Ride not found.'}
            </p>
            <button
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#164bc7]"
              onClick={() => navigate('/dashboard')}
              type="button"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </section>
    )
  }

  const isDriver = ride.driverId === user.id
  const isPassenger = Boolean(existingBooking) || ride.passengerId === user.id
  const isDriverSearchRoute = location.pathname.startsWith('/driver/rides/find/')

  if (user?.role === 'DRIVER' && !isDriver && !isDriverSearchRoute) {
    return <Navigate to="/driver/rides/my" replace />
  }

  const canAccept = !isDriver && !isBookingLoading && !existingBooking && ride.status === 'PENDING' && ride.availableSeats > 0
  const canStart = isDriver && ride.status === 'ACCEPTED'
  const canComplete = isDriver && ride.status === 'STARTED'
  const canCancel =
    (isDriver || isPassenger) &&
    ['PENDING', 'ACCEPTED'].includes(ride.status)
  const canPay = canPayForBooking(existingBooking)

  const departureDate = new Date(ride.departureTime).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const departureTime = new Date(ride.departureTime).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })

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

  return (
    <section className="bg-[#f6f9ff] px-1 py-1 sm:px-2 sm:py-2">
      <div className="mx-auto max-w-[720px]">
        <button
          className="mb-4 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-[#2563eb] transition hover:bg-blue-50"
          onClick={() => {
            // Navigate based on user role
            if (user?.role === 'DRIVER') {
              navigate(isDriverSearchRoute ? '/driver/rides/find' : '/driver/rides/my')
            } else {
              // Student should go back to Find Rides (where they found this ride)
              navigate('/rides/find')
            }
          }}
          type="button"
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="m-0 text-2xl font-bold tracking-[-0.035em] text-[#12214a] sm:text-[1.8rem]">
              Ride Details
            </h1>
            <p className="mt-1 text-sm text-[#647590]">Ride ID: {ride.id}</p>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <span
              className={`rounded-lg border px-4 py-2 text-sm font-bold ${
                statusColors[ride.status] || 'bg-gray-100 text-gray-700 border-gray-200'
              }`}
            >
              Ride Status: {ride.status}
            </span>
            {existingBooking && (
              <>
                <span
                  className={`rounded-lg border px-4 py-2 text-sm font-bold ${
                    statusColors[existingBooking.status] || 'bg-gray-100 text-gray-700 border-gray-200'
                  }`}
                >
                  Your Booking Status: {existingBooking.status}
                </span>
                <span
                  className={`rounded-lg border px-4 py-2 text-sm font-bold ${
                    statusColors[existingBooking.paymentStatus] || 'bg-gray-100 text-gray-700 border-gray-200'
                  }`}
                >
                  Payment Status: {existingBooking.paymentStatus}
                </span>
              </>
            )}
          </div>
        </div>

        {success && (
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-green-100 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <article className="overflow-hidden rounded-2xl border border-[#e0e9f7] bg-white shadow-sm">
          <div className="p-5 sm:p-7">
            <div className="mb-6 grid gap-5 sm:grid-cols-2">
              <DetailItem icon={UserRound} label="Driver ID" value={ride.driverId} />
              <DetailItem
                icon={UserRound}
                label="Passenger ID"
                value={ride.passengerId || 'Not assigned yet'}
              />
            </div>

            <div className="mb-6 space-y-4">
              <DetailItem icon={MapPin} label="Pickup Location" value={ride.source} />
              <DetailItem
                icon={MapPin}
                iconColor="text-[#f97316]"
                label="Drop Location"
                value={ride.destination}
              />
            </div>

            <div className="mb-6 grid gap-5 sm:grid-cols-2">
              <DetailItem icon={CalendarDays} label="Date" value={departureDate} />
              <DetailItem icon={Clock} label="Time" value={departureTime} />
            </div>

            <div className="mb-6 grid gap-5 sm:grid-cols-2">
              <DetailItem
                icon={IndianRupee}
                label="Price per Seat"
                value={`₹${ride.pricePerSeat}`}
              />
              <DetailItem
                icon={CarFront}
                label="Available Seats"
                value={ride.availableSeats}
              />
            </div>

            {ride.notes && (
              <div className="mb-6">
                <DetailItem icon={AlertCircle} label="Notes" value={ride.notes} />
              </div>
            )}

            {ride.vehicleInfo && existingBooking && (
              <div className="mb-6 rounded-lg border border-[#e0e9f7] bg-[#f6f9ff] p-5">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.035em] text-[#72829d]">
                  <Car size={16} className="text-[#2563eb]" />
                  Driver Vehicle Details
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <VehicleDetailItem label="Vehicle Number" value={ride.vehicleInfo.vehicleNumber} />
                  <VehicleDetailItem label="Vehicle Type" value={ride.vehicleInfo.vehicleType} />
                  <VehicleDetailItem label="Model" value={ride.vehicleInfo.vehicleModel} />
                  <VehicleDetailItem label="Color" value={ride.vehicleInfo.vehicleColor} />
                  <VehicleDetailItem label="Total Seats" value={ride.vehicleInfo.totalSeats} />
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 border-t border-[#edf1f8] pt-6">
              {!isDriver && !isBookingLoading && existingBooking && (
                <div className="w-full rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="m-0">{existingBooking.status === 'PENDING' ? 'Booking Request Pending' : existingBooking.status === 'REJECTED' ? 'Booking Request Rejected' : existingBooking.status === 'CANCELLED' ? 'Booking Cancelled' : existingBooking.paymentStatus === 'PAID' ? 'Already Booked — Payment Paid' : 'Booking Confirmed'}</p>
                      {existingBooking.status === 'CONFIRMED' && <p className="mt-1 text-xs font-bold text-[#647590]">{paymentStatusLabel(existingBooking.paymentStatus)}</p>}
                    </div>
                    {canPay && (
                      <button
                        className="inline-flex w-full items-center justify-center rounded-lg bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#164bc7] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                        disabled={isActionLoading}
                        onClick={handlePayNow}
                        type="button"
                      >
                        {isActionLoading ? 'Opening payment...' : paymentActionLabel(existingBooking.paymentStatus)}
                      </button>
                    )}
                  </div>
                  <button className="mt-2 font-bold text-[#2563eb] underline" onClick={() => navigate('/rides/my')} type="button">View My Booking</button>
                </div>
              )}
              {!isDriver && !isBookingLoading && !existingBooking && ride.availableSeats <= 0 && (
                <div className="w-full rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">No Seats Available</div>
              )}
              {!isDriver && existingBooking && (
                <button className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-5 py-2.5 text-sm font-bold text-[#2563eb] transition hover:bg-blue-50" onClick={() => setIsProfileOpen(true)} type="button"><UserRound size={16} />View Driver Details</button>
              )}
              {canAccept && (
                <button
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#164bc7] disabled:opacity-60 sm:flex-none"
                  disabled={isActionLoading}
                  onClick={handleAcceptRide}
                  type="button"
                >
                  <CheckCircle2 size={16} />
                  {isActionLoading ? 'Processing...' : 'Book This Ride'}
                </button>
              )}

              {canStart && (
                <button
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-purple-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-purple-700 disabled:opacity-60 sm:flex-none"
                  disabled={isActionLoading}
                  onClick={handleStartRide}
                  type="button"
                >
                  <CarFront size={16} />
                  {isActionLoading ? 'Processing...' : 'Start Ride'}
                </button>
              )}

              {canComplete && (
                <button
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-green-700 disabled:opacity-60 sm:flex-none"
                  disabled={isActionLoading}
                  onClick={handleCompleteRide}
                  type="button"
                >
                  <CheckCircle2 size={16} />
                  {isActionLoading ? 'Processing...' : 'Complete Ride'}
                </button>
              )}

              {canCancel && (
                <button
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-5 py-2.5 text-sm font-bold text-red-600 shadow-sm transition hover:bg-red-50 disabled:opacity-60 sm:flex-none"
                  disabled={isActionLoading}
                  onClick={handleCancelRide}
                  type="button"
                >
                  <X size={16} />
                  {isActionLoading ? 'Processing...' : 'Cancel Ride'}
                </button>
              )}
            </div>
          </div>
        </article>
      </div>
      {isProfileOpen && existingBooking && <ProfileDetailsModal bookingId={existingBooking.id} personId={ride.driverId} title="Driver Details" onClose={() => setIsProfileOpen(false)} />}
    </section>
  )
}

function DetailItem({ icon: Icon, iconColor = 'text-[#2563eb]', label, value }) {
  return (
    <div>
      <dt className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.035em] text-[#72829d]">
        <Icon className={iconColor} size={14} />
        {label}
      </dt>
      <dd className="text-sm font-bold text-[#182950]">{value}</dd>
    </div>
  )
}

function VehicleDetailItem({ label, value }) {
  return (
    <div>
      <dt className="mb-1 text-xs font-semibold text-[#72829d]">{label}</dt>
      <dd className="text-sm font-bold text-[#182950]">{value}</dd>
    </div>
  )
}

export default RideDetailsPage
