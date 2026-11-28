# Voting, tickets and payments

The vote and ticket flows follow the Artistry360 pattern: Google or Apple sign-in for the free vote, and one PesaPal order for anything paid (boost votes, VIP passes, tickets), with PesaPal's checkout page shown inside the site.

Dummy mode (`npm run dev:dummy`) runs everything without a backend. A demo voter signs in, and a pretend PesaPal approves after about 4 seconds. Two inputs are declined on purpose, so the failed screen can be tested: buying exactly **13 votes**, or a ticket buyer named **Fail**.

## Environment

| Variable | What it does |
| --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | Google Identity Services client ID. Shows "Continue with Google". |
| `VITE_APPLE_SERVICES_ID` | Apple Services ID. Shows "Continue with Apple". |

A provider appears only when its ID is set. Register `https://<site>/payment/return/vote/<slug>` and `https://<site>/payment/return/tickets/<slug>` as PesaPal callback URLs (by pattern, or set per order on the server).

## Voters (members)

Voter requests send `Authorization: Bearer <accessToken>` and `X-Device-Id` (a random UUID kept in `localStorage` under `gd-device`). The session is kept in `localStorage` under `gd-member`.

| Endpoint | Body | Returns |
| --- | --- | --- |
| `POST auth/google` | `{ idToken }` | `{ member, accessToken }` |
| `POST auth/apple` | `{ idToken, name? }` | `{ member, accessToken }` |
| `POST polls/:id/votes` | `{ pollId, categoryId, nomineeId }` | `{ nomineeId, added, votes, nextFreeVoteAt }` |
| `GET polls/:id/me` | | `{ freeVotes: { [categoryId]: iso \| null }, vip: VipPass \| null }` |
| `PUT polls/:id/vip/nominee` | `{ nomineeId }` | `VipPass` |

Free vote rules (server): one per voter **and** per device, per category, per Kampala day (or per campaign when `freeVotes.period` is `"campaign"`). Errors carry `{ code, message }`:
- `401 sign_in`
- `409 not_open`
- `429 free_vote_used`

## Payments (PesaPal)

| Endpoint | Body | Returns |
| --- | --- | --- |
| `GET payments/charges` | | `{ pesapalPercent, maintenancePercent }` |
| `POST payments/orders` | see below | `{ reference, redirectUrl }` |
| `GET payments/orders/:reference` | | `PaymentOrder` |

The `payments/orders` body is one of three shapes:

```ts
{ kind: "votes"; pollId; nomineeId; votes }
{ kind: "vip"; pollId; nomineeId; packageId }            // member realm required
{ kind: "ticket"; eventId; items: [{ ticketTypeId, quantity }]; buyer: { name, email, phone }; consent }
```

`PaymentOrder` has these fields:
- `reference`
- `status`: `pending | completed | failed | reversed`
- `kind`, `amountUGX`, `chargesUGX`, `votes?`, `ticketCode?` (VIP)
- `tickets?`: `[{ code, ticketTypeId, checkedInAt }]`
- `buyerName?`, `email?`, `paidAt?`, `failReason?`

The server sets every price. The total is `ceil((price + round(price × maintenance%)) / (1 − pesapal%))`, as in `src/utils/charges.js`. Votes, passes and tickets are added **only** when PesaPal's IPN confirms the payment. Nothing in the return URL is trusted.

Free ticket orders still go to `POST ticket-orders` and are confirmed straight away.

### How the site learns the outcome

1. The pay step loads `redirectUrl` in an iframe.
2. PesaPal returns to `/payment/return/{vote|tickets}/:slug?OrderMerchantReference=…`. Inside the frame, that page posts `{ type: "gd:payment-return", reference }` to the parent window.
3. The pay step also polls `GET payments/orders/:reference` every 3 s, for up to 10 minutes.
4. If the payer used "Open in a new tab", the return page redirects to the campaign or event page. That page checks the same order and shows the result.

## Page transition

`src/components/motion/PageTransition.jsx` wraps the site outlet:
- A yellow scan line sweeps across the top.
- The old page fades and blurs out, then the new page rises in.
- The page scrolls to the top between the two.
- Only a path change animates, not a query or hash change.
- With reduced motion it's a plain fade.
