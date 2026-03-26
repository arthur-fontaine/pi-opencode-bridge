export async function parallel<T>(
  iterator: AsyncIterable<T>,
  concurrency: number,
  callback: (item: T) => Promise<void>,
): Promise<void> {
  const executing = new Set<Promise<void>>();

  for await (const item of iterator) {
    const p: Promise<void> = callback(item).then(() => { executing.delete(p) });
    executing.add(p);

    if (executing.size >= concurrency) {
      await Promise.race(executing);
    }
  }

  await Promise.all(executing);
}
