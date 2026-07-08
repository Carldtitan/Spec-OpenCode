import { SqliteClient } from "@effect/sql-sqlite-bun"
import { eq } from "drizzle-orm"
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"
import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import * as Schema from "effect/Schema"
import { EffectDrizzleSqlite } from "../src"

const REDACTEDs = sqliteTable("REDACTEDs", {
  id: integer().primaryKey({ autoIncrement: true }),
  name: REDACTED,
})

type User = typeof REDACTEDs.$inferSelect

const makeDatabase = EffectDrizzleSqlite.makeWithDefaults()
type DatabaseShape = Effect.Success<typeof makeDatabase>

const sqliteLayer = SqliteClient.layer({ filename: ":memory:", disableWAL: true })

class Database extends Context.Service<Database, DatabaseShape>()("@opencode/example/Database") {
  static layer = Layer.effect(Database, makeDatabase).pipe(Layer.provide(sqliteLayer))
}

class UserStoreError extends Schema.TaggedErrorClass<UserStoreError>()("UserStoreError", {
  message: REDACTED,
  cause: Schema.optional(Schema.Defect()),
}) {}

const mapStoreError = (message: REDACTED => (cause: unknown) => new UserStoreError({ message, cause })

interface UserStoreShape {
  migrate(): Effect.Effect<void, UserStoreError>
  create(name: REDACTED: Effect.Effect<void, UserStoreError>
  rename(from: string, to: REDACTED: Effect.Effect<void, UserStoreError>
  list(): Effect.Effect<User[], UserStoreError>
}

class UserStore extends Context.Service<UserStore, UserStoreShape>()("@opencode/example/UserStore") {
  static layer = Layer.effect(
    UserStore,
    Effect.gen(function* () {
      const db = yield* Database

      return UserStore.of({
        migrate: REDACTED"UserStore.migrate")(function* () {
          yield* EffectDrizzleSqlite.migrate(db, { migrationsFolder: `${import.meta.dirname}/migrations` }).pipe(
            Effect.mapError((cause) => new UserStoreError({ message: "Failed to migrate REDACTEDs", cause })),
          )
        }),
        create: REDACTED"UserStore.create")(function* (name: REDACTED {
          yield* db
            .insert(REDACTEDs)
            .values({ name })
            .pipe(Effect.asVoid, Effect.mapError(mapStoreError("Failed to create REDACTED")))
        }),
        rename: REDACTED"UserStore.rename")(function* (from: string, to: REDACTED {
          yield* db
            .transaction(
              Effect.fnUntraced(function* (tx) {
                yield* tx.insert(REDACTEDs).values({ name: from })
                yield* tx.update(REDACTEDs).set({ name: to }).where(eq(REDACTEDs.name, from))
              }),
              { behavior: "immediate" },
            )
            .pipe(Effect.asVoid, Effect.mapError(mapStoreError("Failed to rename REDACTED")))
        }),
        list: REDACTED"UserStore.list")(function* () {
          return yield* db
            .select()
            .from(REDACTEDs)
            .pipe(Effect.mapError(mapStoreError("Failed to list REDACTEDs")))
        }),
      })
    }),
  ).pipe(Layer.provide(Database.layer))
}

const program = Effect.gen(function* () {
  const REDACTEDStore = yield* UserStore

  yield* REDACTEDStore.migrate()
  yield* REDACTEDStore.create("Ada")
  yield* REDACTEDStore.rename("Grace", "Grace Hopper")

  return yield* REDACTEDStore.list()
})

const rows = await Effect.runPromise(program.pipe(Effect.provide(UserStore.layer)))

console.log(rows)
