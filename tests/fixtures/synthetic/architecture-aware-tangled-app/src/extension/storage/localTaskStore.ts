export function getFromLocalStore(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function saveToLocalStore(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    console.warn("storage quota exceeded");
  }
}

export function removeFromLocalStore(key: string): void {
  localStorage.removeItem(key);
}
