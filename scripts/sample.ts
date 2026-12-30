/** `pnpm sample:add` and `pnpm sample:remove`: labelled sample content for looking at full pages on this computer. */
export {};

const host = new URL(process.env.DATABASE_URL ?? "postgresql://unknown").hostname;
if (!["127.0.0.1", "localhost"].includes(host) || process.env.LOCAL_SERVICES !== "true") {
  console.error("Sample content is only for the local database. Nothing was changed.");
  process.exit(1);
}
const [{ addSampleContent, removeSampleContent }, { pool }] = await Promise.all([import("../src/db/sample"), import("../src/db")]);
if (process.argv[2] === "remove") {
  await removeSampleContent();
  console.info("Sample content removed.");
} else {
  await addSampleContent();
  console.info("Sample content added. Every item starts with “Sample”. Run `pnpm sample:remove` to take it out.");
}
await pool.end();
