import {
  BarChart3,
  IndianRupee,
  Users,
  Activity,
  UserPlus,
} from "lucide-react"

import {
  useEffect,
  useState,
} from "react"

const API = "http://localhost:5000"

type AnalyticsData = {
  summary: {
    totalPatients: number
    totalVisits: number
    totalOP: number
    totalRevenue: number
    averageRevenuePerVisit: number
  }

  dailyStats: {
    date: string
    visits: number
    patients: number
    revenue: number
    op: number
  }[]

  treatmentStats: {
    name: string
    count: number
  }[]

  branchStats: {
    branchId: string
    branchName: string
    visits: number
    revenue: number
  }[]
}

function getDateString(date: Date) {
  return date.toLocaleDateString(
    "en-CA",
  )
}

function Analytics() {
  const today =
    getDateString(new Date())

  const previous =
    new Date()

  previous.setDate(
    previous.getDate() - 6,
  )

  const [from, setFrom] =
    useState(
      getDateString(previous),
    )

  const [to, setTo] =
    useState(today)

  const [data, setData] =
    useState<AnalyticsData | null>(
      null,
    )

  const [loading, setLoading] =
    useState(false)

  const [error, setError] =
    useState("")

  const loadAnalytics =
    async () => {
      try {
        setLoading(true)
        setError("")

        const storedUser =
          localStorage.getItem(
            "saadhana_user",
          )

        let branchId = ""

        if (storedUser) {
          const user =
            JSON.parse(storedUser)

          branchId =
            user.branchId || ""
        }

        const query =
          new URLSearchParams()

        query.set("from", from)
        query.set("to", to)

        if (branchId) {
          query.set(
            "branchId",
            branchId,
          )
        }

        const response =
          await fetch(
            `${API}/api/analytics?${query.toString()}`,
          )

        const result =
          await response.json()

        if (!response.ok) {
          throw new Error(
            result.message ||
              "Failed to load analytics",
          )
        }

        setData(result)
      } catch (error) {
        console.error(error)

        setError(
          error instanceof Error
            ? error.message
            : "Failed to load analytics",
        )
      } finally {
        setLoading(false)
      }
    }

  useEffect(() => {
    loadAnalytics()
  }, [])

  const summary =
    data?.summary

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">

        <div>
          <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">
            CLINIC INTELLIGENCE
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            Analytics
          </h1>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Analyse real patient visits, OP activity, treatments and revenue.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">

          <input
            type="date"
            value={from}
            onChange={(e) =>
              setFrom(e.target.value)
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />

          <input
            type="date"
            value={to}
            onChange={(e) =>
              setTo(e.target.value)
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />

          <button
            type="button"
            onClick={loadAnalytics}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Apply
          </button>

        </div>

      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {/* SUMMARY */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

        <Metric
          title="Patients"
          value={
            loading
              ? "—"
              : String(
                  summary?.totalPatients ||
                    0,
                )
          }
          icon={Users}
        />

        <Metric
          title="Visits"
          value={
            loading
              ? "—"
              : String(
                  summary?.totalVisits ||
                    0,
                )
          }
          icon={Activity}
        />

        <Metric
          title="New OP"
          value={
            loading
              ? "—"
              : String(
                  summary?.totalOP || 0,
                )
          }
          icon={UserPlus}
        />

        <Metric
          title="Revenue"
          value={
            loading
              ? "—"
              : `₹${Number(
                  summary?.totalRevenue ||
                    0,
                ).toFixed(2)}`
          }
          icon={IndianRupee}
        />

        <Metric
          title="Avg / Visit"
          value={
            loading
              ? "—"
              : `₹${Number(
                  summary?.averageRevenuePerVisit ||
                    0,
                ).toFixed(2)}`
          }
          icon={BarChart3}
        />

      </div>

      {/* DAILY */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">

        <div className="border-b border-slate-200 p-5 dark:border-slate-800">

          <h2 className="font-semibold text-slate-900 dark:text-white">
            Daily Activity
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Visits, patients, OP and revenue by date.
          </p>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[700px] text-left text-sm">

            <thead className="bg-slate-50 dark:bg-slate-800">

              <tr className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">

                <th className="px-5 py-3">
                  Date
                </th>

                <th className="px-5 py-3">
                  Patients
                </th>

                <th className="px-5 py-3">
                  Visits
                </th>

                <th className="px-5 py-3">
                  New OP
                </th>

                <th className="px-5 py-3">
                  Revenue
                </th>

              </tr>

            </thead>

            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">

              {data?.dailyStats.map(
                (day) => (
                  <tr
                    key={day.date}
                    className="text-slate-700 dark:text-slate-300"
                  >

                    <td className="px-5 py-4 font-medium">
                      {new Date(
                        `${day.date}T00:00:00`,
                      ).toLocaleDateString(
                        "en-IN",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        },
                      )}
                    </td>

                    <td className="px-5 py-4">
                      {day.patients}
                    </td>

                    <td className="px-5 py-4">
                      {day.visits}
                    </td>

                    <td className="px-5 py-4">
                      {day.op}
                    </td>

                    <td className="px-5 py-4 font-semibold">
                      ₹
                      {day.revenue.toFixed(
                        2,
                      )}
                    </td>

                  </tr>
                ),
              )}

            </tbody>

          </table>

        </div>

      </section>

      {/* TREATMENTS + BRANCHES */}
      <div className="grid gap-6 lg:grid-cols-2">

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">

          <div className="border-b border-slate-200 p-5 dark:border-slate-800">

            <h2 className="font-semibold text-slate-900 dark:text-white">
              Treatment Statistics
            </h2>

          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">

            {data?.treatmentStats.length ? (
              data.treatmentStats.map(
                (item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between px-5 py-4"
                  >

                    <span className="text-sm text-slate-700 dark:text-slate-300">
                      {item.name}
                    </span>

                    <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                      {item.count}
                    </span>

                  </div>
                ),
              )
            ) : (
              <p className="p-6 text-center text-sm text-slate-500">
                No treatment data available.
              </p>
            )}

          </div>

        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">

          <div className="border-b border-slate-200 p-5 dark:border-slate-800">

            <h2 className="font-semibold text-slate-900 dark:text-white">
              Branch Performance
            </h2>

          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">

            {data?.branchStats.length ? (
              data.branchStats.map(
                (branch) => (
                  <div
                    key={branch.branchId}
                    className="flex items-center justify-between px-5 py-4"
                  >

                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {branch.branchName}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {branch.visits} visits
                      </p>
                    </div>

                    <p className="font-semibold text-slate-900 dark:text-white">
                      ₹
                      {branch.revenue.toFixed(
                        2,
                      )}
                    </p>

                  </div>
                ),
              )
            ) : (
              <p className="p-6 text-center text-sm text-slate-500">
                No branch data available.
              </p>
            )}

          </div>

        </section>

      </div>

    </div>
  )
}

function Metric({
  title,
  value,
  icon: Icon,
}: {
  title: string
  value: string
  icon: typeof Users
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">

      <div className="flex items-start justify-between">

        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {value}
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
          <Icon size={20} />
        </div>

      </div>

    </div>
  )
}

export default Analytics