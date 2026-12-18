const INTERVAL_MS = 10 * 60 * 1000;

/** Avvia il lavoro periodico delle tessere Wallet (inviti a tornare). */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!process.env.DATABASE_URL) return;

  // Stripe: webhook e portale clienti si configurano da soli dalla chiave segreta.
  if (process.env.STRIPE_SECRET_KEY) {
    setTimeout(async () => {
      try {
        const { ensureStripeSetup } = await import("./lib/stripe-setup");
        const result = await ensureStripeSetup();
        if (result) console.log(`[stripe] configurazione ok (${result.mode}): webhook ${result.webhook}, portale ${result.portal}`);
      } catch (error) {
        console.error("[stripe] configurazione automatica fallita", error);
      }
    }, 5_000);
  }

  if (process.env.WALLET_SCHEDULER === "off") return;

  const { runLoyaltyScheduler } = await import("./lib/loyalty");
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const result = await runLoyaltyScheduler();
      if (result.nudges > 0) console.log("[wallet] scheduler", result);
    } catch (error) {
      console.error("[wallet] scheduler fallito", error);
    } finally {
      running = false;
    }
  };
  setTimeout(tick, 30_000);
  setInterval(tick, INTERVAL_MS).unref();
}
