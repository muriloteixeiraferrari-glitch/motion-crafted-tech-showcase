<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Landing page animations use framer-motion (scroll-linked useScroll/useTransform); blob visuals are the CSS `blob` utility in src/styles.css — why: no image assets, smooth morphing.
- Storefront glass and card finishes use shared styles in src/styles.css with semantic color tokens — why: keep the subtle Apple-inspired treatment consistent without copying another brand.
- CableAd keeps scroll-linked approach motion clipped inside its rectangle and disables transforms for reduced motion; never render a page-wide floating cable.
- CableTour lives only on the product detail page, with lateral drag, horizontal wheel and keyboard/range navigation; its tested frame helper maps travel to catalog length then zooms out, and the straight cable is explicitly illustrative — why: keep the storefront simple without implying a screen-sized physical measurement.
- Product data lives in cable.ts and products.ts, merged by catalog.ts for storefront, bag and checkout; reservation helpers only serve historical reservations — why: one catalog without reopening pre-sales.
- The cable ad uses a stretched Link with purchase and manual photo-selector buttons layered above it; show cutouts from the owner's real photos, not invented connectors, while the detail route keeps sourced specs.
- Cable photos are shared in cable-photos.ts by the storefront and detail gallery; storefront selectors show ordinary photos only, never the tour — why: preserve a fixed ad footprint across selections.
- CablePhotoTransition shares manual sliding/fading photo transitions between galleries with reduced-motion support; glass controls use shared semantic CSS — why: keep both product views consistent without autoplay or layout shifts.

- Guest bags are stored in Lovable Cloud and scoped by a server-issued HttpOnly cookie; quote/order handlers check the same bag to avoid cross-visitor access.
- Shipping uses the linked Melhor Envio production connector and confirmed packed product measurements; never substitute AI, made-up rates, or free shipping.
- Mercado Pago callbacks use private per-reference credentials and ignore caller payment IDs; polling and hourly reconciliation remain. Approved BRL payments must match the stored reference and total; Pix/refund idempotency keys stay unchanged — why: prevent arbitrary payment lookups.
- Card payments (credit/debit) use a Checkout Pro preference per order (createCardCheckout), excluding boleto; confirmation reuses the same external_reference check, and back_urls accept only the store's own https hosts — why: no card data ever touches the app.
- If Mercado Pago fails to create the Pix, the static direct-key Pix with manual confirmation remains the fallback; a payment report is not bank confirmation.

- Brand renames change display names and metadata, not persisted catalog IDs or guest cookie names, to preserve existing bags and orders.
- Customer accounts use Cloud email/password with required email confirmation; profile/address live in `profiles` (owner-only RLS, created by signup trigger) — why: checkout prefill and order history.
- Orders link to the buyer via `orders.user_id` resolved server-side from the bearer token (`account.server.ts`); guest checkout stays allowed — why: never trust a client-sent user id.
- Coupons: one code per order (single `couponCode` string), validated and priced only on the server (`coupon.server.ts`), discount on products only, never shipping — why: clients cannot stack or forge discounts.
- AI recommendations and coupons require verified accounts; coupon history uses only account id, never submitted CPF; unpaid orders hold coupons 24 h and cancellation releases them — why: protect credits and buyer privacy; guest checkout without coupons stays allowed.
- Only paid orders enter Melhor Envio; buyer reports never submit shipping. The helper and atomic claim require paid status — why: prevent shipping unpaid orders.
- Store operations live in operations.functions.ts and /loja; every privileged function checks user_roles through the authenticated caller before importing an admin client — why: UI gates alone do not protect customer data.
- Cancellation requests verify the buyer account or private bag; cancellation and refund recording are explicit merchant actions, never bank or label operations — why: static Pix cannot prove or return funds.
- Shipping submissions atomically claim the order and retain unknown outcomes without retrying; tracking.server.ts uses bounded provider batches and the managed authenticated hourly route — why: prevent duplicate shipments and fabricated tracking.
- Order audit events are written by a database trigger with order updates — why: merchant and buyer actions retain a durable timeline.
- Merchant cancellation does not require a buyer request; archiving uses orders.archived_at with separate authenticated lists and restoration, permanent deletion only for already-archived orders by the admin (children removed first), never payment/shipping changes — why: clean test orders safely without losing history.

- Address lookups follow src/hooks/AGENTS.md — why: avoid stale results.

- WhatsApp keeps verified bag-bound consent, signed inbox, SAIR, approved templates and atomic sends; a paid-order trigger queues one thank-you with the saved quote — why: prevent forged consent, duplicate messages and lost payment notices.

- Storefront languages use translations.ts and LanguageProvider, with lang retained in router search for SSR and navigation. Translate display copy only, never catalog IDs, money, buyer data or payment payloads. Why: language changes must not affect purchases.
- The AI product finder (recommend.server.ts) uses the Gateway responses model with a strict JSON schema and keeps only real catalog IDs — why: never recommend invented products or prices.
- Hero text animates via CSS hero-rise, never framer initial opacity 0 — why: LCP paints from SSR.

- On the store's own Cloudflare (STOCK_SOURCE=store) stock lives in `store_stock` and schema goes in `cloudflare/database/`, applied to its own Supabase; Lovable keeps Excel — why: leave Lovable without breaking the live store.
- Excel ESTOQUE gates purchases; create_stock_order allocates stock atomically and holds payable orders until cancellation — why: prevent overselling.

- The bag previews real Melhor Envio freight from the CEP alone (quoteCarriers), storing nothing; orders still require a saved quote for the full address — why: show the cost before asking for personal data without letting an unbound price pay an order.
- Count badges sit beside, not inside, product-glass-control buttons — why: the glass control clips overflow.
