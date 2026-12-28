import { boolean, customType, date, datetime, index, int, json, mysqlTable, primaryKey, uniqueIndex, varchar } from "drizzle-orm/mysql-core";
import type { CardDesign } from "@/lib/card-design";
import type { BusinessLegal } from "@/lib/legal";

const mediumBlob = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "mediumblob",
});

const createdAt = () => datetime("created_at", { mode: "date", fsp: 3 }).notNull().$defaultFn(() => new Date());
const updatedAt = () => datetime("updated_at", { mode: "date", fsp: 3 }).notNull().$defaultFn(() => new Date());

export type Role = "owner" | "staff";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled" | "free";

export const users = mysqlTable(
  "users",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    termsAcceptedAt: datetime("terms_accepted_at", { mode: "date", fsp: 3 }),
    termsVersion: varchar("terms_version", { length: 16 }),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("uq_users_email").on(table.email)],
);

export const businesses = mysqlTable(
  "businesses",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    slug: varchar("slug", { length: 80 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    status: varchar("status", { length: 16 }).$type<"draft" | "published">().notNull().default("draft"),
    publishedAt: datetime("published_at", { mode: "date", fsp: 3 }),
    design: json("design").$type<CardDesign>().notNull(),
    logo: mediumBlob("logo"),
    logoMime: varchar("logo_mime", { length: 32 }),
    news: varchar("news", { length: 255 }).notNull().default(""),
    newsAt: datetime("news_at", { mode: "date", fsp: 3 }),
    subscriptionStatus: varchar("subscription_status", { length: 16 }).$type<SubscriptionStatus>().notNull().default("trialing"),
    trialEndsAt: datetime("trial_ends_at", { mode: "date", fsp: 3 }),
    currentPeriodEnd: datetime("current_period_end", { mode: "date", fsp: 3 }),
    stripeCustomerId: varchar("stripe_customer_id", { length: 64 }),
    stripeSubscriptionId: varchar("stripe_subscription_id", { length: 64 }),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    /** Prezzo mensile bloccato (negozi registrati prima di un aumento). */
    priceLockedCents: int("price_locked_cents"),
    /** Importo e periodicità dell'abbonamento Stripe attivo. */
    planAmount: int("plan_amount"),
    planInterval: varchar("plan_interval", { length: 8 }).$type<"month" | "year">(),
    legal: json("legal").$type<BusinessLegal>(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("uq_businesses_slug").on(table.slug)],
);

export const businessMembers = mysqlTable(
  "business_members",
  {
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 16 }).$type<Role>().notNull(),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.businessId, table.userId] }), index("idx_members_user").on(table.userId)],
);

export const businessInvites = mysqlTable(
  "business_invites",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 255 }).notNull(),
    role: varchar("role", { length: 16 }).$type<Role>().notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    invitedBy: varchar("invited_by", { length: 64 }),
    expiresAt: datetime("expires_at", { mode: "date", fsp: 3 }).notNull(),
    acceptedAt: datetime("accepted_at", { mode: "date", fsp: 3 }),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("uq_invites_token").on(table.tokenHash), index("idx_invites_business").on(table.businessId, table.createdAt)],
);

export const customers = mysqlTable(
  "customers",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    firstName: varchar("first_name", { length: 120 }).notNull(),
    lastName: varchar("last_name", { length: 120 }).notNull(),
    phone: varchar("phone", { length: 64 }).notNull().default(""),
    birthday: date("birthday", { mode: "string" }),
    ipHash: varchar("ip_hash", { length: 64 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("uq_customers_email").on(table.email)],
);

export const loyaltyCards = mysqlTable(
  "loyalty_cards",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    customerId: varchar("customer_id", { length: 64 })
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    stamps: int("stamps").notNull().default(0),
    rewardsRedeemed: int("rewards_redeemed").notNull().default(0),
    authToken: varchar("auth_token", { length: 64 }).notNull(),
    lastVisitAt: datetime("last_visit_at", { mode: "date", fsp: 3 }),
    nudgeText: varchar("nudge_text", { length: 255 }).notNull().default(""),
    nudgeVisitAt: datetime("nudge_visit_at", { mode: "date", fsp: 3 }),
    /** Anno dell'ultimo augurio di compleanno inviato (uno all'anno). */
    birthdayYear: int("birthday_year"),
    consentAt: datetime("consent_at", { mode: "date", fsp: 3 }).notNull().$defaultFn(() => new Date()),
    /** Consenso facoltativo a novità e promozioni del negozio (messaggi a tutti, inviti a tornare). */
    marketingConsentAt: datetime("marketing_consent_at", { mode: "date", fsp: 3 }),
    /** Tessera creata su Google Wallet (va aggiornata anche lì). */
    googleWalletAt: datetime("google_wallet_at", { mode: "date", fsp: 3 }),
    /** Google conferma che il cliente l'ha davvero salvata; torna vuoto se la toglie. */
    googleSavedAt: datetime("google_saved_at", { mode: "date", fsp: 3 }),
    /** newsAt dell'ultimo messaggio del negozio consegnato a questa tessera su Google Wallet. */
    newsSentAt: datetime("news_sent_at", { mode: "date", fsp: 3 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("uq_cards_business_customer").on(table.businessId, table.customerId),
    index("idx_cards_customer").on(table.customerId),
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
    reason: varchar("reason", { length: 32 }).$type<"visit" | "manual" | "redeem" | "birthday">().notNull(),
    userId: varchar("user_id", { length: 64 }).references(() => users.id, { onDelete: "set null" }),
    /** Codice scelto dalla cassa: la stessa richiesta ripetuta vale una volta sola. */
    opId: varchar("op_id", { length: 64 }),
    /** Timbro tolto subito dopo: non conta come visita. */
    undoneAt: datetime("undone_at", { mode: "date", fsp: 3 }),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("uq_stamps_op").on(table.cardId, table.opId),
    index("idx_stamps_card").on(table.cardId, table.createdAt),
    index("idx_stamps_business").on(table.businessId, table.createdAt),
  ],
);

export const loginCodes = mysqlTable(
  "login_codes",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    codeHash: varchar("code_hash", { length: 64 }).notNull(),
    attempts: int("attempts").notNull().default(0),
    expiresAt: datetime("expires_at", { mode: "date", fsp: 3 }).notNull(),
    usedAt: datetime("used_at", { mode: "date", fsp: 3 }),
    createdAt: createdAt(),
  },
  (table) => [index("idx_codes_lookup").on(table.email, table.createdAt)],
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

/** Email di servizio già mandate ai titolari: una per tipo e scadenza (`refAt`). */
export const businessNotices = mysqlTable(
  "business_notices",
  {
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    kind: varchar("kind", { length: 32 }).notNull(),
    refAt: datetime("ref_at", { mode: "date", fsp: 3 }).notNull(),
    sentAt: datetime("sent_at", { mode: "date", fsp: 3 }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [primaryKey({ columns: [table.businessId, table.kind, table.refAt] })],
);

export const platformSettings = mysqlTable("platform_settings", {
  name: varchar("name", { length: 64 }).primaryKey(),
  value: varchar("value", { length: 4000 }).notNull(),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 3 }).notNull().$defaultFn(() => new Date()),
});

export type Business = typeof businesses.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type LoyaltyCard = typeof loyaltyCards.$inferSelect;
/** Tessera con i dati del cliente (nome sul pass, elenco clienti del negozio). */
export type CardWithCustomer = LoyaltyCard & {
  customer: Pick<Customer, "id" | "email" | "firstName" | "lastName" | "phone" | "birthday">;
};
