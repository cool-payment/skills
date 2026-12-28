# Choose the integration path

Pick the smallest thing that does the job. Less custom code means fewer ways to lose a payment.

## Decision order

Ask these in order and stop at the first yes.

1. **Is the shop on WooCommerce, WHMCS, PrestaShop, or OpenCart?**
   Use the official plugin. No code. Install steps: `docs/plugins.md`. Your job is to help install, enter the keys,
   set the callback URL the plugin shows, and run one sandbox payment.
2. **Does the user only need to be paid, with no website to change?** (selling through chat or social media,
   invoices, donations)
   A payment link. It can be made in the Dashboard with no code, or by `POST /v1/payment-links`: `docs/payment-link.md`.
3. **Is it a website where CoolPay may show the method list and the payment screen?**
   Popup checkout. The server creates a checkout session, the browser opens `CoolPay.pay(token)`. Least code for a
   custom shop, and new payment methods appear without a code change: `popup-checkout.md`.
4. **Does the customer open the shop inside another app's browser (chat or social media apps), or is JavaScript
   not an option (an invoice e-mail, a server-rendered flow)?**
   The same checkout session, but redirect to its `checkout_url` instead of opening the popup: `popup-checkout.md`,
   section "Without the popup".
5. **Must the payment be shown inside the user's own screen?** (mobile app, cashier system, kiosk, a fully custom
   checkout)
   Bills from the server: `POST /v1/transactions`, then show the VA number or draw the QR yourself: `direct-api.md`.
6. **Should one VA number accept many payments of any amount?** (dues, top up, instalments)
   Open VA: `direct-api.md`, section "Open VA", and `docs/open-payment.md`.
7. **Should an AI assistant create links or look up payments in a conversation?**
   The MCP server, sandbox only for now: `mcp.md`. It does not replace the callback for marking orders paid.

When two paths fit, prefer the earlier one in this list and say why in one sentence.

## What each path can and cannot do

| | Plugin | Payment link | Popup or pay page | Bills from the server |
| --- | --- | --- | --- | --- |
| Code to write | None | None, or one request | Server route, button, callback | Server route, own payment screen, callback |
| Who shows the methods | CoolPay | CoolPay | CoolPay | You |
| Order details shown to the customer | From the store | Title and amount | Items, shipping, tax, discount | Whatever you draw |
| Callback needed to mark paid | Handled by the plugin | Yes, if a system must react | Yes | Yes |

Which methods a path offers is decided by the account and by CoolPay, not by this skill. Read it from
`GET /v1/payment-methods` (`docs/api-payment-methods.md`). `POST /v1/transactions` creates QRIS, virtual account,
and retail outlet bills. Fees per method and amount come from `GET /v1/payment-methods/fees`
(`docs/api-fee-calculator.md`). Never hardcode a fee or a method list.

## Libraries

| Stack | Use | Notes |
| --- | --- | --- |
| Node.js, TypeScript, Next.js, Express, NestJS, Bun, Deno | `npm install @cool-payment/node` | No runtime dependency. Has `checkoutSessions.forOrder` for one session per order and `CoolPay.webhooks.constructEvent` for callbacks |
| PHP without a framework, CodeIgniter, Symfony, any PHP 7.4+ | `composer require cool-payment/coolpay-php` | Also loadable without Composer through its `init.php` |
| Laravel 12 | `composer require cool-payment/coolpay-laravel` | Config file, callback route, and an artisan check command |
| Python, Go, Java, Kotlin, Ruby, .NET, Rust, anything else | Plain HTTPS | Follow `direct-api.md` or `popup-checkout.md` and the contract |

After installing a library, read its README from the installed package. It is written for that exact version, and
its function names win over anything in this skill.

Do not wrap an official library in another abstraction layer "for flexibility". Call it from the place the project
already keeps its payment or order code.

## Questions worth asking the user

Ask only when the project does not answer it:

- Where do customers pay from: a website, a mobile app, a chat conversation, a cashier?
- Is there an order record already, and what is its reference (order number)?
- Where is the server deployed, and does it have a public HTTPS address for the callback?
- One store per CoolPay account? An account has one callback URL. Several systems on one account need
  `callback_url` per bill or separate accounts (`docs/callback.md`, section "Atur dan uji").
