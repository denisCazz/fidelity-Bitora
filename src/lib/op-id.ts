/** Oltre questo tempo un nuovo tocco è una nuova operazione, non un altro tentativo. */
const RETRY_WINDOW_MS = 2 * 60 * 1000;

/**
 * Codici delle operazioni di cassa. Se la risposta si perde per strada, chi riprova manda lo
 * stesso codice e il server non aggiunge un secondo timbro.
 */
export function createOpIds() {
  let pending: { target: string; id: string; at: number } | null = null;
  return {
    get(target: string, now = Date.now()) {
      if (!pending || pending.target !== target || now - pending.at > RETRY_WINDOW_MS) {
        pending = { target, id: crypto.randomUUID(), at: now };
      }
      return pending.id;
    },
    /** Il server ha risposto (o si cambia cliente): la prossima operazione è nuova. */
    clear() {
      pending = null;
    },
  };
}
