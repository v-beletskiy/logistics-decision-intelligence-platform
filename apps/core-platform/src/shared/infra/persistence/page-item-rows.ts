/**
 * Page queries start from the total, so an empty page still returns one row.
 * That row has the total but no item, and this leaves it out.
 */
export function pageItemRows<TRow extends { readonly id: string | null }>(
  rows: readonly TRow[],
): readonly (TRow & { readonly id: string })[] {
  return rows.filter(
    (row): row is TRow & { readonly id: string } => row.id !== null,
  );
}
