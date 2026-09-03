import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'

import { Button, Input } from '@/components/ui'
import { toFriendlyMessage } from '@/lib/appwrite/errors'
import { AuthCard } from '../components/AuthCard'
import { useAuth } from '../hooks/useAuth'
import { errorProp, fieldErrors } from '@/lib/forms/fieldErrors'
import { loginSchema } from '../schemas'

/** Where RequireAuth stashes the page the customer was trying to reach. */
interface LocationState {
  from?: { pathname: string; search?: string }
}

/**
 * `/login`.
 *
 * On success the customer goes back to whatever `RequireAuth` interrupted, or
 * to their account if they came here directly. `replace` keeps the login page
 * out of history, so "back" from the destination does not return to a form that
 * is no longer relevant.
 *
 * Someone already signed in is redirected away rather than shown the form —
 * a sign-in page for a signed-in person is a dead end.
 */
export function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const state = location.state as LocationState | null
  const destination = state?.from
    ? `${state.from.pathname}${state.from.search ?? ''}`
    : '/account'

  if (!isLoading && isAuthenticated) return <Navigate to={destination} replace />

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const parsed = loginSchema.safeParse({ email, password })
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }

    setErrors({})
    setSubmitting(true)

    try {
      await login(parsed.data.email, parsed.data.password)
      void navigate(destination, { replace: true })
    } catch (error) {
      setFormError(toFriendlyMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to see your orders and check out faster."
      error={formError}
      onSubmit={(event) => {
        void handleSubmit(event)
      }}
      footer={
        <>
          New here? <Link to="/signup">Create an account</Link>
        </>
      }
    >
      <Input
        label="Email"
        type="email"
        name="email"
        autoComplete="email"
        required
        value={email}
        {...errorProp(errors, 'email')}
        onChange={(event) => {
          setEmail(event.target.value)
        }}
      />

      <Input
        label="Password"
        type="password"
        name="password"
        autoComplete="current-password"
        required
        value={password}
        {...errorProp(errors, 'password')}
        onChange={(event) => {
          setPassword(event.target.value)
        }}
      />

      <p className="auth-card__aside">
        <Link to="/forgot-password">Forgotten your password?</Link>
      </p>

      <Button type="submit" size="lg" fullWidth disabled={submitting}>
        {submitting ? 'Signing in…' : 'Sign in'}
      </Button>
    </AuthCard>
  )
}
