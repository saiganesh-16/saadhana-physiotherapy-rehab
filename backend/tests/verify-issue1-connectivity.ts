import http from "http"
import { Socket } from "net"
import app from "../src/app"

interface MockResponse {
  statusCode: number
  headers: Record<string, string | string[] | number | undefined>
  body: string
}

function handleRequest(
  method: string,
  url: string,
  rawHeaders: Record<string, string> = {},
): Promise<MockResponse> {
  return new Promise((resolve) => {
    const socket = new Socket()
    const req = new http.IncomingMessage(socket)
    req.method = method
    req.url = url
    for (const [k, v] of Object.entries(rawHeaders)) {
      req.headers[k.toLowerCase()] = v
    }

    const res = new http.ServerResponse(req)
    let body = ""

    const origWrite = res.write.bind(res)
    res.write = (chunk: any, ...args: any[]) => {
      if (chunk) body += chunk.toString()
      return origWrite(chunk, ...args)
    }

    const origEnd = res.end.bind(res)
    res.end = (chunk: any, ...args: any[]) => {
      if (chunk) body += chunk.toString("utf8")
      const headers = res.getHeaders()
      const statusCode = res.statusCode
      resolve({ statusCode, headers, body })
      return origEnd(chunk, ...args)
    }

    app(req, res, () => {
      resolve({ statusCode: res.statusCode, headers: res.getHeaders(), body })
    })

    req.emit("end")
  })
}

async function runTests() {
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

  // 1. Test GET /api/health endpoint structure
  const healthRes = await handleRequest("GET", "/api/health")
  assert(
    healthRes.statusCode === 200 || healthRes.statusCode === 500,
    `GET /api/health responds with expected status (got ${healthRes.statusCode})`,
  )
  assert(
    healthRes.body.includes('"success":'),
    "GET /api/health responds with structured health JSON containing success property",
  )

  // 2. Test PATCH preflight on appointments endpoint
  const patchPreflightRes = await handleRequest("OPTIONS", "/api/appointments/sample-id/status", {
    Origin: "http://localhost:5173",
    "Access-Control-Request-Method": "PATCH",
    "Access-Control-Request-Headers": "Content-Type,Authorization",
  })
  assert(
    patchPreflightRes.statusCode === 204 || patchPreflightRes.statusCode === 200,
    `OPTIONS /api/appointments/:id/status returns 204/200 for PATCH (got ${patchPreflightRes.statusCode})`,
  )
  const allowedMethods = String(patchPreflightRes.headers["access-control-allow-methods"] || "")
  assert(
    allowedMethods.includes("PATCH"),
    `Access-Control-Allow-Methods includes PATCH (Actual: "${allowedMethods}")`,
  )
  const allowedOrigin = patchPreflightRes.headers["access-control-allow-origin"]
  assert(
    allowedOrigin === "http://localhost:5173",
    `Access-Control-Allow-Origin allows trusted dev origin http://localhost:5173 (Actual: "${allowedOrigin}")`,
  )

  // 3. Test CORS preflight on /api/visits
  const visitsPreflight = await handleRequest("OPTIONS", "/api/visits", {
    Origin: "http://localhost:5173",
    "Access-Control-Request-Method": "GET",
  })
  assert(
    visitsPreflight.statusCode === 204 || visitsPreflight.statusCode === 200,
    "OPTIONS /api/visits succeeds with 204/200",
  )
  assert(
    visitsPreflight.headers["access-control-allow-origin"] === "http://localhost:5173",
    "OPTIONS /api/visits sets Access-Control-Allow-Origin",
  )

  // 4. Test CORS preflight on /api/revenue/ledger
  const revenuePreflight = await handleRequest("OPTIONS", "/api/revenue/ledger", {
    Origin: "http://localhost:5173",
    "Access-Control-Request-Method": "GET",
  })
  assert(
    revenuePreflight.statusCode === 204 || revenuePreflight.statusCode === 200,
    "OPTIONS /api/revenue/ledger succeeds with 204/200",
  )
  assert(
    revenuePreflight.headers["access-control-allow-origin"] === "http://localhost:5173",
    "OPTIONS /api/revenue/ledger sets Access-Control-Allow-Origin",
  )

  // 5. Test arbitrary unauthorized origin is NOT granted CORS
  const unauthorizedPreflight = await handleRequest("OPTIONS", "/api/visits", {
    Origin: "http://evil-attacker.example.com",
    "Access-Control-Request-Method": "GET",
  })
  const evilOriginHeader = unauthorizedPreflight.headers["access-control-allow-origin"]
  assert(
    evilOriginHeader !== "http://evil-attacker.example.com",
    `Arbitrary origin is not granted Access-Control-Allow-Origin (Actual: "${evilOriginHeader}")`,
  )

  console.log(`\nIssue 1 Test Results: ${passed} passed, ${failed} failed.`)
  if (failed > 0) process.exit(1)
}

runTests().catch((err) => {
  console.error("Test execution failed:", err)
  process.exit(1)
})
