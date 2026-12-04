const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^[0-9+() -]{7,20}$/

const isBlank = (value) => !value || !value.trim()

export const validateEmail = (email) => {
  if (isBlank(email)) return 'Email is required.'
  return EMAIL_PATTERN.test(email.trim()) ? '' : 'Please enter a valid email address.'
}

const validatePassword = (password, label = 'Password') => {
  if (!password) return `${label} is required.`
  return password.length >= 8 && password.length <= 72
    ? ''
    : `${label} must be between 8 and 72 characters.`
}

export const validateLogin = (form) => ({
  email: validateEmail(form.email),
  password: form.password ? '' : 'Password is required.',
})

export const validateRegistration = (form) => ({
  firstName: isBlank(form.firstName) ? 'First name is required.' : '',
  lastName: isBlank(form.lastName) ? 'Last name is required.' : '',
  email: validateEmail(form.email),
  phoneNumber: isBlank(form.phoneNumber)
    ? 'Phone number is required.'
    : PHONE_PATTERN.test(form.phoneNumber.trim()) ? '' : 'Please enter a valid phone number.',
  password: validatePassword(form.password),
  role: ['STUDENT', 'DRIVER'].includes(form.role) ? '' : 'Please select a valid account type.',
})

export const validateOtp = (otp) => {
  if (!otp) return 'OTP is required.'
  return /^\d{6}$/.test(otp) ? '' : 'OTP must be a 6-digit number.'
}

export const validateResetPassword = (newPassword, confirmPassword) => ({
  newPassword: validatePassword(newPassword, 'New password'),
  confirmPassword: !confirmPassword
    ? 'Confirm password is required.'
    : newPassword === confirmPassword ? '' : 'New password and confirm password must match.',
})

export const validateRide = (form, now = new Date()) => {
  const departure = new Date(form.departureTime)
  const earliestDeparture = new Date(now.getTime() + 10 * 60 * 1000)
  const seats = Number(form.availableSeats)
  const price = Number(form.pricePerSeat)

  return {
    source: isBlank(form.source) ? 'Pickup location is required.' : '',
    destination: isBlank(form.destination) ? 'Drop location is required.' : '',
    departureTime: !form.departureTime
      ? 'Departure date and time is required.'
      : Number.isNaN(departure.getTime()) || departure < earliestDeparture
        ? 'Departure time must be at least 10 minutes in the future.'
        : '',
    availableSeats: !form.availableSeats
      ? 'Available seats is required.'
      : Number.isInteger(seats) && seats >= 1 && seats <= 10
        ? '' : 'Available seats must be a whole number between 1 and 10.',
    pricePerSeat: !form.pricePerSeat
      ? 'Price per seat is required.'
      : Number.isFinite(price) && price > 0 ? '' : 'Price per seat must be greater than 0.',
  }
}

export const hasValidationErrors = (errors) => Object.values(errors).some(Boolean)
