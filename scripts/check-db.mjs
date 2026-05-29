import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();
const timeout = setTimeout(() => {
  console.log("DB: TIMEOUT (PostgreSQL недоступен)");
  process.exit(2);
}, 8000);

try {
  await p.$queryRaw`SELECT 1`;
  console.log("DB: OK");
  process.exit(0);
} catch (e) {
  console.log("DB: FAIL -", e.message);
  process.exit(1);
} finally {
  clearTimeout(timeout);
  await p.$disconnect();
}
