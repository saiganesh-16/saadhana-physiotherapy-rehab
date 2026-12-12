import dotenv from 'dotenv';
import path from 'path';
import { Client } from 'pg';

dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });

async function compareWithPreMigrationBaseline() {
  const dbUrl = process.env.DATABASE_URL!;
  const origClient = new Client({ connectionString: dbUrl });

  const restoreUrl = new URL(dbUrl);
  restoreUrl.pathname = '/saadhana_clinic_restore_test';
  const baselineClient = new Client({ connectionString: restoreUrl.toString() });

  await origClient.connect();
  await baselineClient.connect();

  console.log('=== COMPARISON WITH PRE-MIGRATION BASELINE (saadhana_clinic_restore_test) ===\n');

  try {
    const tables = [
      'Branch',
      'User',
      'Doctor',
      'Staff',
      'Patient',
      'PatientSequence',
      'BranchPatientSequence',
      'Treatment',
      'PatientVisit',
      'PatientVisitTreatment',
      'OPRecord',
      'Appointment',
      'PatientReport'
    ];

    console.log('Table Name'.padEnd(25) + 'Pre-Migration Baseline'.padStart(25) + 'Post-Migration Current'.padStart(25) + 'Status'.padStart(12));
    console.log('-'.repeat(87));

    let allMatch = true;
    for (const t of tables) {
      const baseRes = await baselineClient.query(`SELECT COUNT(*)::int as c FROM "${t}";`);
      const currRes = await origClient.query(`SELECT COUNT(*)::int as c FROM "${t}";`);
      const bc = baseRes.rows[0].c;
      const cc = currRes.rows[0].c;
      const match = bc === cc;
      if (!match) allMatch = false;
      console.log(t.padEnd(25) + String(bc).padStart(25) + String(cc).padStart(25) + (match ? 'MATCH' : 'MISMATCH').padStart(12));
    }

    console.log('\n--- Financial Sums ---');
    const baseVisitSum = await baselineClient.query('SELECT COALESCE(SUM(amount), 0)::float as s FROM "PatientVisit";');
    const currVisitSum = await origClient.query('SELECT COALESCE(SUM(amount), 0)::float as s FROM "PatientVisit";');
    const baseOpSum = await baselineClient.query('SELECT COALESCE(SUM(amount), 0)::float as s FROM "OPRecord";');
    const currOpSum = await origClient.query('SELECT COALESCE(SUM(amount), 0)::float as s FROM "OPRecord";');

    const bvs = baseVisitSum.rows[0].s;
    const cvs = currVisitSum.rows[0].s;
    const bos = baseOpSum.rows[0].s;
    const cos = currOpSum.rows[0].s;

    console.log(`PatientVisit Amount: Baseline = ₹${bvs.toFixed(2)}, Current = ₹${cvs.toFixed(2)} -> ${bvs === cvs ? 'EXACT MATCH' : 'MISMATCH'}`);
    console.log(`OPRecord Amount:     Baseline = ₹${bos.toFixed(2)}, Current = ₹${cos.toFixed(2)} -> ${bos === cos ? 'EXACT MATCH' : 'MISMATCH'}`);
    console.log(`Total Revenue:       Baseline = ₹${(bvs + bos).toFixed(2)}, Current = ₹${(cvs + cos).toFixed(2)} -> ${(bvs + bos) === (cvs + cos) ? 'EXACT MATCH' : 'MISMATCH'}`);

  } finally {
    await origClient.end();
    await baselineClient.end();
  }
}

compareWithPreMigrationBaseline().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
