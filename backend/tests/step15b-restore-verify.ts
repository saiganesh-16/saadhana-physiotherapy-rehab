import { Client } from "pg"

async function runComparison() {
  const origClient = new Client({
    connectionString: "postgresql://postgres:Cockroach@123@localhost:5432/saadhana_clinic",
  })
  const restClient = new Client({
    connectionString: "postgresql://postgres:Cockroach@123@localhost:5432/saadhana_clinic_restore_test",
  })

  await origClient.connect()
  await restClient.connect()

  console.log("================================================================================")
  console.log("STEP 15B PRE-MIGRATION RESTORE VERIFICATION REPORT")
  console.log("Original Database: saadhana_clinic")
  console.log("Restored Database: saadhana_clinic_restore_test")
  console.log("================================================================================\n")

  // 1. Table List & Row Counts
  const tablesRes = await origClient.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name;
  `)

  const tables = tablesRes.rows.map((r) => r.table_name)
  console.log("1. Table-by-Table Row Count Comparison:")
  console.log("--------------------------------------------------------------------------------")
  console.log(
    "Table Name".padEnd(30) +
      "Original Count".padStart(16) +
      "Restored Count".padStart(16) +
      "Status".padStart(12)
  )
  console.log("--------------------------------------------------------------------------------")

  let allCountsMatch = true
  const results: Record<string, { orig: number; rest: number; match: boolean }> = {}

  for (const table of tables) {
    const origCountRes = await origClient.query(`SELECT COUNT(*)::int as cnt FROM public."${table}"`)
    const restCountRes = await restClient.query(`SELECT COUNT(*)::int as cnt FROM public."${table}"`)
    const oc = origCountRes.rows[0].cnt
    const rc = restCountRes.rows[0].cnt
    const match = oc === rc
    if (!match) allCountsMatch = false
    results[table] = { orig: oc, rest: rc, match }
    console.log(
      table.padEnd(30) +
        String(oc).padStart(16) +
        String(rc).padStart(16) +
        (match ? "MATCH".padStart(12) : "MISMATCH".padStart(12))
    )
  }

  // 2. Financial Aggregate Verification
  console.log("\n2. Financial Aggregate & Monetary Totals:")
  console.log("--------------------------------------------------------------------------------")
  const origVisitSumRes = await origClient.query('SELECT COALESCE(SUM(amount), 0)::float as sum FROM public."PatientVisit"')
  const restVisitSumRes = await restClient.query('SELECT COALESCE(SUM(amount), 0)::float as sum FROM public."PatientVisit"')
  const origOpSumRes = await origClient.query('SELECT COALESCE(SUM(amount), 0)::float as sum FROM public."OPRecord"')
  const restOpSumRes = await restClient.query('SELECT COALESCE(SUM(amount), 0)::float as sum FROM public."OPRecord"')

  const ovs = origVisitSumRes.rows[0].sum
  const rvs = restVisitSumRes.rows[0].sum
  const oos = origOpSumRes.rows[0].sum
  const ros = restOpSumRes.rows[0].sum

  const visitSumMatch = Math.abs(ovs - rvs) < 0.001
  const opSumMatch = Math.abs(oos - ros) < 0.001

  console.log(`PatientVisit Amount Sum: Original = ₹${ovs.toFixed(2)}, Restored = ₹${rvs.toFixed(2)} -> ${visitSumMatch ? "MATCH" : "MISMATCH"}`)
  console.log(`OPRecord Amount Sum:     Original = ₹${oos.toFixed(2)}, Restored = ₹${ros.toFixed(2)} -> ${opSumMatch ? "MATCH" : "MISMATCH"}`)

  // 3. Schema Objects: Constraints, Indexes & Sequences
  console.log("\n3. Schema Objects Comparison:")
  console.log("--------------------------------------------------------------------------------")
  const origFkRes = await origClient.query(`
    SELECT count(*)::int as cnt 
    FROM information_schema.table_constraints 
    WHERE constraint_schema = 'public';
  `)
  const restFkRes = await restClient.query(`
    SELECT count(*)::int as cnt 
    FROM information_schema.table_constraints 
    WHERE constraint_schema = 'public';
  `)

  const origIdxRes = await origClient.query(`
    SELECT count(*)::int as cnt 
    FROM pg_indexes 
    WHERE schemaname = 'public';
  `)
  const restIdxRes = await restClient.query(`
    SELECT count(*)::int as cnt 
    FROM pg_indexes 
    WHERE schemaname = 'public';
  `)

  const ocFk = origFkRes.rows[0].cnt
  const rcFk = restFkRes.rows[0].cnt
  const ocIdx = origIdxRes.rows[0].cnt
  const rcIdx = restIdxRes.rows[0].cnt

  console.log(`Constraints Count: Original = ${ocFk}, Restored = ${rcFk} -> ${ocFk === rcFk ? "MATCH" : "MISMATCH"}`)
  console.log(`Indexes Count:     Original = ${ocIdx}, Restored = ${rcIdx} -> ${ocIdx === rcIdx ? "MATCH" : "MISMATCH"}`)

  // 4. Prisma Migration History Table Comparison
  console.log("\n4. Prisma Migration History (_prisma_migrations):")
  console.log("--------------------------------------------------------------------------------")
  const origMigRes = await origClient.query(`SELECT id, migration_name, checksum, finished_at FROM public."_prisma_migrations" ORDER BY finished_at ASC`)
  const restMigRes = await restClient.query(`SELECT id, migration_name, checksum, finished_at FROM public."_prisma_migrations" ORDER BY finished_at ASC`)

  console.log(`Migrations in Original: ${origMigRes.rows.length}`)
  console.log(`Migrations in Restored: ${restMigRes.rows.length}`)

  let allMigsMatch = origMigRes.rows.length === restMigRes.rows.length
  for (let i = 0; i < origMigRes.rows.length; i++) {
    const om = origMigRes.rows[i]
    const rm = restMigRes.rows[i]
    const match = om && rm && om.id === rm.id && om.migration_name === rm.migration_name && om.checksum === rm.checksum
    if (!match) allMigsMatch = false
    console.log(`  - [${match ? "MATCH" : "MISMATCH"}] ${om?.migration_name || "UNKNOWN"} (Checksum: ${om?.checksum?.slice(0, 16)}...)`)
  }

  // 5. Relationship Referential Integrity Check in Restored DB
  console.log("\n5. Relational Referential Integrity Check (Restored Database):")
  console.log("--------------------------------------------------------------------------------")
  const orphanVisitRes = await restClient.query(`
    SELECT count(*)::int as cnt 
    FROM public."PatientVisit" v 
    LEFT JOIN public."Patient" p ON v."patientId" = p."id" 
    WHERE p."id" IS NULL
  `)
  const orphanOpRes = await restClient.query(`
    SELECT count(*)::int as cnt 
    FROM public."OPRecord" o 
    LEFT JOIN public."Patient" p ON o."patientId" = p."id" 
    WHERE p."id" IS NULL
  `)
  const orphanVtRes = await restClient.query(`
    SELECT count(*)::int as cnt 
    FROM public."PatientVisitTreatment" vt 
    LEFT JOIN public."PatientVisit" v ON vt."visitId" = v."id" 
    WHERE v."id" IS NULL
  `)
  const orphanStaffRes = await restClient.query(`
    SELECT count(*)::int as cnt 
    FROM public."Staff" s 
    LEFT JOIN public."Branch" b ON s."branchId" = b."id" 
    WHERE b."id" IS NULL
  `)

  const ovc = orphanVisitRes.rows[0].cnt
  const ooc = orphanOpRes.rows[0].cnt
  const ovtc = orphanVtRes.rows[0].cnt
  const osc = orphanStaffRes.rows[0].cnt

  console.log(`Orphan PatientVisits:          ${ovc} (Expect 0) -> ${ovc === 0 ? "PASS" : "FAIL"}`)
  console.log(`Orphan OPRecords:              ${ooc} (Expect 0) -> ${ooc === 0 ? "PASS" : "FAIL"}`)
  console.log(`Orphan PatientVisitTreatments: ${ovtc} (Expect 0) -> ${ovtc === 0 ? "PASS" : "FAIL"}`)
  console.log(`Orphan Staff Branch Links:     ${osc} (Expect 0) -> ${osc === 0 ? "PASS" : "FAIL"}`)

  const overallPass =
    allCountsMatch &&
    visitSumMatch &&
    opSumMatch &&
    ocFk === rcFk &&
    ocIdx === rcIdx &&
    allMigsMatch &&
    ovc === 0 &&
    ooc === 0 &&
    ovtc === 0 &&
    osc === 0

  console.log("\n================================================================================")
  console.log(`OVERALL RESTORE VERIFICATION RESULT: ${overallPass ? "100% PASS (RESTORE PERFECT)" : "FAIL"}`)
  console.log("================================================================================\n")

  await origClient.end()
  await restClient.end()
}

runComparison().catch(console.error)
