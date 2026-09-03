import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { Button, Input } from '@/components/ui'
import { toFriendlyMessage } from '@/lib/appwrite/errors'
import { AuthCard } from '../components/AuthCard'
import { useAuth } from '../hooks/useAuth'
import { errorProp, fieldErrors } from '@/lib/forms/fieldErrors'
import { signupSchema } from '../schemas'

/**
 * `/signup` — name, email, password.
 *
 * Three fields, because three is what is needed to place a pickup order. A
 * phone number is asked for at checkout, where the reason for it is obvious
 * ("we'll call when it's ready"), rather than here where it reads as data
 * collection.
 *
 * Signing up signs you in: `authRepository.signup` creates the account, opens
 * a session and writes the profile row, so nobody finishes this form and then
 * has to fill in a login form with the details they just typed.
 */
export function SignupPage() {
  const { signup, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!isLoading && isAuthenticated) return <Navigate to="/account" replace />

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const parsed = signupSchema.safeParse({ name, email, password })
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }

    setErrors({})
    setSubmitting(true)

    try {
      await signup(parsed.data)
      void navigate('/account', { replace: true })
    } catch (error) {
      setFormError(toFriendlyMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Create your account"
      description="So you can track your orders and check out without retyping everything."
      error={formError}
      onSubmit={(event) => {
        void handleSubmit(event)
      }}
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      <Input
        label="Name"
        name="name"
        autoComplete="name"
        required
        value={name}
        {...errorProp(errors, 'name')}
        onChange={(event) => {
          setName(event.target.value)
        }}
      />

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
        autoComplete="new-password"
        required
        hint="At least 8 characters."
        value={password}
        {...errorProp(errors, 'password')}
        onChange={(event) => {
          setPassword(event.target.value)
        }}
      />

      <Button type="submit" size="lg" fullWidth disabled={submitting}>
        {submitting ? 'Creating your account…' : 'Create account'}
      </Button>
    </AuthCard>
  )
}
