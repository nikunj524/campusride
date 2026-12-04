import { useEffect, useRef, useState } from 'react'
import { AlertCircle, LoaderCircle, Mail, Phone, ShieldCheck, UserRound, X } from 'lucide-react'
import { userApi } from '../api/client'

function ProfileDetailsModal({ bookingId, personId, title, onClose }) {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const closeButtonRef = useRef(null)
  const previousFocusRef = useRef(null)

  useEffect(() => {
    let active = true
    previousFocusRef.current = document.activeElement
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    async function loadProfile() {
      try {
        const { data } = await userApi.get(`/api/users/${personId}/booking/${bookingId}/contact`)
        if (active) setProfile(data)
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Profile details are unavailable.')
      }
    }
    loadProfile()
    return () => {
      active = false
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
      previousFocusRef.current?.focus?.()
    }
  }, [bookingId, personId, onClose])

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 grid place-items-center bg-[#12214a]/45 p-4"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
      role="dialog"
    >
      <section className="w-full max-w-md rounded-2xl border border-[#dbe8fc] bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="m-0 text-xl font-bold text-[#12214a]">{title}</h2>
            <p className="mt-1 text-sm text-[#647590]">Contact information for this booking</p>
          </div>
          <button ref={closeButtonRef} aria-label="Close profile details" className="rounded-lg p-2 text-[#53637f] transition hover:bg-blue-50 hover:text-[#2563eb]" onClick={onClose} type="button">
            <X size={20} />
          </button>
        </div>
        {!profile && !error && <div className="grid min-h-40 place-items-center text-sm font-medium text-[#53637f]"><span className="flex items-center gap-2"><LoaderCircle className="animate-spin text-[#2563eb]" size={20} />Loading profile...</span></div>}
        {error && <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl bg-red-50 p-5 text-center text-sm font-medium text-red-700"><AlertCircle size={26} />{error}</div>}
        {profile && (
          <dl className="space-y-4">
            <ProfileItem icon={UserRound} label="Full name" value={`${profile.firstName} ${profile.lastName}`.trim()} />
            <ProfileItem icon={UserRound} label={title === 'Driver Details' ? 'Driver ID' : 'Passenger ID'} value={profile.id} />
            <ProfileItem icon={Mail} label="Email" value={profile.email} />
            <ProfileItem icon={Phone} label="Phone number" value={profile.phoneNumber} />
            <ProfileItem icon={ShieldCheck} label="Role" value={profile.role} />
          </dl>
        )}
      </section>
    </div>
  )
}

function ProfileItem({ icon: Icon, label, value }) {
  return <div className="flex gap-3 rounded-xl bg-[#f6f9ff] p-3"><Icon className="mt-0.5 shrink-0 text-[#2563eb]" size={18} /><div><dt className="text-xs font-bold uppercase tracking-wide text-[#72829d]">{label}</dt><dd className="mt-0.5 break-words text-sm font-bold text-[#182950]">{value || 'Unavailable'}</dd></div></div>
}

export default ProfileDetailsModal
