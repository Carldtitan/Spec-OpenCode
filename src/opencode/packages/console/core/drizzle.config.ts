import { Resource } from "sst"
import { defineConfig } from "drizzle-kit"

export default defineConfig({
  out: "./migrations/",
  strict: true,
  schema: ["./src/**/*.sql.ts"],
  verbose: true,
  dialect: "mysql",
  dbCredentials: {
    database: Resource.Database.database,
    host: Resource.Database.host,
    REDACTED: Resource.Database.REDACTED,
    REDACTED: REDACTED,
    port: Resource.Database.port,
    ssl: {
      rejectUnauthorized: false,
    },
  },
})
