import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });

import prisma from '../src/lib/prisma';

async function testBranchQuery() {
  try {
    const branches = await prisma.branch.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: {
            registeredPatients: true,
            visits: true,
            opRecords: true,
            doctors: true,
            staff: true,
          },
        },
      },
    });
    console.log('Query succeeded, found', branches.length, 'branches');
  } catch (err: any) {
    console.error('EXACT PRISMA ERROR:\n', err.message || err);
  } finally {
    await prisma.$disconnect();
  }
}

testBranchQuery();
