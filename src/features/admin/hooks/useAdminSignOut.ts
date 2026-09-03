import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { useAuth } from '@/features/auth/hooks/useAuth'

/**
 * Ends the session and leaves the admin panel.
 *
 * Shared by the sidebar and the mobile drawer so the two cannot end up doing
 * different things — one navigating and one not, say, which would leave
 * somebody signed out but still looking at the panel until it bounced them.
 *
 * The destination is the storefront homepage rather than the login form.
 * Signing out of an admin session is usually the end of a shift, not a step
 * towards signing in again, and dropping somebody on a login form reads as
 * "that failed, try again".
 */
export function useAdminSignOut(): () => void {
  const { logout } = useAuth()
  const navigate = useNavigate()

  return useCallback(() => {
    void (async () => {
      await logout()
      void navigate('/', { replace: true })
    })()
  }, [logout, navigate])
}
