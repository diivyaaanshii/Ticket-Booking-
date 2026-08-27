import { seedDatabase } from '../server/db.js';

async function main() {
  console.log('🌱 Starting Prisma Database Seed...');
  await seedDatabase();
  console.log('✅ PostgreSQL + Prisma Seed Completed Successfully!');
  process.exit(0);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  });

