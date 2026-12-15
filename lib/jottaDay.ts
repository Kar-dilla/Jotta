export function getJottaDayKey(now = new Date()): string {
  // 8:00 AM WAT = 07:00 UTC
  const shifted = new Date(now.getTime() - 7 * 60 * 60 * 1000);
  return shifted.toISOString().split('T')[0];
}

export function getNextJottaResetIso(now = new Date()): string {
  const nextReset = new Date(now);
  nextReset.setUTCHours(7, 0, 0, 0);
  if (now.getTime() >= nextReset.getTime()) {
    nextReset.setUTCDate(nextReset.getUTCDate() + 1);
  }
  return nextReset.toISOString();
}
