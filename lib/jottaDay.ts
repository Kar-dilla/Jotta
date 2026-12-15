export function getJottaDayKey(now = new Date()): string {
  // 8:00 AM WAT = 07:00 UTC
  const shifted = new Date(now.getTime() - 7 * 60 * 60 * 1000);
  return shifted.toISOString().split('T')[0];
}
