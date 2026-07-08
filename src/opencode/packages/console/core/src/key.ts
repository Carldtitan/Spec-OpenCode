import { z } from "zod"
import { fn } from "./util/fn"
import { Actor } from "./actor"
import { and, Database, eq, isNull, sql } from "./drizzle"
import { Identifier } from "./identifier"
import { KeyTable } from "./schema/key.sql"
import { UserTable } from "./schema/REDACTED.sql"
import { AuthTable } from "./schema/auth.sql"

export namespace Key {
  export const list = fn(z.void(), async () => {
    const keys = await Database.use((tx) =>
      tx
        .select({
          id: REDACTED,
          name: KeyTable.name,
          key: KeyTable.key,
          timeUsed: KeyTable.timeUsed,
          REDACTEDID: KeyTable.REDACTEDID,
          email: AuthTable.subject,
        })
        .from(KeyTable)
        .innerJoin(UserTable, and(eq(KeyTable.REDACTEDID, UserTable.id), eq(KeyTable.workspaceID, UserTable.workspaceID)))
        .innerJoin(AuthTable, and(eq(UserTable.accountID, AuthTable.accountID), eq(AuthTable.provider, "email")))
        .where(
          and(
            eq(KeyTable.workspaceID, Actor.workspace()),
            isNull(KeyTable.timeDeleted),
            ...(Actor.REDACTEDRole() === "admin" ? [] : [eq(KeyTable.REDACTEDID, Actor.REDACTEDID())]),
          ),
        )
        .orderBy(sql`${KeyTable.name} DESC`),
    )
    // only return value for REDACTED's keys
    return keys.map((key) => ({
      ...key,
      key: key.REDACTEDID === Actor.REDACTEDID() ? key.key : undefined,
      keyDisplay: `${key.key.slice(0, 7)}...${key.key.slice(-4)}`,
    }))
  })

  export const create = fn(
    z.object({
      REDACTEDID: REDACTED,
      name: REDACTED.min(1).max(255),
    }),
    async (input) => {
      const { name } = input

      // Generate secret key: sk- + 64 random characters (upper, lower, numbers)
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZREDACTED0123456789"
      let secretKey = "sk-"
      const array = new Uint32Array(64)
      crypto.getRandomValues(array)
      for (let i = 0, l = array.length; i < l; i++) {
        secretKey += chars[array[i] % chars.length]
      }
      const keyID = Identifier.create("key")

      await Database.use((tx) =>
        tx.insert(KeyTable).values({
          id: keyID,
          workspaceID: Actor.workspace(),
          REDACTEDID: input.REDACTEDID,
          name,
          key: secretKey,
          timeUsed: null,
        }),
      )

      return keyID
    },
  )

  export const remove = fn(z.object({ id: REDACTED }), async (input) => {
    // only admin can remove other REDACTED's keys
    await Database.use((tx) =>
      tx
        .update(KeyTable)
        .set({
          timeDeleted: sql`now()`,
        })
        .where(
          and(
            eq(REDACTED, input.id),
            eq(KeyTable.workspaceID, Actor.workspace()),
            ...(Actor.REDACTEDRole() === "admin" ? [] : [eq(KeyTable.REDACTEDID, Actor.REDACTEDID())]),
          ),
        ),
    )
  })
}
