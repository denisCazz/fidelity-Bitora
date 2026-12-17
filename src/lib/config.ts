export function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}
