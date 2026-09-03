import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button, Input } from '@/components/ui'
import { requestPasswordReset } from '../api/authRepository'
import { toFriendlyMessage } from '@/lib/appwrite/errors'
import { AuthCard } from '../components/AuthCard'
import { errorProp, fieldErrors } from '@/lib/forms/fieldErrors'
import { forgotPasswordSchema } from '../schemas'

/**
 * `/forgot-password` — asks Appwrite to email a reset link.
 *
 * ## The same answer either way
 *
 * Success is reported whether or not an account exists for that address. The
 * form would otherwise be a way to test which email addresses have accounts
 * here, which is worth more to someone probing the site than the small
 * convenience of "no account with that email" is to a customer.
 *
 * Rate limiting is the one exception. That failure is about *this browser*
 * making too many requests, not about whether the address exists, so reporting
 * it tells the customer something true and useful — the alternative is a
 * success message followed by an email that never comes.
 */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const parsed = forgotPasswordSchema.safeParse({ email })
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }

    setErrors({})
    setSubmitting(true)

    try {
      await requestPasswordReset(parsed.data.email)
      setSent(true)
    } catch (error) {
      const message = toFriendlyMessage(error)
      if (message.startsWith('Too many')) {
        setFormError(message)
      } else {
        // Deliberately indistinguishable from success. See the note above.
        setSent(true)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Reset your password"
      description="Enter your email and we'll send you a link to set a new password."
      error={formError}
      success={
        sent
          ? "If there's an account for that email, a reset link is on its way. The link is valid for one hour."
          : null
      }
      onSubmit={(event) => {
        void handleSubmit(event)
      }}
      footer={
        <>
          Remembered it? <Link to="/login">Back to sign in</Link>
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

      <Button type="submit" size="lg" fullWidth disabled={submitting}>
        {submitting ? 'Sending…' : 'Send reset link'}
      </Button>
    </AuthCard>
  )
}
