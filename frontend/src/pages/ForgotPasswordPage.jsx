import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { hasValidationErrors, validateEmail, validateOtp, validateResetPassword } from '../utils/formValidation'

const getApiError = (requestError, fallbackMessage) => {
  const fieldErrors = requestError.response?.data?.fieldErrors
  const firstFieldError = Object.values(fieldErrors || {})[0]
  return firstFieldError || requestError.response?.data?.message || fallbackMessage
}

function ForgotPasswordPage() {
  const [step, setStep] = useState('request')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const requestOtp = async (event) => {
    event.preventDefault()
    const emailError = validateEmail(email)
    setFieldErrors({ email: emailError })
    if (emailError) {
      document.getElementById('email')?.focus()
      return
    }
    setError('')
    setMessage('')
    setSubmitting(true)

    try {
      const { data } = await api.post('/auth/forgot-password', { email })
      setMessage(data.message || 'If an account exists for this email, an OTP has been sent.')
      setStep('verify')
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to request a password reset. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const verifyOtp = async (event) => {
    event.preventDefault()
    const otpError = validateOtp(otp)
    setFieldErrors({ otp: otpError })
    if (otpError) {
      document.getElementById('otp')?.focus()
      return
    }
    setError('')
    setMessage('')
    setSubmitting(true)

    try {
      const { data } = await api.post('/auth/verify-reset-otp', { email, otp })
      setMessage(data.message || 'OTP verified successfully.')
      setStep('reset')
    } catch (requestError) {
      setError(getApiError(requestError, 'The OTP is invalid or has expired.'))
    } finally {
      setSubmitting(false)
    }
  }

  const resetPassword = async (event) => {
    event.preventDefault()
    const validationErrors = validateResetPassword(newPassword, confirmPassword)
    setFieldErrors(validationErrors)
    if (hasValidationErrors(validationErrors)) {
      document.getElementById(validationErrors.newPassword ? 'newPassword' : 'confirmPassword')?.focus()
      return
    }
    setError('')
    setMessage('')

    setSubmitting(true)
    try {
      const { data } = await api.post('/auth/reset-password', { email, newPassword })
      setMessage(data.message || 'Password reset successfully. You can now sign in.')
      setOtp('')
      setNewPassword('')
      setConfirmPassword('')
      setStep('complete')
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to reset your password. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const useDifferentEmail = () => {
    setStep('request')
    setOtp('')
    setNewPassword('')
    setConfirmPassword('')
    setMessage('')
    setError('')
    setFieldErrors({})
  }

  const updateEmail = (value) => {
    setEmail(value)
    setFieldErrors((current) => current.email ? { ...current, email: validateEmail(value) } : current)
  }

  const updateOtp = (value) => {
    const nextOtp = value.replace(/\D/g, '')
    setOtp(nextOtp)
    setFieldErrors((current) => current.otp ? { ...current, otp: validateOtp(nextOtp) } : current)
  }

  const updatePassword = (field, value) => {
    const nextPassword = field === 'newPassword' ? value : newPassword
    const nextConfirmPassword = field === 'confirmPassword' ? value : confirmPassword
    if (field === 'newPassword') setNewPassword(value)
    else setConfirmPassword(value)
    const validationErrors = validateResetPassword(nextPassword, nextConfirmPassword)
    setFieldErrors((current) => ({
      ...current,
      [field]: current[field] ? validationErrors[field] : current[field],
      ...(field === 'newPassword' && current.confirmPassword ? { confirmPassword: validationErrors.confirmPassword } : {}),
    }))
  }

  return (
    <section className="auth-page"><div className="auth-card">
      {step === 'request' && <>
        <p className="step-label">Step 1 of 3</p>
        <h1>Forgot your password?</h1>
        <p className="muted">Enter your email and we&apos;ll send a password reset OTP.</p>
        <form className="form" noValidate onSubmit={requestOtp}>
          {error && <p className="form-error">{error}</p>}
          <label className="field">Email<input aria-describedby={fieldErrors.email ? 'email-error' : undefined} aria-invalid={Boolean(fieldErrors.email)} className={fieldErrors.email ? 'input-invalid' : undefined} id="email" type="email" maxLength="120" value={email} onBlur={() => setFieldErrors((current) => ({ ...current, email: validateEmail(email) }))} onChange={(event) => updateEmail(event.target.value)} />{fieldErrors.email && <span className="field-error" id="email-error">{fieldErrors.email}</span>}</label>
          <button className="button button-primary" disabled={submitting}>{submitting ? 'Sending OTP...' : 'Send OTP'}</button>
        </form>
        <p className="muted">Remembered your password? <Link className="nav-link" to="/login">Sign in</Link></p>
      </>}

      {step === 'verify' && <>
        <p className="step-label">Step 2 of 3</p>
        <h1>Verify your OTP</h1>
        <p className="muted">Enter the six-digit OTP sent to {email}.</p>
        <form className="form" noValidate onSubmit={verifyOtp}>
          {message && <p className="form-success">{message}</p>}
          {error && <p className="form-error">{error}</p>}
          <label className="field">OTP<input aria-describedby={fieldErrors.otp ? 'otp-error' : undefined} aria-invalid={Boolean(fieldErrors.otp)} className={fieldErrors.otp ? 'input-invalid' : undefined} id="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6" value={otp} onBlur={() => setFieldErrors((current) => ({ ...current, otp: validateOtp(otp) }))} onChange={(event) => updateOtp(event.target.value)} />{fieldErrors.otp && <span className="field-error" id="otp-error">{fieldErrors.otp}</span>}</label>
          <button className="button button-primary" disabled={submitting}>{submitting ? 'Verifying...' : 'Verify OTP'}</button>
        </form>
        <button className="form-link" type="button" onClick={useDifferentEmail}>Use a different email</button>
      </>}

      {step === 'reset' && <>
        <p className="step-label">Step 3 of 3</p>
        <h1>Set a new password</h1>
        <p className="muted">Choose a new password for {email}.</p>
        <form className="form" noValidate onSubmit={resetPassword}>
          {message && <p className="form-success">{message}</p>}
          {error && <p className="form-error">{error}</p>}
          <label className="field">New password<input aria-describedby={fieldErrors.newPassword ? 'newPassword-error' : undefined} aria-invalid={Boolean(fieldErrors.newPassword)} className={fieldErrors.newPassword ? 'input-invalid' : undefined} id="newPassword" type="password" minLength="8" maxLength="72" value={newPassword} onBlur={() => setFieldErrors((current) => ({ ...current, newPassword: validateResetPassword(newPassword, confirmPassword).newPassword }))} onChange={(event) => updatePassword('newPassword', event.target.value)} />{fieldErrors.newPassword && <span className="field-error" id="newPassword-error">{fieldErrors.newPassword}</span>}</label>
          <label className="field">Confirm password<input aria-describedby={fieldErrors.confirmPassword ? 'confirmPassword-error' : undefined} aria-invalid={Boolean(fieldErrors.confirmPassword)} className={fieldErrors.confirmPassword ? 'input-invalid' : undefined} id="confirmPassword" type="password" minLength="8" maxLength="72" value={confirmPassword} onBlur={() => setFieldErrors((current) => ({ ...current, confirmPassword: validateResetPassword(newPassword, confirmPassword).confirmPassword }))} onChange={(event) => updatePassword('confirmPassword', event.target.value)} />{fieldErrors.confirmPassword && <span className="field-error" id="confirmPassword-error">{fieldErrors.confirmPassword}</span>}</label>
          <button className="button button-primary" disabled={submitting}>{submitting ? 'Resetting password...' : 'Reset password'}</button>
        </form>
      </>}

      {step === 'complete' && <>
        <p className="step-label">Complete</p>
        <h1>Password reset complete</h1>
        <p className="form-success">{message}</p>
        <div className="form-actions"><Link className="button button-primary" to="/login">Return to Login</Link></div>
      </>}
    </div></section>
  )
}

export default ForgotPasswordPage
