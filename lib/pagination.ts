/** Points at the last row shown. Unlike a page number, it can't cause repeats or gaps when new rows arrive. */
export type Cursor = { createdAt: string; id: string };

/** The filter for everything older than the cursor, for use with `.or()`. */
export const olderThan = ({ createdAt, id }: Cursor) =>
  `created_at.lt.${createdAt},and(created_at.eq.${createdAt},id.lt.${id})`;

/** Expects one row more than `size`, which tells us whether there's another page. */
export function toPage<Row extends { id: string; created_at: string }>(rows: Row[], size: number) {
  const items = rows.slice(0, size);
  const last = items.at(-1);
  const nextCursor: Cursor | null = rows.length > size && last ? { createdAt: last.created_at, id: last.id } : null;
  return { items, nextCursor };
}
