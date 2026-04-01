import 'reflect-metadata';
import { AppDataSource } from '../data-source';
import { seedPostgres } from './postgres.seed';
import { seedMongo } from './mongo.seed';
import mongoose from 'mongoose';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  console.log('🌱 Initializing seed...');

  // PostgreSQL
  await AppDataSource.initialize();
  console.log('✅ PostgreSQL connected');
  const ids = await seedPostgres(AppDataSource);
  await AppDataSource.destroy();
  console.log('✅ PostgreSQL seed done');

  // MongoDB
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/rbac_abac_db');
  console.log('✅ MongoDB connected');
  await seedMongo(ids);
  await mongoose.disconnect();
  console.log('✅ MongoDB seed done');

  console.log('\n🎉 Seed complete! Use these credentials:');
  console.log('   Super Admin: superadmin@example.com / SuperSecret123!');
  console.log('   Branch Admin: branchadmin@example.com / BranchAdmin123!');
  console.log('   Agent: agent@example.com / Agent1234!');
}

main().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
