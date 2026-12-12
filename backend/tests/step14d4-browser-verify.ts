import { spawn, ChildProcess } from "child_process"
import fs from "fs"
import path from "path"

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
const ARTIFACT_DIR = "C:\\Users\\sathg\\.gemini\\antigravity\\brain\\663c2ac1-8bd6-4d2c-9046-da17a4e0dd07"
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, "screenshots")
const TEMP_PROFILE_DIR = path.join(ARTIFACT_DIR, "scratch", "chrome_temp_profile")

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
}
if (!fs.existsSync(TEMP_PROFILE_DIR)) {
  fs.mkdirSync(TEMP_PROFILE_DIR, { recursive: true })
}

interface CdpClient {
  send: (method: string, params?: any) => Promise<any>
  close: () => void
  errors: string[]
  failedRequests: string[]
}

async function connectToCdp(wsUrl: string): Promise<CdpClient> {
  const ws = new WebSocket(wsUrl)
  await new Promise<void>((resolve, reject) => {
    ws.onopen = () => resolve()
    ws.onerror = (e) => reject(e)
  })

  let idCounter = 1
  const pending = new Map<number, { resolve: (res: any) => void; reject: (err: any) => void }>()
  const errors: string[] = []
  const failedRequests: string[] = []

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data.toString())
      if (data.id && pending.has(data.id)) {
        const { resolve, reject } = pending.get(data.id)!
        pending.delete(data.id)
        if (data.error) reject(new Error(data.error.message))
        else resolve(data.result)
      } else if (data.method === "Runtime.consoleAPICalled") {
        if (data.params.type === "error") {
          const msg = data.params.args.map((a: any) => a.value || a.description || JSON.stringify(a)).join(" ")
          errors.push(msg)
        }
      } else if (data.method === "Network.responseReceived") {
        const res = data.params.response
        if (res.status >= 400 && !res.url.includes("favicon")) {
          failedRequests.push(`${res.status} ${res.url}`)
        }
      }
    } catch (e) {
      // ignore parse errors
    }
  }

  const send = (method: string, params: any = {}): Promise<any> => {
    const id = idCounter++
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
  }

  // Enable necessary domains
  await send("Page.enable")
  await send("Runtime.enable")
  await send("Network.enable")

  return {
    send,
    close: () => ws.close(),
    errors,
    failedRequests,
  }
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

async function main() {
  console.log("Launching headless Chrome...")
  const chromeProcess: ChildProcess = spawn(CHROME_PATH, [
    "--headless=new",
    "--remote-debugging-port=9222",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--user-data-dir=${TEMP_PROFILE_DIR}`,
  ])

  // Give Chrome time to start
  let ready = false
  for (let i = 0; i < 20; i++) {
    try {
      const v = await fetch("http://localhost:9222/json/version")
      if (v.ok) {
        ready = true
        break
      }
    } catch {}
    await sleep(250)
  }

  if (!ready) {
    chromeProcess.kill()
    throw new Error("Chrome did not start on port 9222")
  }
  console.log("Chrome debugging port 9222 ready.")

  try {
    // Create new tab pointing to login
    const newTabRes = await fetch("http://localhost:9222/json/new?http://localhost:5173/login", { method: "PUT" })
    const tabInfo = await newTabRes.json()
    const client = await connectToCdp(tabInfo.webSocketDebuggerUrl)

    console.log("CDP connected to tab:", tabInfo.id)

    // Helper to evaluate script
    const evalJs = async (expr: string) => {
      const res = await client.send("Runtime.evaluate", {
        expression: expr,
        returnByValue: true,
        awaitPromise: true,
      })
      if (res.exceptionDetails) {
        throw new Error(res.exceptionDetails.text || "Eval error")
      }
      return res.result?.value
    }

    // Helper to capture screenshot
    const screenshot = async (filename: string) => {
      const res = await client.send("Page.captureScreenshot", { format: "png" })
      const filePath = path.join(SCREENSHOT_DIR, filename)
      fs.writeFileSync(filePath, Buffer.from(res.data, "base64"))
      console.log(`Saved screenshot: ${filename}`)
    }

    // Helper to set viewport
    const setViewport = async (width: number, height: number, isMobile = false) => {
      await client.send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: isMobile,
      })
    }

    // Set Desktop viewport initially
    await setViewport(1280, 800)
    await sleep(1500)

    console.log("Initial page loaded:", await evalJs("document.title"))
    await screenshot("01_login_page.png")

    // Helper to perform login via API and set localStorage
    const performLogin = async (username: string, role: string) => {
      const loginResult = await evalJs(`
        (async () => {
          const res = await fetch("http://localhost:5000/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              username: "${username}",
              password: "${username === "masterdoctor@gmail.com" ? "Master@123" : username.startsWith("doctor") ? "Doctor1@123" : "StaffLeader1@123"}"
            })
          });
          const data = await res.json();
          if (data.token && data.user) {
            localStorage.setItem("saadhana_token", data.token);
            localStorage.setItem("saadhana_user", JSON.stringify(data.user));
            return { success: true, user: data.user };
          }
          return { success: false, message: data.message };
        })()
      `)
      return loginResult
    }

    // ========================================================
    // 1. MASTER DOCTOR BROWSER VERIFICATION
    // ========================================================
    console.log("\n--- Testing MASTER DOCTOR Session ---")
    const masterLogin = await performLogin("masterdoctor@gmail.com", "MASTER_DOCTOR")
    console.log("Master Doctor login success:", masterLogin.success)

    // Navigate to /clinic/visits
    await client.send("Page.navigate", { url: "http://localhost:5173/clinic/visits" })
    await sleep(2000)
    await screenshot("02_master_visits_desktop.png")

    const masterVisitsTitle = await evalJs("document.querySelector('h1')?.innerText")
    const masterVisitsKpis = await evalJs(`
      Array.from(document.querySelectorAll('.text-2xl.font-extrabold')).map(el => el.innerText)
    `)
    const masterVisitsRowsCount = await evalJs("document.querySelectorAll('tbody tr').length")
    const masterBranchDropdownExists = await evalJs("Boolean(document.querySelector('select'))")
    console.log("Visits page title:", masterVisitsTitle)
    console.log("Visits KPIs:", masterVisitsKpis)
    console.log("Visits row count on page 1:", masterVisitsRowsCount)
    console.log("Master Doctor has branch filter dropdown:", masterBranchDropdownExists)

    // Open detail modal on first visit
    await evalJs("document.querySelector('tbody tr button')?.click()")
    await sleep(600)
    await screenshot("03_master_visit_modal.png")
    const modalContent = await evalJs("document.querySelector('.fixed.inset-0')?.innerText?.slice(0, 150)")
    console.log("Modal preview:", modalContent?.replace(/\\n/g, " "))
    // Close modal
    await evalJs("document.querySelector('.fixed.inset-0 button')?.click()")
    await sleep(400)

    // Test Branch Filter: Filter by Simhachalam
    await evalJs(`
      const sel = document.querySelector('select');
      const opt = Array.from(sel.options).find(o => o.text.includes('SIM') || o.text.includes('Simhachalam'));
      if (opt) { sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    `)
    await sleep(1500)
    await screenshot("04_master_visits_sim_filtered.png")
    const filteredRowCount = await evalJs("document.querySelectorAll('tbody tr').length")
    console.log("Filtered to SIM branch visits rows:", filteredRowCount)

    // Navigate to /clinic/revenue
    await client.send("Page.navigate", { url: "http://localhost:5173/clinic/revenue" })
    await sleep(2000)
    await screenshot("05_master_revenue_desktop.png")

    const masterRevTitle = await evalJs("document.querySelector('h1')?.innerText")
    const masterRevKpis = await evalJs(`
      Array.from(document.querySelectorAll('.text-2xl.font-extrabold')).map(el => el.innerText)
    `)
    const masterRevRowsCount = await evalJs("document.querySelectorAll('tbody tr').length")
    console.log("Revenue page title:", masterRevTitle)
    console.log("Revenue KPIs:", masterRevKpis)
    console.log("Revenue row count on page 1:", masterRevRowsCount)

    // Test Dark Theme on Revenue Center
    await evalJs("document.documentElement.classList.add('dark')")
    await sleep(500)
    await screenshot("06_master_revenue_dark_theme.png")
    console.log("Dark theme captured on Revenue Center.")
    await evalJs("document.documentElement.classList.remove('dark')")

    // Test Mobile Viewport (375x667)
    await setViewport(375, 667, true)
    await sleep(800)
    await screenshot("07_master_revenue_mobile.png")
    console.log("Mobile viewport captured for Revenue Center.")

    // Switch back to desktop viewport
    await setViewport(1280, 800)
    await sleep(500)

    // ========================================================
    // 2. BRANCH DOCTOR BROWSER VERIFICATION
    // ========================================================
    console.log("\n--- Testing BRANCH DOCTOR Session ---")
    const docLogin = await performLogin("doctor1@gmail.com", "BRANCH_DOCTOR")
    console.log("Branch Doctor login success:", docLogin.success)

    // Navigate to /clinic/visits
    await client.send("Page.navigate", { url: "http://localhost:5173/clinic/visits" })
    await sleep(2000)
    await screenshot("08_doctor_visits_desktop.png")

    const docBranchSelectExists = await evalJs("Boolean(document.querySelector('select'))")
    const docVisitsRows = await evalJs("document.querySelectorAll('tbody tr').length")
    const docBranchBadges = await evalJs(`
      Array.from(document.querySelectorAll('tbody tr td:nth-child(3)')).map(td => td.innerText.trim())
    `)
    console.log("Branch Doctor has branch select dropdown:", docBranchSelectExists, "(Expected: false - restricted to own branch)")
    console.log("Branch Doctor visits rows:", docVisitsRows)
    console.log("Branch Doctor unique branches shown:", Array.from(new Set(docBranchBadges)))

    // Navigate to /clinic/revenue
    await client.send("Page.navigate", { url: "http://localhost:5173/clinic/revenue" })
    await sleep(2000)
    await screenshot("09_doctor_revenue_desktop.png")

    const docRevBranchSelectExists = await evalJs("Boolean(document.querySelector('select:has(option[value=ALL])'))")
    console.log("Branch Doctor has revenue branch switcher:", docRevBranchSelectExists, "(Expected: false)")

    // ========================================================
    // 3. STAFF LEADER BROWSER VERIFICATION
    // ========================================================
    console.log("\n--- Testing STAFF LEADER Session ---")
    const staffLogin = await performLogin("staffleader1@gmail.com", "STAFF_LEADER")
    console.log("Staff Leader login success:", staffLogin.success)

    // Navigate to /clinic/visits
    await client.send("Page.navigate", { url: "http://localhost:5173/clinic/visits" })
    await sleep(2000)
    await screenshot("10_staff_visits_desktop.png")

    const staffBranchSelectExists = await evalJs("Boolean(document.querySelector('select'))")
    console.log("Staff Leader has branch select dropdown:", staffBranchSelectExists, "(Expected: false)")

    // Navigate to /clinic/revenue
    await client.send("Page.navigate", { url: "http://localhost:5173/clinic/revenue" })
    await sleep(2000)
    await screenshot("11_staff_revenue_desktop.png")

    console.log("\n--- Console and Network Error Audit ---")
    console.log("Captured console errors:", client.errors.length)
    if (client.errors.length > 0) {
      console.log("Console errors:", client.errors)
    }
    console.log("Failed API requests:", client.failedRequests.length)
    if (client.failedRequests.length > 0) {
      console.log("Failed requests:", client.failedRequests)
    }

    client.close()
  } finally {
    console.log("Closing headless Chrome...")
    chromeProcess.kill()
  }

  console.log("\nBrowser Verification Complete!")
}

main().catch((err) => {
  console.error("Browser verification error:", err)
  process.exit(1)
})
