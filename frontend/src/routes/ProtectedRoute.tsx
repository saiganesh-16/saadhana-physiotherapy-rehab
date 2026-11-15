import {
  Navigate,
  useLocation,
} from "react-router-dom"

import {
  useEffect,
  useState,
} from "react"

import type {
  ReactNode,
} from "react"

type ProtectedRouteProps = {
  children: ReactNode
  allowedRoles?: string[]
}

function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const location = useLocation()

  const [checking, setChecking] =
    useState(true)

  const [authenticated, setAuthenticated] =
    useState(false)

  const [authorized, setAuthorized] =
    useState(false)

  useEffect(() => {
    try {
      const token =
        localStorage.getItem(
          "saadhana_token",
        )

      const storedUser =
        localStorage.getItem(
          "saadhana_user",
        )

      /*
       * User is not logged in.
       */
      if (!token || !storedUser) {
        setAuthenticated(false)
        setAuthorized(false)
        setChecking(false)

        return
      }

      /*
       * Read the logged-in user.
       */
      const user =
        JSON.parse(storedUser)

      setAuthenticated(true)

      /*
       * If no role restriction was supplied,
       * allow any authenticated clinic user.
       */
      if (
        !allowedRoles ||
        allowedRoles.length === 0
      ) {
        setAuthorized(true)
        setChecking(false)

        return
      }

      /*
       * Check whether the user's role
       * is allowed for this page.
       */
      const hasPermission =
        allowedRoles.includes(
          user.role,
        )

      setAuthorized(hasPermission)
      setChecking(false)
    } catch (error) {
      console.error(
        "Authentication check failed:",
        error,
      )

      /*
       * Remove invalid login information.
       */
      localStorage.removeItem(
        "saadhana_token",
      )

      localStorage.removeItem(
        "saadhana_user",
      )

      setAuthenticated(false)
      setAuthorized(false)
      setChecking(false)
    }
  }, [allowedRoles])

  /*
   * Authentication is being checked.
   */
  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">

        <div className="text-center">

          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600 dark:border-slate-700 dark:border-t-blue-400" />

          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Checking clinic access...
          </p>

        </div>

      </div>
    )
  }

  /*
   * Not logged in.
   *
   * Send the user to the login page.
   */
  if (!authenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
        }}
      />
    )
  }

  /*
   * Logged in, but this role does not
   * have permission for this page.
   */
  if (!authorized) {
    return (
      <Navigate
        to="/"
        replace
      />
    )
  }

  /*
   * Authentication and authorization
   * are both successful.
   */
  return <>{children}</>
}

export default ProtectedRoute