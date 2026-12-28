/** Esegue `task` su tutti gli elementi, al massimo `limit` alla volta. */
export async function eachLimit<T>(items: T[], limit: number, task: (item: T) => Promise<void>) {
  const queue = [...items];
  const worker = async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await task(item);
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

const chains = new Map<string, Promise<unknown>>();

/** Lavori con la stessa chiave uno dopo l'altro: un aggiornamento lento non sovrascrive quello più nuovo. */
export function inOrder<T>(key: string, task: () => Promise<T>): Promise<T> {
  const next = (chains.get(key) ?? Promise.resolve()).then(task, task);
  const settled = next.then(
    () => {},
    () => {},
  );
  chains.set(key, settled);
  settled.then(() => {
    if (chains.get(key) === settled) chains.delete(key);
  });
  return next;
}
