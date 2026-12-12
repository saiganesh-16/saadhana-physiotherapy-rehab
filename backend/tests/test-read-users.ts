import dotenv from 'dotenv';
import path from 'path';
import { Client } from 'pg';

dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });

async function checkUsersSummary() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    // 1. Total number of users
    const totalRes = await client.query('SELECT COUNT(*)::int as count FROM "User";');
    console.log('Total users count:', totalRes.rows[0].count);

    // 2. Count of users grouped by role
    const roleRes = await client.query('SELECT role, COUNT(*)::int as count FROM "User" GROUP BY role ORDER BY role;');
    console.log('Users grouped by role:', roleRes.rows);

    // 3. Admin account checks (without printing username or hash)
    const adminCheck = await client.query(`
      SELECT 
        (COUNT(*) > 0) as exists,
        BOOL_OR("isActive") as is_active,
        BOOL_OR("passwordHash" IS NOT NULL AND length("passwordHash") > 0) as has_password_hash
      FROM "User" 
      WHERE role = 'MASTER_DOCTOR';
    `);
    console.log('Master Doctor / Admin account diagnostics:');
    console.log('  - Exists (true/false):', adminCheck.rows[0].exists);
    console.log('  - Is active (true/false):', adminCheck.rows[0].is_active);
    console.log('  - Has password hash (true/false):', adminCheck.rows[0].has_password_hash);

  } finally {
    await client.end();
  }
}

checkUsersSummary().catch(console.error);
