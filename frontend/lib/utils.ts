export function mergeUniqueById<T extends { id: string }>(
  items: T[],
  incoming: T,
  maxLength = 100,
): T[] {
  if (items.some((i) => i.id === incoming.id)) return items;
  return [incoming, ...items].slice(0, maxLength);
}
