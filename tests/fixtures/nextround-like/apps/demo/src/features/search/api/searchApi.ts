declare const ky: { get: (url: string) => { json: () => Promise<unknown> } };

export function search(q: string) {
  return ky.get(`/api/search?q=${q}`).json();
}
