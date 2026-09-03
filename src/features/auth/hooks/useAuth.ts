import { useContext } from 'react'

import { AuthContext } from '../authContext'
import type { AuthContextValue } from '../authContext'

/**
 * The current session and the operations on it.
 *
 * Throws outside an `AuthProvider` rather than returning a signed-out default.
 * A missing provider is a wiring mistake, and a default would hide it as
 * "nobody is ever signed in" — which is exactly the bug that is hardest to
 * spot, because the site keeps working.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (context === null) {
    throw new Error('useAuth must be used inside an <AuthProvider>.')
  }

  return context
}
