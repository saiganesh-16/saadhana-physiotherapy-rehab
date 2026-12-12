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
    const userRole = (() => {
      try {
        const u = localStorage.getItem("saadhana_user")
        return u ? JSON.parse(u).role : ""
      } catch {
        return ""
      }
    })()

    const homePath =
      userRole === "STAFF_LEADER"
        ? "/clinic/patients"
        : "/dashboard"

    // If already at the fallback destination, render Access Denied to prevent redirect loop
    if (location.pathname === homePath) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center dark:bg-slate-950">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
            <svg
              className="h-7 w-7"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            Access Restricted
          </h2>

          <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Your account does not have permission to view this section.
          </p>
        </div>
      )
    }

    return (
      <Navigate
        to={homePath}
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