const hkd = new Intl.NumberFormat("en-HK", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatHKD(amount: number): string {
  return `HK$${hkd.format(Math.abs(amount) < 0.005 ? 0 : amount)}`;
}
