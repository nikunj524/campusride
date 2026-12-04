import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/client'
import useAuth from '../hooks/useAuth'
import { hasValidationErrors, validateRegistration } from '../utils/formValidation'

function RegisterPage() {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', phoneNumber: '', role: 'STUDENT' })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const { saveSession } = useAuth()
  const navigate = useNavigate()

  const submit = async (event) => {
    event.preventDefault()
    const validationErrors = validateRegistration(form)
    setFieldErrors(validationErrors)
    if (hasValidationErrors(validationErrors)) {
      document.getElementById(Object.keys(validationErrors).find((field) => validationErrors[field]))?.focus()
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const { data } = await api.post('/auth/register', form)
      saveSession(data)
      
      // Redirect based on registered role
      if (data.user.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true })
      } else if (data.user.role === 'DRIVER') {
        navigate('/driver/dashboard', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (requestError) {
      const fieldErrors = requestError.response?.data?.fieldErrors
      setError(fieldErrors ? Object.values(fieldErrors)[0] : requestError.response?.data?.message || 'Unable to create the account.')
    } finally {
      setSubmitting(false)
    }
  }

  const updateField = (field, value) => {
    const nextForm = { ...form, [field]: value }
    setForm(nextForm)
    setFieldErrors((current) => current[field] ? { ...current, [field]: validateRegistration(nextForm)[field] } : current)
  }

  const validateField = (field) => setFieldErrors((current) => ({ ...current, [field]: validateRegistration(form)[field] }))

  return (
    <section className="auth-page"><div className="auth-card">
      <h1>Create your account</h1><p className="muted">Join CampusRide with your campus details.</p>
      <form className="form" noValidate onSubmit={submit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-row">
          <label className="field">First name<input aria-describedby={fieldErrors.firstName ? 'firstName-error' : undefined} aria-invalid={Boolean(fieldErrors.firstName)} className={fieldErrors.firstName ? 'input-invalid' : undefined} id="firstName" maxLength="50" value={form.firstName} onBlur={() => validateField('firstName')} onChange={(event) => updateField('firstName', event.target.value)} />{fieldErrors.firstName && <span className="field-error" id="firstName-error">{fieldErrors.firstName}</span>}</label>
          <label className="field">Last name<input aria-describedby={fieldErrors.lastName ? 'lastName-error' : undefined} aria-invalid={Boolean(fieldErrors.lastName)} className={fieldErrors.lastName ? 'input-invalid' : undefined} id="lastName" maxLength="50" value={form.lastName} onBlur={() => validateField('lastName')} onChange={(event) => updateField('lastName', event.target.value)} />{fieldErrors.lastName && <span className="field-error" id="lastName-error">{fieldErrors.lastName}</span>}</label>
        </div>
        <label className="field">Email<input aria-describedby={fieldErrors.email ? 'email-error' : undefined} aria-invalid={Boolean(fieldErrors.email)} className={fieldErrors.email ? 'input-invalid' : undefined} id="email" type="email" value={form.email} onBlur={() => validateField('email')} onChange={(event) => updateField('email', event.target.value)} />{fieldErrors.email && <span className="field-error" id="email-error">{fieldErrors.email}</span>}</label>
        <label className="field">Phone number<input aria-describedby={fieldErrors.phoneNumber ? 'phoneNumber-error' : undefined} aria-invalid={Boolean(fieldErrors.phoneNumber)} className={fieldErrors.phoneNumber ? 'input-invalid' : undefined} id="phoneNumber" type="tel" value={form.phoneNumber} onBlur={() => validateField('phoneNumber')} onChange={(event) => updateField('phoneNumber', event.target.value)} />{fieldErrors.phoneNumber && <span className="field-error" id="phoneNumber-error">{fieldErrors.phoneNumber}</span>}</label>
        <label className="field">Password<input aria-describedby={fieldErrors.password ? 'password-error' : undefined} aria-invalid={Boolean(fieldErrors.password)} className={fieldErrors.password ? 'input-invalid' : undefined} id="password" type="password" minLength="8" value={form.password} onBlur={() => validateField('password')} onChange={(event) => updateField('password', event.target.value)} />{fieldErrors.password && <span className="field-error" id="password-error">{fieldErrors.password}</span>}</label>
        <label className="field">Account type<select aria-describedby={fieldErrors.role ? 'role-error' : undefined} aria-invalid={Boolean(fieldErrors.role)} className={fieldErrors.role ? 'input-invalid' : undefined} id="role" value={form.role} onBlur={() => validateField('role')} onChange={(event) => updateField('role', event.target.value)}><option value="STUDENT">Student</option><option value="DRIVER">Driver</option></select>{fieldErrors.role && <span className="field-error" id="role-error">{fieldErrors.role}</span>}</label>
        <button className="button button-primary" disabled={submitting}>{submitting ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="muted">Already have an account? <Link className="nav-link" to="/login">Sign in</Link></p>
    </div></section>
  )
}

export default RegisterPage
