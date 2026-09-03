import { Link, useNavigate } from 'react-router-dom'

import { Container } from '@/components/layout/Container'
import { Button } from '@/components/ui'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { useAuth } from '@/features/auth/hooks/useAuth'

import './admin-unauthorized.css'

/**
 * Shown to somebody who is signed in but is not on the admin team.
 *
 * ## Why a screen and not a redirect
 *
 * Bouncing them to the homepage would be indistinguishable from a broken link,
 * and the person most likely to hit this page is a genuine staff member whose
 * invitation has not been accepted yet. They need to be told what happened and
 * what to do, not silently moved somewhere else.
 *
 * ## Why it names the account
 *
 * The commonest cause is being signed in as the wrong person — a personal
 * account in one tab, the bakehouse account in another. Showing which account
 * is in use turns a mystery into an obvious fix. Nothing secret is revealed:
 * it is the address of whoever is already signed in on this device.
 *
 * The copy avoids implying that access can be arranged from here. It cannot:
 * membership is granted in the Appwrite console, and this screen has no way to
 * request, escalate or bypass it.
 */
export function AdminUnauthorized() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleSwitchAccount() {
    await logout()
    void navigate('/login', { replace: true })
  }

  return (
    <Container width="narrow">
      <div className="state state--lg admin-denied">
        <div className="state__icon" aria-hidden="true">
          ✻
        </div>

        <h1 className="state__title">Admin access required</h1>

        <p className="state__description">
          This part of the site is for the Urja&rsquo;s Bakehouse team. The account you are
          signed in with is not on the admin team, so there is nothing to show you here.
        </p>

        {user ? (
          <p className="admin-denied__account">
            Signed in as <strong>{user.email}</strong>
          </p>
        ) : null}

        <p className="state__description admin-denied__note">
          If you should have access, ask whoever manages the bakehouse account to add you to
          the admin team in Appwrite &mdash; and check your email for an invitation you may
          not have accepted yet.
        </p>

        <div className="state__actions">
          <Link to="/" className={buttonClassName({ variant: 'primary' })}>
            Back to home
          </Link>
          <Link to="/account" className={buttonClassName({ variant: 'ghost' })}>
            My account
          </Link>
          <Button
            variant="ghost"
            onClick={() => {
              void handleSwitchAccount()
            }}
          >
            Sign in as someone else
          </Button>
        </div>
      </div>
    </Container>
  )
}
