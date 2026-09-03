import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { Button, Input } from '@/components/ui'
import { toFriendlyMessage } from '@/lib/appwrite/errors'
import { completePasswordReset } from '../api/authRepository'
import { AuthCard } from '../components/AuthCard'
import { errorProp, fieldErrors } from '@/lib/forms/fieldErrors'
import { resetPasswordSchema } from '../schemas'

/**
 * `/reset-password?userId=…&secret=…` — the destination of the reset email.
 *
 * Appwrite appends `userId` and `secret` to the URL given to `createRecovery`.
 * Both are required; arriving without them means the link was truncated, or
 * someone typed the address by hand, and the page says so instead of showing a
 * form that cannot succeed.
 *
 * The secret is single-use and expires in an hour, so a stale link fails at
 * submit — reported as "that link has expired", which is actionable, rather
 * than as a raw token error.
 *
 * On success the customer is sent to sign in rather than being signed in
 * automatically: completing a recovery does not create a session, and quietly
 * logging someone in from an emailed link is a habit worth not building.
 */
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const userId = searchParams.get('userId')
  const secret = searchParams.get('secret')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const linkIsUsable = userId !== null && secret !== null

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    if (!linkIsUsable) return

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword })
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }

    setErrors({})
    setSubmitting(true)

    try {
      await completePasswordReset(userId, secret, parsed.data.password)
      void navigate('/login', {
        replace: true,
        state: { from: undefined },
      })
    } catch (error) {
      setFormError(toFriendlyMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  if (!linkIsUsable) {
    return (
      <AuthCard
        title="That link isn't complete"
        description="Password reset links expire after an hour and can only be used once. Please request a new one."
        error="This page needs the link from your reset email, including everything after the question mark."
        footer={<Link to="/forgot-password">Request a new reset link</Link>}
      >
        <Link to="/forgot-password" className="auth-card__aside">
          Send me another link
        </Link>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Choose a new password"
      description="Almost there. Pick something you don't use anywhere else."
      error={formError}
      onSubmit={(event) => {
        void handleSubmit(event)
      }}
      footer={
        <>
          Changed your mind? <Link to="/login">Back to sign in</Link>
        </>
      }
    >
      <Input
        label="New password"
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

      <Input
        label="Confirm new password"
        type="password"
        name="confirmPassword"
        autoComplete="new-password"
        required
        value={confirmPassword}
        {...errorProp(errors, 'confirmPassword')}
        onChange={(event) => {
          setConfirmPassword(event.target.value)
        }}
      />

      <Button type="submit" size="lg" fullWidth disabled={submitting}>
        {submitting ? 'Saving…' : 'Save new password'}
      </Button>
    </AuthCard>
  )
}
