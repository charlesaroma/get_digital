/* Where PesaPal sends the payer when they finish:
   /payment/return/vote/:slug or /payment/return/tickets/:slug ?OrderTrackingId=…&OrderMerchantReference=…
   Inside the site's pay window (an iframe), it tells the window (same origin only), which checks the
   order. In a full tab (the "open in a new tab" link), it goes on to the campaign or event page,
   which checks the order the same way. Either way the server asks PesaPal; nothing here is trusted. */
import { LoaderCircle } from "lucide-react";
import { useEffect } from "react";
import { Navigate, useParams, useSearchParams } from "react-router-dom";

import { PAYMENT_RETURN_MESSAGE } from "@/store/tanstackStore/queries/site";

const framed = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true; // a parent on another origin can't be read: still framed
  }
})();

export default function PaymentReturnPage({ section = "vote" }) {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const reference = params.get("OrderMerchantReference");

  useEffect(() => {
    if (framed) window.parent.postMessage({ type: PAYMENT_RETURN_MESSAGE, reference }, window.location.origin);
  }, [reference]);

  if (!framed) return <Navigate to={`/${section}/${encodeURIComponent(slug ?? "")}?${params}`} replace />;
  return (
    <main className="grid min-h-dvh place-items-center bg-surface p-6 text-center">
      <p role="status" className="flex items-center gap-3 text-small text-muted">
        <LoaderCircle aria-hidden="true" size={20} className="animate-spin text-gd-yellow-600" />
        Payment received. Finishing up…
      </p>
    </main>
  );
}
