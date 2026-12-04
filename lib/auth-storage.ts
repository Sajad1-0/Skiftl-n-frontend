const LEGACY_TOKEN_KEY = 'shiftkit_token';

export function clearLegacyToken(): void {
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch {
    // ignore
  }
}
