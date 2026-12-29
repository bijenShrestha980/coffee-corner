/** `pnpm admin:create --name "Full Name" --email name@example.com`: makes a Super Admin and prints a link to set the password. */
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { name: { type: "string" }, email: { type: "string" } } });
if (!values.name || !values.email) {
  console.error('Usage: pnpm admin:create --name "Full Name" --email name@example.com');
  process.exit(1);
}

const [{ inviteStaff }, { pool }] = await Promise.all([import("../src/server/staff"), import("../src/db")]);
try {
  const { url } = await inviteStaff("console", { name: values.name, email: values.email, role: "super_admin" });
  console.info(`\nSuper Admin created. Open this link within 3 days to set the password:\n\n${url}\n`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
