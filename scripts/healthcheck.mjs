/**
 * Controllo del container (HEALTHCHECK nel Dockerfile). Fallisce se il sito non risponde o se
 * manca una migrazione: così un deploy a metà non sostituisce la versione che funziona.
 * Un database irraggiungibile non basta: le pagine pubbliche devono restare online
 * (lo segnala /api/health, che risponde 503).
 */
const res = await fetch(`http://127.0.0.1:${process.env.PORT ?? 3000}/api/health`, { signal: AbortSignal.timeout(4000) }).catch(() => null);
const health = await res?.json().catch(() => null);
process.exit(health && health.migrations !== "pending" ? 0 : 1);
