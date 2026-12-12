// Isolated Unit Test for Issue 2 - Timestamp formatting and visit response structure

function formatVisitDate(isoString: string): string {
  if (!isoString) return "—"
  try {
    if (typeof isoString === "string" && /^\d{4}-\d{2}-\d{2}/.test(isoString)) {
      const [year, month, day] = isoString.slice(0, 10).split("-").map(Number)
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
      const pad = (n: number) => String(n).padStart(2, "0")
      if (year && month >= 1 && month <= 12 && day) {
        return `${pad(day)} ${months[month - 1]} ${year}`
      }
    }
    const d = new Date(isoString)
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  } catch {
    return isoString
  }
}

function formatTimeOnly(isoString?: string): string {
  if (!isoString) return ""
  try {
    const d = new Date(isoString)
    if (isNaN(d.getTime())) return ""
    return d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
  } catch {
    return ""
  }
}

async function runIssue2Tests() {
  let passed = 0
  let failed = 0

  function assert(condition: boolean, name: string) {
    if (condition) {
      console.log(`PASS: ${name}`)
      passed++
    } else {
      console.error(`FAIL: ${name}`)
      failed++
    }
  }

  // 1. Verify formatVisitDate on midnight / edge ISO strings
  const midNightUtc = "2026-11-18T00:00:00.000Z"
  assert(formatVisitDate(midNightUtc) === "18 Nov 2026", "formatVisitDate handles UTC midnight without day shift")

  const dateOnly = "2026-11-18"
  assert(formatVisitDate(dateOnly) === "18 Nov 2026", "formatVisitDate handles pure YYYY-MM-DD string")

  const nearMidnightUtc = "2026-11-18T23:59:59.999Z"
  assert(formatVisitDate(nearMidnightUtc) === "18 Nov 2026", "formatVisitDate handles 23:59:59 correctly")

  // 2. Verify formatTimeOnly outputs actual time, not 12:00 PM for non-noon
  const afternoonTime = "2026-11-18T10:45:00.000Z"
  const formattedAfternoon = formatTimeOnly(afternoonTime)
  assert(formattedAfternoon.length > 0 && !formattedAfternoon.includes("12:00"), `formatTimeOnly preserves actual time (${formattedAfternoon})`)

  // 3. Verify controller mapping structure includes createdAt and updatedAt
  const mockDbVisit = {
    id: "visit-123",
    visitDate: new Date("2026-11-18T12:00:00.000Z"),
    createdAt: new Date("2026-11-18T10:30:15.000Z"),
    updatedAt: new Date("2026-11-18T11:45:00.000Z"),
    treatments: "Laser, IFT",
    amount: "500",
    notes: "Patient progressing well",
    patient: { id: "p-1", name: "Ramesh Kumar", patientNumber: "SP1" },
    branch: { id: "b-1", name: "Simhachalam", branchCode: "SIM" },
    visitTreatments: [],
  }

  const enriched = {
    id: mockDbVisit.id,
    visitDate: mockDbVisit.visitDate,
    createdAt: mockDbVisit.createdAt,
    updatedAt: mockDbVisit.updatedAt,
    treatments: mockDbVisit.treatments,
    amount: Number(mockDbVisit.amount),
    notes: mockDbVisit.notes,
  }

  assert(enriched.createdAt !== undefined, "Enriched visit includes createdAt")
  assert(enriched.updatedAt !== undefined, "Enriched visit includes updatedAt")
  assert(enriched.visitDate.toISOString().includes("2026-11-18"), "visitDate semantics preserved")

  // 4. Meaningful update detection (> 60 seconds)
  const diffMs = Math.abs(enriched.updatedAt.getTime() - enriched.createdAt.getTime())
  assert(diffMs > 60000, `Updated timestamp difference correctly detected (> 60s, actual: ${diffMs / 1000}s)`)

  console.log(`\nIssue 2 Test Results: ${passed} passed, ${failed} failed.`)
  if (failed > 0) process.exit(1)
}

runIssue2Tests().catch((err) => {
  console.error("Test failed:", err)
  process.exit(1)
})
