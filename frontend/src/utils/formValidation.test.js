import assert from 'node:assert/strict'
import test from 'node:test'
import {
  hasValidationErrors,
  validateEmail,
  validateLogin,
  validateOtp,
  validateRegistration,
  validateResetPassword,
  validateRide,
} from './formValidation.js'

test('login validation rejects blank and malformed values, then accepts valid values', () => {
  assert.equal(validateLogin({ email: ' ', password: '' }).email, 'Email is required.')
  assert.equal(validateLogin({ email: 'not-an-email', password: 'secret123' }).email, 'Please enter a valid email address.')
  assert.equal(validateLogin({ email: 'user@example.com', password: '' }).password, 'Password is required.')
  assert.equal(hasValidationErrors(validateLogin({ email: 'user@example.com', password: 'secret123' })), false)
})

test('registration validation follows supported phone, password, and role rules', () => {
  const invalid = validateRegistration({ firstName: ' ', lastName: '', email: 'bad', phoneNumber: 'abc', password: '', role: 'ADMIN' })
  assert.equal(invalid.firstName, 'First name is required.')
  assert.equal(invalid.lastName, 'Last name is required.')
  assert.equal(invalid.email, 'Please enter a valid email address.')
  assert.equal(invalid.phoneNumber, 'Please enter a valid phone number.')
  assert.equal(invalid.password, 'Password is required.')
  assert.equal(invalid.role, 'Please select a valid account type.')
  assert.equal(hasValidationErrors(validateRegistration({ firstName: 'A', lastName: 'B', email: 'a@b.com', phoneNumber: '+91 9876543210', password: 'password1', role: 'STUDENT' })), false)
})

test('forgot-password validation enforces email, six-digit OTP, password, and confirmation', () => {
  assert.equal(validateEmail('bad'), 'Please enter a valid email address.')
  assert.equal(validateOtp(''), 'OTP is required.')
  assert.equal(validateOtp('123'), 'OTP must be a 6-digit number.')
  assert.equal(validateResetPassword('short', 'other').newPassword, 'New password must be between 8 and 72 characters.')
  assert.equal(validateResetPassword('password1', 'password2').confirmPassword, 'New password and confirm password must match.')
  assert.equal(hasValidationErrors(validateResetPassword('password1', 'password1')), false)
})

test('create-ride validation allows optional empty notes and rejects invalid required fields', () => {
  const now = new Date('2026-01-01T10:00:00')
  const invalid = validateRide({ source: ' ', destination: '', departureTime: '2026-01-01T10:05', availableSeats: '1.5', pricePerSeat: '0', notes: '' }, now)
  assert.equal(invalid.source, 'Pickup location is required.')
  assert.equal(invalid.destination, 'Drop location is required.')
  assert.equal(invalid.departureTime, 'Departure time must be at least 10 minutes in the future.')
  assert.ok(invalid.availableSeats)
  assert.ok(invalid.pricePerSeat)
  assert.equal(validateRide({ source: 'Campus', destination: 'Library', departureTime: '', availableSeats: '1', pricePerSeat: '50' }, now).departureTime, 'Departure date and time is required.')
  assert.equal(hasValidationErrors(validateRide({ source: 'Campus', destination: 'Library', departureTime: '2026-01-01T10:11', availableSeats: '2', pricePerSeat: '50', notes: '' }, now)), false)
})
