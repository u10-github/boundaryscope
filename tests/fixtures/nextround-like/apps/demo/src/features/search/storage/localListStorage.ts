export function getLists(): string[] {
  const raw = localStorage.getItem("searchLists");
  return raw ? JSON.parse(raw) : [];
}

export function saveLists(lists: string[]): void {
  localStorage.setItem("searchLists", JSON.stringify(lists));
}
