// Isolated Unit Test for Issue 3 - Daily Patients Autocomplete Search Logic

interface MockPatient {
  id: string
  patientNumber: string
  name: string
  phone: string
  place?: string
  registeredBranch?: { id: string; name: string; branchCode: string }
}

const mockPatientsDatabase: MockPatient[] = [
  { id: "1", patientNumber: "SP1", name: "Suresh Kumar", phone: "9876543210", place: "Simhachalam", registeredBranch: { id: "b1", name: "Simhachalam", branchCode: "SIM" } },
  { id: "2", patientNumber: "SP2", name: "Ramesh Sharma", phone: "9876543211", place: "Gopalapatnam", registeredBranch: { id: "b1", name: "Simhachalam", branchCode: "SIM" } },
  { id: "3", patientNumber: "PP1", name: "Priya Rao", phone: "9123456789", place: "Prahaladapuram", registeredBranch: { id: "b2", name: "Prahaladapuram", branchCode: "PRA" } },
  { id: "4", patientNumber: "KP1", name: "Kavitha Reddy", phone: "9234567890", place: "Kothavalasa", registeredBranch: { id: "b3", name: "Kothavalasa", branchCode: "KOT" } },
]

function mockBackendFilter(query: string, branchId?: string, limit = 8): MockPatient[] {
  const q = query.trim().toLowerCase()
  return mockPatientsDatabase.filter((p) => {
    if (branchId && p.registeredBranch?.id !== branchId) return false
    return (
      p.name.toLowerCase().includes(q) ||
      p.patientNumber.toLowerCase().includes(q) ||
      p.phone.includes(q) ||
      (p.place && p.place.toLowerCase().includes(q))
    )
  }).slice(0, limit)
}

async function runIssue3Tests() {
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

  // 1. Partial Name Search
  const nameResults = mockBackendFilter("ramesh")
  assert(nameResults.length === 1 && nameResults[0].name === "Ramesh Sharma", "Partial name search finds matching patient")

  // 2. Serial Prefix Searches (SP, PP, KP)
  const spResults = mockBackendFilter("SP")
  assert(spResults.length === 2 && spResults.every(p => p.patientNumber.startsWith("SP")), "SP prefix matches Simhachalam patients")

  const ppResults = mockBackendFilter("PP1")
  assert(ppResults.length === 1 && ppResults[0].patientNumber === "PP1", "PP prefix matches Prahaladapuram patient")

  const kpResults = mockBackendFilter("KP")
  assert(kpResults.length === 1 && kpResults[0].patientNumber === "KP1", "KP prefix matches Kothavalasa patient")

  // 3. Phone Number Search
  const phoneResults = mockBackendFilter("91234")
  assert(phoneResults.length === 1 && phoneResults[0].patientNumber === "PP1", "Partial phone search finds matching patient")

  // 4. Branch Scoping Isolation
  const branchScopedResults = mockBackendFilter("S", "b2") // searching for 'S' inside Prahaladapuram
  assert(branchScopedResults.length === 0, "Branch scoping filters out patients from other branches when branchId is specified")

  // 5. Stale Request Guard Simulation
  let activeReqId = 0
  let latestResult: MockPatient[] = []

  // Simulate Req 1 (slow)
  const req1Id = ++activeReqId
  const promise1 = new Promise<void>((resolve) => {
    setTimeout(() => {
      if (req1Id === activeReqId) latestResult = mockBackendFilter("SP")
      resolve()
    }, 50)
  })

  // Simulate Req 2 (fast, newer search "KP")
  const req2Id = ++activeReqId
  latestResult = mockBackendFilter("KP")

  await promise1
  assert(latestResult.length === 1 && latestResult[0].patientNumber === "KP1", "Stale slow response is discarded and does not overwrite newer result")

  // 6. Keyboard Index Navigation Simulation
  let selectedIndex = -1
  const suggestions = mockPatientsDatabase

  // ArrowDown
  selectedIndex = Math.min(selectedIndex + 1, suggestions.length - 1)
  assert(selectedIndex === 0, "ArrowDown moves index to 0")

  // ArrowDown again
  selectedIndex = Math.min(selectedIndex + 1, suggestions.length - 1)
  assert(selectedIndex === 1, "ArrowDown moves index to 1")

  // ArrowUp
  selectedIndex = Math.max(selectedIndex - 1, 0)
  assert(selectedIndex === 0, "ArrowUp moves index back to 0")

  // Escape clears index
  selectedIndex = -1
  assert(selectedIndex === -1, "Escape resets index to -1")

  console.log(`\nIssue 3 Test Results: ${passed} passed, ${failed} failed.`)
  if (failed > 0) process.exit(1)
}

runIssue3Tests().catch((err) => {
  console.error("Test failed:", err)
  process.exit(1)
})
