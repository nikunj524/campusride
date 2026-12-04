import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../api/client'
import useAuth from '../hooks/useAuth'
import { hasValidationErrors, validateLogin } from '../utils/formValidation'

function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const { saveSession } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const submit = async (event) => {
    event.preventDefault()
    const validationErrors = validateLogin(form)
    setFieldErrors(validationErrors)
    if (hasValidationErrors(validationErrors)) {
      document.getElementById(Object.keys(validationErrors).find((field) => validationErrors[field]))?.focus()
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const { data } = await api.post('/auth/login', form)
      saveSession(data)
      
      // Redirect based on user role
      if (data.user.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true })
      } else if (data.user.role === 'DRIVER') {
        navigate('/driver/dashboard', { replace: true })
      } else {
        navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const updateField = (field, value) => {
    const nextForm = { ...form, [field]: value }
    setForm(nextForm)
    setFieldErrors((current) => current[field] ? { ...current, [field]: validateLogin(nextForm)[field] } : current)
  }

  const validateField = (field) => setFieldErrors((current) => ({ ...current, [field]: validateLogin(form)[field] }))

  return (
    <section className="auth-page"><div className="auth-card">
      <h1>Welcome back</h1><p className="muted">Sign in to access your CampusRide account.</p>
      <form className="form" noValidate onSubmit={submit}>
        {error && <p className="form-error">{error}</p>}
        <label className="field">Email<input aria-describedby={fieldErrors.email ? 'login-email-error' : undefined} aria-invalid={Boolean(fieldErrors.email)} className={fieldErrors.email ? 'input-invalid' : undefined} id="email" type="email" value={form.email} onBlur={() => validateField('email')} onChange={(event) => updateField('email', event.target.value)} />{fieldErrors.email && <span className="field-error" id="login-email-error">{fieldErrors.email}</span>}</label>
        <label className="field">Password<input aria-describedby={fieldErrors.password ? 'login-password-error' : undefined} aria-invalid={Boolean(fieldErrors.password)} className={fieldErrors.password ? 'input-invalid' : undefined} id="password" type="password" value={form.password} onBlur={() => validateField('password')} onChange={(event) => updateField('password', event.target.value)} />{fieldErrors.password && <span className="field-error" id="login-password-error">{fieldErrors.password}</span>}</label>
        <Link className="form-link" to="/forgot-password">Forgot Password?</Link>
        <button className="button button-primary" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="muted">New to CampusRide? <Link className="nav-link" to="/register">Create an account</Link></p>
    </div></section>
  )
}

export default LoginPage
