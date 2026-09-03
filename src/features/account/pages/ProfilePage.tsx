import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { ErrorState } from '@/components/feedback/ErrorState'
import { Button, Checkbox, Input, Skeleton, SkeletonGroup } from '@/components/ui'
import { authKeys } from '@/features/auth/authContext'
import { getProfile, updateProfile } from '@/features/auth/api/authRepository'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { nameSchema } from '@/features/auth/schemas'
import { errorProp } from '@/lib/forms/fieldErrors'
import { toFriendlyMessage } from '@/lib/appwrite/errors'
import { AccountPageHeader } from '../components/AccountPageHeader'

import '../components/account.css'

interface Draft {
  name: string
  phone: string
  marketingOptIn: boolean
}

/**
 * `/account/profile` — view and edit.
 *
 * ## One form, two modes
 *
 * Rather than a separate edit route. The saved values are the form's initial
 * state, and Edit simply enables the fields. A separate page would mean two
 * layouts to keep in step and a navigation for what is, in the end, three
 * inputs.
 *
 * ## Email is shown but not editable
 *
 * Changing an email in Appwrite requires the current password and resets
 * verification. That is its own flow with its own consequences, and burying it
 * inside a form that also saves a phone number would let someone change their
 * sign-in address while they thought they were updating a contact number.
 *
 * ## The name is the account's, not just the profile's
 *
 * `updateProfile` writes it to both the Appwrite account and the profile row —
 * see the note there. This page reads the name from the **account**, which is
 * the source of truth for identity, and the phone and consent from the profile.
 */
export function ProfilePage() {
  const { user, refresh } = useAuth()
  const queryClient = useQueryClient()

  const profile = useQuery({
    queryKey: authKeys.profile(user?.id ?? ''),
    queryFn: () => getProfile(user?.id ?? ''),
    enabled: user !== null,
  })

  /**
   * The values as saved. Derived, never copied into state.
   */
  const saved: Draft = {
    name: user?.name ?? '',
    phone: profile.data?.phone ?? '',
    marketingOptIn: profile.data?.marketingOptIn ?? false,
  }

  /*
   * `null` means "not editing". Pressing Edit snapshots the saved values into a
   * draft, so there is nothing to keep in sync: the displayed values are the
   * draft when there is one and the saved values otherwise.
   *
   * This is why there is no effect copying loaded data into form state — and
   * why a refetch landing mid-edit cannot overwrite what somebody is typing,
   * which is the usual way a form throws away someone's work.
   */
  const [draft, setDraft] = useState<Draft | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState(false)

  const editing = draft !== null
  const values = draft ?? saved

  function patch(change: Partial<Draft>) {
    setDraft((current) => ({ ...(current ?? saved), ...change }))
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!user || draft === null) throw new Error('Not signed in.')
      return updateProfile(user, draft)
    },
    onSuccess: async () => {
      setDraft(null)
      setSavedNotice(true)
      await queryClient.invalidateQueries({ queryKey: authKeys.profile(user?.id ?? '') })
      // The name lives on the account too, so the header and greeting update.
      await refresh()
    },
    onError: (error) => {
      setFormError(toFriendlyMessage(error))
    },
  })

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setSavedNotice(false)

    /*
     * `nameSchema` validates a bare string, so its issues carry an empty path
     * and `fieldErrors` — which keys off `path[0]` — has nothing to key on. The
     * message is attached to the one field this form validates.
     */
    const parsed = nameSchema.safeParse(values.name)
    if (!parsed.success) {
      setErrors({ name: parsed.error.issues[0]?.message ?? 'Please enter your name.' })
      return
    }

    setErrors({})
    save.mutate()
  }

  if (profile.isError) {
    return (
      <>
        <AccountPageHeader title="Profile" />
        <ErrorState
          bare
          size="sm"
          error={profile.error}
          title="We couldn't load your profile"
          description="Please try again."
          onRetry={() => void profile.refetch()}
          showHomeLink={false}
        />
      </>
    )
  }

  return (
    <>
      <AccountPageHeader
        title="Profile"
        description="How we reach you when an order is ready."
        action={
          editing ? null : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSavedNotice(false)
                setDraft(saved)
              }}
            >
              Edit
            </Button>
          )
        }
      />

      <section className="account-panel">
        {profile.isPending ? (
          <SkeletonGroup label="Loading your profile">
            <Skeleton shape="text" width="40%" />
            <Skeleton shape="text" lines={3} />
          </SkeletonGroup>
        ) : (
          <form className="account-form" onSubmit={handleSubmit} noValidate>
            <Input
              label="Name"
              name="name"
              autoComplete="name"
              required
              disabled={!editing}
              value={values.name}
              {...errorProp(errors, 'name')}
              onChange={(event) => {
                patch({ name: event.target.value })
              }}
            />

            <div>
              <Input
                label="Email"
                name="email"
                type="email"
                readOnly
                disabled
                value={user?.email ?? ''}
                onChange={() => undefined}
              />
              <p className="account-readonly">
                Your email is also your sign-in. Get in touch if you need it changed.
              </p>
            </div>

            <Input
              label="Phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              optional
              disabled={!editing}
              hint="So we can call you if there's a question about your order."
              value={values.phone}
              onChange={(event) => {
                patch({ phone: event.target.value })
              }}
            />

            <Checkbox
              label="Email me occasionally about new bakes"
              checked={values.marketingOptIn}
              disabled={!editing}
              onChange={(event) => {
                patch({ marketingOptIn: event.target.checked })
              }}
            />

            {editing ? (
              <div className="account-actions">
                <Button type="submit" disabled={save.isPending}>
                  {save.isPending ? 'Saving…' : 'Save changes'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={save.isPending}
                  onClick={() => {
                    setDraft(null)
                    setErrors({})
                    setFormError(null)
                  }}
                >
                  Cancel
                </Button>
              </div>
            ) : null}

            {/* Always mounted so the message is announced when it appears. */}
            <p className="account-status account-status--error" role="alert">
              {formError ?? ''}
            </p>
            <p className="account-status account-status--success" role="status">
              {savedNotice ? 'Saved.' : ''}
            </p>
          </form>
        )}
      </section>
    </>
  )
}
