/* Payment Charges */
// The charges added on top of every price, the same sum the server does: platform maintenance,
// then PesaPal's fee on the whole amount it collects, rounded up to whole UGX. The server's
// figure is the one charged; this shows it before checkout.

export const DEFAULT_RATES = { pesapalPercent: 3.5, maintenancePercent: 5 };

/** What the added amount is called on every screen. */
export const FEE_LABEL = "Service & payment fee";
/** The short heads-up next to a price, before the final summary. */
export const FEE_NOTE = "plus service & payment fee";

export function chargesFor(priceUGX, { pesapalPercent, maintenancePercent } = DEFAULT_RATES) {
  if (!priceUGX) return { priceUGX: 0, chargesUGX: 0, totalUGX: 0 };
  const maintenanceUGX = Math.round((priceUGX * maintenancePercent) / 100);
  const totalUGX = Math.ceil((priceUGX + maintenanceUGX) / (1 - pesapalPercent / 100));
  return { priceUGX, chargesUGX: totalUGX - priceUGX, totalUGX };
}

/**
 * About what MTN or Airtel may take from the payer's wallet on top of the total, as their own
 * transaction fee. An estimate, not a tariff: about 1%, rounded up to the next UGX 100, at least UGX 500.
 */
export const networkFeeAllowance = (totalUGX) => Math.max(500, Math.ceil((totalUGX * 1) / 100 / 100) * 100);

/** "UGX 30,000" */
export const ugx = (n) => `UGX ${Math.round(Number(n) || 0).toLocaleString("en-GB")}`;
