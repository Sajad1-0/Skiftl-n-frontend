/** Speglar backend `lib/premium/profile-caps.ts` — UI-only; backend enforce:ar. */
export const FREE_ACTIVE_PROFILE_CAP = 1;
export const PREMIUM_ACTIVE_PROFILE_CAP = 5;

export function activeProfileCap(isPremium: boolean): number {
  return isPremium ? PREMIUM_ACTIVE_PROFILE_CAP : FREE_ACTIVE_PROFILE_CAP;
}
