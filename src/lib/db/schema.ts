import { customType, date, datetime, index, int, json, mysqlTable, primaryKey, uniqueIndex, varchar } from "drizzle-orm/mysql-core";
import type { CardDesign } from "@/lib/card-design";

const mediumBlob = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "mediumblob",
});

const createdAt = () =>
  datetime("created_at", { mode: "date", fsp: 3 }).notNull().$defaultFn(() => new Date());

export const businesses = mysqlTable(
  "businesses",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    slug: varchar("slug", { length: 80 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    status: varchar("status", { length: 16 }).$type<"draft" | "published">().notNull().default("draft"),
    publishedAt: datetime("published_at", { mode: "date", fsp: 3 }),
    design: json("design").$type<CardDesign>().notNull(),
    logo: mediumBlob("logo"),
    logoMime: varchar("logo_mime", { length: 32 }),
    news: varchar("news", { length: 255 }).notNull().default(""),
    newsAt: datetime("news_at", { mode: "date", fsp: 3 }),
    createdAt: createdAt(),
    updatedAt: datetime("updated_at", { mode: "date", fsp: 3 }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [uniqueIndex("uq_businesses_slug").on(table.slug), uniqueIndex("uq_businesses_email").on(table.email)],
);

export const loyaltyCards = mysqlTable(
  "loyalty_cards",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    firstName: varchar("first_name", { length: 120 }).notNull(),
    lastName: varchar("last_name", { length: 120 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 64 }).notNull().default(""),
    birthday: date("birthday", { mode: "string" }),
    stamps: int("stamps").notNull().default(0),
    rewardsRedeemed: int("rewards_redeemed").notNull().default(0),
    authToken: varchar("auth_token", { length: 64 }).notNull(),
    lastVisitAt: datetime("last_visit_at", { mode: "date", fsp: 3 }),
    nudgeText: varchar("nudge_text", { length: 255 }).notNull().default(""),
    nudgeVisitAt: datetime("nudge_visit_at", { mode: "date", fsp: 3 }),
    ipHash: varchar("ip_hash", { length: 64 }),
    createdAt: createdAt(),
    updatedAt: datetime("updated_at", { mode: "date", fsp: 3 }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("uq_cards_business_email").on(table.businessId, table.email),
    index("idx_cards_business_updated").on(table.businessId, table.updatedAt),
  ],
);

export const loyaltyStamps = mysqlTable(
  "loyalty_stamps",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    cardId: varchar("card_id", { length: 64 })
      .notNull()
      .references(() => loyaltyCards.id, { onDelete: "cascade" }),
    delta: int("delta").notNull(),
    reason: varchar("reason", { length: 32 }).$type<"visit" | "manual" | "redeem">().notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index("idx_stamps_card").on(table.cardId, table.createdAt),
    index("idx_stamps_business").on(table.businessId, table.createdAt),
  ],
);

export const loginCodes = mysqlTable(
  "login_codes",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 255 }).notNull(),
    codeHash: varchar("code_hash", { length: 64 }).notNull(),
    attempts: int("attempts").notNull().default(0),
    expiresAt: datetime("expires_at", { mode: "date", fsp: 3 }).notNull(),
    usedAt: datetime("used_at", { mode: "date", fsp: 3 }),
    createdAt: createdAt(),
  },
  (table) => [index("idx_codes_lookup").on(table.businessId, table.email, table.createdAt)],
);

export const walletRegistrations = mysqlTable(
  "wallet_registrations",
  {
    deviceLibraryId: varchar("device_library_id", { length: 128 }).notNull(),
    serial: varchar("serial", { length: 64 })
      .notNull()
      .references(() => loyaltyCards.id, { onDelete: "cascade" }),
    pushToken: varchar("push_token", { length: 255 }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.deviceLibraryId, table.serial] }),
    index("idx_wallet_reg_serial").on(table.serial),
  ],
);

export type Business = typeof businesses.$inferSelect;
export type LoyaltyCard = typeof loyaltyCards.$inferSelect;
