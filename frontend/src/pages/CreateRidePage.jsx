import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  CarFront,
  CheckCircle2,
  IndianRupee,
  MapPin,
  Save,
  Users,
} from 'lucide-react'
import { rideApi } from '../api/client'
import useAuth from '../hooks/useAuth'
import { hasValidationErrors, validateRide } from '../utils/formValidation'

function CreateRidePage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [form, setForm] = useState({
    source: '',
    destination: '',
    departureTime: '',
    availableSeats: '1',
    pricePerSeat: '',
    notes: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  // Get minimum datetime (current time)
  const getMinDateTime = () => {
    const now = new Date()
    // Add 10 minutes buffer
    now.setMinutes(now.getMinutes() + 10)
    return now.toISOString().slice(0, 16)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const validationErrors = validateRide(form)
    setFieldErrors(validationErrors)
    if (hasValidationErrors(validationErrors)) {
      document.getElementById(Object.keys(validationErrors).find((field) => validationErrors[field]))?.focus()
      return
    }
    setError('')
    setSuccess('')
    setIsSubmitting(true)

    const rideData = {
      driverId: user.id,
      type: 'OFFERING',
      source: form.source.trim(),
      destination: form.destination.trim(),
      departureTime: form.departureTime,
      availableSeats: parseInt(form.availableSeats, 10),
      pricePerSeat: parseFloat(form.pricePerSeat),
      notes: form.notes.trim() || null,
    }

    try {
      const { data } = await rideApi.post('/api/rides', rideData)
      setSuccess('Ride created successfully!')
      setTimeout(() => {
        // Redirect based on user role
        const redirectPath = user?.role === 'DRIVER' 
          ? `/driver/rides/my` 
          : `/rides/${data.id}`
        navigate(redirectPath)
      }, 1500)
    } catch (err) {
      const fieldErrors = err.response?.data?.fieldErrors
      if (fieldErrors) {
        // Display first field error
        const firstError = Object.values(fieldErrors)[0]
        setError(firstError || 'Validation failed. Please check your inputs.')
      } else {
        setError(
          err.response?.data?.message || 'Failed to create ride. Please try again.'
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateField = (field, value) => {
    const nextForm = { ...form, [field]: value }
    setForm(nextForm)
    setFieldErrors((current) => current[field] ? { ...current, [field]: validateRide(nextForm)[field] } : current)
  }

  const validateField = (field) => setFieldErrors((current) => ({ ...current, [field]: validateRide(form)[field] }))

  const inputClassName = (field) => `w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm font-medium text-[#162750] outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-[#e5efff] ${fieldErrors[field] ? 'border-red-500' : 'border-[#cfdbec]'}`

  return (
    <section className="bg-[#f6f9ff] px-1 py-1 sm:px-2 sm:py-2">
      <div className="mx-auto max-w-[720px]">
        <div className="mb-6">
          <h1 className="m-0 text-2xl font-bold tracking-[-0.035em] text-[#12214a] sm:text-[1.8rem]">
            Create Ride
          </h1>
          <p className="mt-1 text-sm text-[#647590]">
            Offer a ride to fellow students
          </p>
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
          <form className="p-5 sm:p-7" noValidate onSubmit={handleSubmit}>
            <div className="mb-6 border-b border-[#edf1f8] pb-5">
              <h2 className="m-0 text-lg font-bold tracking-[-0.02em] text-[#14244c]">
                Ride Details
              </h2>
              <p className="mt-1 text-sm text-[#647590]">
                Fill in the details about your ride offer
              </p>
            </div>

            <div className="space-y-5">
              <label className="block">
                <span className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#304260]">
                  <MapPin size={15} className="text-[#2563eb]" />
                  Pickup Location (From)
                </span>
                <input
                  aria-describedby={fieldErrors.source ? 'source-error' : undefined}
                  aria-invalid={Boolean(fieldErrors.source)}
                  className={inputClassName('source')}
                  id="source"
                  placeholder="e.g., Satellite, Ahmedabad"
                  type="text"
                  value={form.source}
                  onBlur={() => validateField('source')}
                  onChange={(e) => updateField('source', e.target.value)}
                />
                {fieldErrors.source && <p className="mt-1.5 text-xs font-medium text-red-600" id="source-error">{fieldErrors.source}</p>}
              </label>

              <label className="block">
                <span className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#304260]">
                  <MapPin size={15} className="text-[#f97316]" />
                  Drop Location (To)
                </span>
                <input
                  aria-describedby={fieldErrors.destination ? 'destination-error' : undefined}
                  aria-invalid={Boolean(fieldErrors.destination)}
                  className={inputClassName('destination')}
                  id="destination"
                  placeholder="e.g., Gujarat University, Ahmedabad"
                  type="text"
                  value={form.destination}
                  onBlur={() => validateField('destination')}
                  onChange={(e) => updateField('destination', e.target.value)}
                />
                {fieldErrors.destination && <p className="mt-1.5 text-xs font-medium text-red-600" id="destination-error">{fieldErrors.destination}</p>}
              </label>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#304260]">
                    <CalendarDays size={15} className="text-[#2563eb]" />
                    Departure Date & Time
                  </span>
                  <input
                    aria-describedby={fieldErrors.departureTime ? 'departureTime-error' : undefined}
                    aria-invalid={Boolean(fieldErrors.departureTime)}
                    className={inputClassName('departureTime')}
                    id="departureTime"
                    type="datetime-local"
                    min={getMinDateTime()}
                    value={form.departureTime}
                    onBlur={() => validateField('departureTime')}
                    onChange={(e) => updateField('departureTime', e.target.value)}
                  />
                  {fieldErrors.departureTime && <p className="mt-1.5 text-xs font-medium text-red-600" id="departureTime-error">{fieldErrors.departureTime}</p>}
                  <p className="mt-1.5 text-xs text-[#7b8ca7]">
                    Departure time must be at least 10 minutes in the future
                  </p>
                </label>

                <label className="block">
                  <span className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#304260]">
                    <Users size={15} className="text-[#2563eb]" />
                    Available Seats
                  </span>
                  <input
                    aria-describedby={fieldErrors.availableSeats ? 'availableSeats-error' : undefined}
                    aria-invalid={Boolean(fieldErrors.availableSeats)}
                    className={inputClassName('availableSeats')}
                    id="availableSeats"
                    min="1"
                    max="10"
                    type="number"
                    value={form.availableSeats}
                    onBlur={() => validateField('availableSeats')}
                    onChange={(e) => updateField('availableSeats', e.target.value)}
                  />
                  {fieldErrors.availableSeats && <p className="mt-1.5 text-xs font-medium text-red-600" id="availableSeats-error">{fieldErrors.availableSeats}</p>}
                </label>
              </div>

              <label className="block">
                <span className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#304260]">
                  <IndianRupee size={15} className="text-[#2563eb]" />
                  Price Per Seat (₹)
                </span>
                <input
                  aria-describedby={fieldErrors.pricePerSeat ? 'pricePerSeat-error' : undefined}
                  aria-invalid={Boolean(fieldErrors.pricePerSeat)}
                  className={inputClassName('pricePerSeat')}
                  id="pricePerSeat"
                  min="0"
                  placeholder="e.g., 50"
                  step="0.01"
                  type="number"
                  value={form.pricePerSeat}
                  onBlur={() => validateField('pricePerSeat')}
                  onChange={(e) => updateField('pricePerSeat', e.target.value)}
                />
                {fieldErrors.pricePerSeat && <p className="mt-1.5 text-xs font-medium text-red-600" id="pricePerSeat-error">{fieldErrors.pricePerSeat}</p>}
              </label>

              <label className="block">
                <span className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#304260]">
                  <CarFront size={15} className="text-[#2563eb]" />
                  Additional Notes (Optional)
                </span>
                <textarea
                  className="w-full rounded-lg border border-[#cfdbec] bg-white px-3.5 py-2.5 text-sm font-medium text-[#162750] outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-[#e5efff]"
                  placeholder="Any special instructions or preferences..."
                  rows="3"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </label>
            </div>

            <div className="mt-8 flex gap-3 border-t border-[#edf1f8] pt-5">
              <button
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_16px_rgba(37,99,235,0.16)] transition hover:bg-[#164bc7] disabled:opacity-60"
                disabled={isSubmitting}
                type="submit"
              >
                <Save size={16} />
                {isSubmitting ? 'Creating Ride...' : 'Create Ride'}
              </button>
              <button
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#cdd9eb] bg-white px-5 py-2.5 text-sm font-bold text-[#273a60] transition hover:bg-slate-50"
                disabled={isSubmitting}
                onClick={() => navigate('/dashboard')}
                type="button"
              >
                Cancel
              </button>
            </div>
          </form>
        </article>
      </div>
    </section>
  )
}

export default CreateRidePage
