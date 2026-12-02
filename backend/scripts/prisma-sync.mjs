import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const action = process.argv[2] || 'generate';
const dbUrl = process.env.DATABASE_URL || 'file:./dev.db';
const isPostgres = dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://');

const schemaFile = isPostgres ? 'prisma/schema.postgres.prisma' : 'prisma/schema.prisma';

if (!fs.existsSync(path.resolve(process.cwd(), schemaFile))) {
  console.error(`Schema file not found: ${schemaFile}`);
  process.exit(1);
}

const prismaCli = path.resolve(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js');

console.log(`[Prisma Sync] Provider detectado: ${isPostgres ? 'PostgreSQL' : 'SQLite'} (${schemaFile})`);

const runPrisma = (args) => {
  console.log(`> prisma ${args.join(' ')}`);
  execFileSync(process.execPath, [prismaCli, ...args], {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: dbUrl },
  });
};

if (action === 'generate') {
  runPrisma(['generate', `--schema=${schemaFile}`]);
} else if (action === 'push') {
  runPrisma(['generate', `--schema=${schemaFile}`]);
  runPrisma(['db', 'push', `--schema=${schemaFile}`]);
} else if (action === 'deploy') {
  runPrisma(['generate', `--schema=${schemaFile}`]);
  runPrisma(['db', 'push', '--accept-data-loss', `--schema=${schemaFile}`]);
} else {
  console.error(`Ação desconhecida: ${action}`);
  process.exit(1);
}
