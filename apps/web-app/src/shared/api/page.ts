/** One page of a list, as Core Platform returns it. */
export interface Page<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly pageSize: number;
  readonly totalItems: number;
  readonly totalPages: number;
}

/** The most items that Core Platform returns at once. */
export const MAX_PAGE_SIZE = 100;

/** Loads a whole list. Only for short lists that the user picks from. */
export async function fetchAllPages<T>(
  fetchPage: (page: number) => Promise<Page<T>>,
): Promise<readonly T[]> {
  const first = await fetchPage(1);
  const items = [...first.items];
  for (let page = 2; page <= first.totalPages; page += 1) {
    items.push(...(await fetchPage(page)).items);
  }
  return items;
}
