import { useState } from "react"
import type { FormEvent } from "react"
import { useNavigate } from "react-router-dom"

import {
  ArrowRight,
  Building2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react"

type Role =
  | "MASTER_DOCTOR"
  | "BRANCH_DOCTOR"
  | "STAFF_LEADER"

const API_BASE_URL = "http://localhost:5000"

const branches = [
  {
    code: "SIM",
    name: "Simhachalam",
    type: "Main Branch",
  },
  {
    code: "PRA",
    name: "Prahaladhapuram",
    type: "Branch",
  },
  {
    code: "KOT",
    name: "Kothapalem",
    type: "Branch",
  },
]

const roles = [
  {
    value: "BRANCH_DOCTOR" as Role,
    label: "Doctor",
    icon: Stethoscope,
  },
  {
    value: "STAFF_LEADER" as Role,
    label: "Staff Leader",
    icon: Users,
  },
]

function Login() {
  const navigate = useNavigate()

  const [branch, setBranch] = useState("SIM")
  const [role, setRole] =
    useState<Role>("BRANCH_DOCTOR")

  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleLogin = async (
    event: FormEvent,
  ) => {
    event.preventDefault()

    setError("")
    setLoading(true)

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/auth/login`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            username: username.trim(),
            password,
          }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || "Login failed",
        )
      }

      /*
       * Check selected role.
       *
       * Master Doctor has access to all branches.
       */
      if (data.user.role !== role) {
        throw new Error(
          "The selected role does not match this account.",
        )
      }

      /*
       * Branch check is required only for
       * branch-specific accounts.
       */
      if (
        role !== "MASTER_DOCTOR" &&
        data.user.branch?.branchCode &&
        data.user.branch.branchCode !== branch
      ) {
        throw new Error(
          "This account belongs to a different branch.",
        )
      }

      /*
       * Save authentication information.
       */
      localStorage.setItem(
        "saadhana_token",
        data.token,
      )

      localStorage.setItem(
        "saadhana_user",
        JSON.stringify(data.user),
      )

      navigate("/dashboard")
    } catch (err) {
      console.error("Login error:", err)

      if (
        err instanceof TypeError &&
        err.message === "Failed to fetch"
      ) {
        setError(
          "Cannot connect to the clinic server. Please make sure the backend is running on port 5000.",
        )
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Login failed. Please try again.",
        )
      }
    } finally {
      setLoading(false)
    }
  }

  const handleMasterLogin = () => {
    setRole("MASTER_DOCTOR")
    setBranch("")
    setError("")
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="grid min-h-screen lg:grid-cols-2">

        {/* LEFT PANEL */}
        <div className="hidden flex-col justify-between bg-gradient-to-br from-blue-950 via-slate-950 to-slate-950 p-12 lg:flex">

          <div>
            <div className="flex items-center gap-3">

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600">
                <span className="text-xl font-bold">
                  S
                </span>
              </div>

              <div>
                <h1 className="text-lg font-bold">
                  SAADHANA
                </h1>

                <p className="text-xs tracking-wider text-slate-400">
                  PHYSIOTHERAPY & LASER CLINIC
                </p>
              </div>

            </div>

            <div className="mt-20 max-w-lg">

              <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
                Clinic Management System
              </p>

              <h2 className="mt-4 text-5xl font-bold leading-tight">
                Secure access for{" "}
                <span className="text-blue-400">
                  clinic teams.
                </span>
              </h2>

              <p className="mt-6 text-base leading-7 text-slate-400">
                Manage patients, appointments,
                daily visits, staff, attendance,
                revenue and clinic operations
                from one secure system.
              </p>

            </div>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-400">
            <ShieldCheck className="h-5 w-5 text-blue-400" />
            Role and branch based access
          </div>

        </div>

        {/* LOGIN PANEL */}
        <div className="flex items-center justify-center px-5 py-10 sm:px-8">

          <div className="w-full max-w-md">

            {/* MOBILE LOGO */}
            <div className="mb-8 lg:hidden">

              <div className="flex items-center gap-3">

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600">
                  <span className="font-bold">
                    S
                  </span>
                </div>

                <div>
                  <h1 className="font-bold">
                    SAADHANA
                  </h1>

                  <p className="text-xs text-slate-400">
                    PHYSIOTHERAPY & LASER CLINIC
                  </p>
                </div>

              </div>

            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl sm:p-8">

              <div className="mb-7">

                <p className="text-sm text-blue-400">
                  Clinic Login
                </p>

                <h2 className="mt-1 text-2xl font-bold">
                  Welcome back
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Sign in to access the clinic
                  management system.
                </p>

              </div>

              {/* MASTER DOCTOR */}
              <button
                type="button"
                onClick={handleMasterLogin}
                className={`mb-6 flex w-full items-center justify-between rounded-xl border p-4 text-left transition ${
                  role === "MASTER_DOCTOR"
                    ? "border-blue-500 bg-blue-500/10"
                    : "border-white/10 bg-white/[0.02] hover:border-white/20"
                }`}
              >
                <div className="flex items-center gap-3">

                  <div className="rounded-lg bg-blue-500/15 p-2">
                    <ShieldCheck className="h-5 w-5 text-blue-400" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold">
                      Master Doctor
                    </p>

                    <p className="text-xs text-slate-500">
                      All branch access
                    </p>
                  </div>

                </div>

                {role === "MASTER_DOCTOR" && (
                  <div className="h-2 w-2 rounded-full bg-blue-400" />
                )}
              </button>

              {/* BRANCH SELECTION */}
              {role !== "MASTER_DOCTOR" && (
                <>
                  <div>

                    <label className="mb-3 block text-sm font-medium">
                      Select Branch
                    </label>

                    <div className="grid grid-cols-3 gap-2">

                      {branches.map((item) => (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() =>
                            setBranch(item.code)
                          }
                          className={`rounded-xl border px-2 py-3 text-center transition ${
                            branch === item.code
                              ? "border-blue-500 bg-blue-500/10 text-white"
                              : "border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/20"
                          }`}
                        >
                          <Building2 className="mx-auto mb-1 h-4 w-4" />

                          <span className="block text-xs font-semibold">
                            {item.name}
                          </span>

                          <span className="mt-1 block text-[10px] text-slate-500">
                            {item.type}
                          </span>
                        </button>
                      ))}

                    </div>

                  </div>

                  {/* ROLE */}
                  <div className="mt-6">

                    <label className="mb-3 block text-sm font-medium">
                      Login As
                    </label>

                    <div className="grid grid-cols-2 gap-3">

                      {roles.map((item) => {
                        const Icon = item.icon

                        return (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() =>
                              setRole(item.value)
                            }
                            className={`flex items-center gap-2 rounded-xl border p-3 text-left transition ${
                              role === item.value
                                ? "border-blue-500 bg-blue-500/10"
                                : "border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/20"
                            }`}
                          >
                            <Icon className="h-4 w-4" />

                            <span className="text-xs font-semibold">
                              {item.label}
                            </span>
                          </button>
                        )
                      })}

                    </div>

                  </div>
                </>
              )}

              {/* LOGIN FORM */}
              <form
                onSubmit={handleLogin}
                className="mt-6 space-y-4"
              >

                {/* EMAIL */}
                <div>

                  <label className="mb-2 block text-sm font-medium">
                    Email
                  </label>

                  <div className="relative">

                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                    <input
                      type="email"
                      value={username}
                      onChange={(event) =>
                        setUsername(
                          event.target.value,
                        )
                      }
                      placeholder="Enter your email"
                      required
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                    />

                  </div>

                </div>

                {/* PASSWORD */}
                <div>

                  <label className="mb-2 block text-sm font-medium">
                    Password
                  </label>

                  <div className="relative">

                    <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                    <input
                      type="password"
                      value={password}
                      onChange={(event) =>
                        setPassword(
                          event.target.value,
                        )
                      }
                      placeholder="Enter your password"
                      required
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                    />

                  </div>

                </div>

                {/* ERROR */}
                {error && (
                  <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                    {error}
                  </div>
                )}

                {/* BUTTON */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading
                    ? "Signing in..."
                    : "Sign In"}

                  {!loading && (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </button>

              </form>

              <div className="mt-6 text-center">

                <a
                  href="/"
                  className="text-xs text-slate-500 transition hover:text-white"
                >
                  ← Back to public website
                </a>

              </div>

            </div>

          </div>

        </div>

      </div>
    </div>
  )
}

export default Login