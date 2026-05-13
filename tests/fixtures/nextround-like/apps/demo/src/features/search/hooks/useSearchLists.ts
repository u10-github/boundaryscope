export function useSearchLists() {
  const lists: string[] = [];
  const search = (q: string) => {
    lists.push(q);
  };
  return { lists, search };
}
