---
created: 2026-12-01
updated: 2026-11-30
tags: [ui-reference, ecommerce, storefront, product-page, cart, checkout, admin, b2b, stripe]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "25 e-commerce references with images and written specs (Spree, Saleor, Medusa B2B, Your Next Store, Aimeos, Bagisto, EverShop, PrestaShop, Stripe Checkout samples, Sanity + Shopify, UnoPim, Shopware, Flutter shop UI), covering storefront homes, product pages, variant pickers, carts, checkout, quotes and approvals, POS, and store admin screens, with hex palettes, legal price-display notes (UK/US/EU) and React/Tailwind and SwiftUI rebuild hints."
use-when: ["designing an online shop, merch store or digital-product store", "building a product page with variants, a cart drawer or a checkout flow", "choosing between a hosted checkout (Stripe Checkout, Shopify) and a custom one", "designing a B2B ordering flow (bulk variants, quotes, approvals)", "laying out a store admin: orders, products, catalogue, dashboard", "checking price-display and fee rules before launch"]
stack: [html, css, tailwind, react, nextjs, swiftui, stripe, shopify, medusa, saleor]
level: intermediate
verified: 2026-12-01
---

# E-commerce Storefront, Product Page and Checkout UI References

Screens from open-source commerce platforms and official payment samples, each with a written spec. Commerce UI has the most-tested conventions on the web: product left / buy box right, a cart that summarises before it asks, a checkout with as few fields as possible, and an order summary that never hides a fee. Users punish novelty here, so the references below are about executing the conventions well. Payment back ends are in [[Payments Backend Deep Dive - Stripe Paddle and Polar]]; provider fees in [[Payment Providers Compared - Fees Table]]. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **Product page = gallery left (≈55 %), buy box right (≈45 %)**: title, price (with old price and % off only when the discount is real), stock line, variant swatches/pills, quantity stepper, one dark primary "Add to cart", then description and properties (Spree, Saleor, Medusa).
> - **Cart = line items left, sticky summary right** (subtotal, shipping, taxes, total, one primary Checkout button); secondary actions (quote, export, empty) as outlined buttons below (Medusa B2B).
> - **Checkout:** use a hosted checkout (Stripe Checkout, Shopify, Polar, Paddle) unless you have a strong reason; it gives wallets, 3-D Secure, tax and localisation. Its layout is the reference: **order summary left, payment form right**, "TEST MODE" badge in test, "Powered by" + Terms/Privacy at the bottom.
> - **Neutral storefront palettes** (white `#FFFFFF`, warm greys `#F5F5F5`/`#E8E3DB`, near-black `#111` buttons) let product photos carry colour; one accent for sale badges.
> - **B2B adds a variant matrix** (SKU rows × quantity inputs), quotes, approvals and spending limits (Medusa B2B).
> - **Show the full price up front.** Hidden mandatory fees are illegal or restricted in the UK (DMCC Act), US (FTC fees rule, for tickets and lodging) and EU (price-indication and unfair-practices rules); see the legal table below.

## Use this note when
- You are designing a storefront (physical goods, merch, digital downloads, game items on the web), a cart or a checkout.
- You need concrete references for a product page, variant picker, cart, B2B order flow, POS screen or store admin.
- You must decide hosted vs custom checkout.
- Read instead: [[Monetisation and Payments]] and [[Payments Backend Deep Dive - Stripe Paddle and Polar]] for payment plumbing; [[Discord Economy, Shop and Minigames System Build]] and [[Game Menus Shops and Inventory References]] for in-game or in-Discord shops (virtual currency); [[Roblox UI References]] for Roblox shops; [[Sleek Landing Page and Marketing Site References]] for SaaS pricing pages; [[Forms and Validation UX]] for address and payment fields.

Images are from each project's own GitHub README, repo media or official site and were checked to load on 2026-12-01. Two Stripe samples are animated GIFs (the spec describes the merchant page and the Stripe Checkout frames). Hex values were measured from each image (6-colour quantise); by-eye accents are "(est.)". Product photos belong to their owners; the specs describe the store UI.

## Storefront home and product listing

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-01-spree-storefront-home-with-centred-hero-three-butt.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/spree/spree/HEAD/docs/images/readme/storefront-home.webp -->

> [!example]- Spec: Spree Storefront — minimal home
> **What:** Spree's Next.js storefront home (demo store selling kitchen appliances).
> **Layout:** Header: centred logo, right cluster (country/currency select "🇺🇸 US | USD ▾", search, account, cart with count badge). Hero: centred H1 "Spree Storefront", 3-line description, three buttons (filled black "Shop All", outlined "Fork on GitHub", outlined "Quickstart Guide →"). Divider. "Featured Products" heading + "View all →" link, a row of 4 product cards (square photo on light grey, name 2 lines, price bold) with a round › scroll button.
> **Palette:** `#FFFFFF` page, `#E8E3DB` warm photo backgrounds (measured), `#84807B` secondary text, `#111111` (est.) primary button and text.
> **Type:** Geometric sans; H1 36 px bold; product names 13 px; prices 14 px semibold.
> **Components:** Country/currency switcher in the header, featured carousel with scroll button, cart badge.
> **Why it works:** Currency and country are visible before browsing, so prices are never a surprise; warm-grey photo wells make mixed product shots look like one catalogue.
> **Rebuild:** Header `grid grid-cols-3 items-center`; product photo `aspect-square bg-[#F2EFEA] object-contain p-4`; row `flex snap-x overflow-x-auto gap-4`.

Source: [GitHub: spree/spree](https://github.com/spree/spree)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-02-your-next-store-home-with-large-hero-banner-of-bag.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/yournextstore/yournextstore/HEAD/public/screenshot.png -->

> [!example]- Spec: Your Next Store — editorial hero
> **What:** Your Next Store (Next.js + Stripe template) home in a tablet frame.
> **Layout:** Header: "Your Next Store" wordmark, category links (Accessories, Apparel, Shoes), search field with icon, account and cart icons. Large rounded hero (≈60 % viewport height) with a soft beige photo of a bag and sneakers; left-aligned headline "Launch your store in minutes.", sub "Stripe-native. Built for the agentic future.", small black "Try it today" button. "Sort products ▾" select right-aligned above a 3-column grid of product photos with heart icons.
> **Palette:** `#EDEAE8`/`#F5F5F5` beige-greys (measured), `#FFFFFF`, `#686961` text-2, `#111111` button.
> **Type:** 24 px bold headline, 13 px body.
> **Components:** Rounded hero card, wishlist hearts on cards, sort select.
> **Why it works:** One calm lifestyle photo and short copy; the grid starts above the fold on a laptop.
> **Rebuild:** Hero `rounded-2xl bg-[#EDEAE8] aspect-[16/7] relative overflow-hidden` with `next/image fill priority`; grid `grid-cols-2 md:grid-cols-3 gap-4`.

Source: [GitHub: yournextstore/yournextstore](https://github.com/yournextstore/yournextstore)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-03-aimeos-fashion-storefront-with-dark-photo-hero-and.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://aimeos.org/media/aimeos-frontend.jpg -->

> [!example]- Spec: Aimeos — fashion storefront hero + category tiles
> **What:** Aimeos (Laravel e-commerce) demo storefront.
> **Layout:** Transparent header over a full-bleed dark photo: "aimeos" logo, nav (Best sellers, New arrivals, Hot deals), search, account, basket with an orange count dot. Hero copy left in condensed caps: "LARGE selection / of TOP sellers / BEST prices guaranteed", outlined "Take a look" button; round ← → carousel arrows bottom-right. Three category tiles below: photo + uppercase title + small promo line (ACCESSORIES 25% on glasses, WOMEN'S CLOTHING New Collections, CASUAL TRENDS 40% off the best brands).
> **Palette:** `#181616`/`#3E3739` photo darks (measured), `#D5D4D5` light tiles, white text, orange `#F5A623` (est.) basket dot.
> **Type:** Condensed sans caps (Oswald-like) 28 px; tiles 14 px bold caps.
> **Components:** Over-photo header, outlined CTA, carousel arrows, category tiles with promo lines.
> **Why it works:** Category tiles give three clear next steps right under the hero; promo lines make tiles worth clicking.
> **Rebuild:** Header `absolute inset-x-0 top-0 text-white`; add a `bg-gradient-to-b from-black/50` so the header stays readable on any slide; carousel must pause on hover/focus and have visible controls (WCAG 2.2.2).

Source: [GitHub: aimeos/aimeos-laravel](https://github.com/aimeos/aimeos-laravel)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-04-saleor-storefront-collage-product-grid-with-sale-b.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/a8e37c20-35c8-42e0-a9c5-5c0b6097b921 -->

> [!example]- Spec: Saleor storefront — grid, PDP and checkout in one collage
> **What:** Saleor's Next.js storefront: mobile product grid, desktop product page and the checkout summary panel.
> **Layout:** (1) Mobile grid: logo, account/cart, Filters and Sort buttons, 2-column cards with red "Sale" badge, colour dots, price with struck-through old price. (2) Product page: breadcrumb, category label + red "Sale" chip, H1 "Battle-tested at brands like Lush", Color swatches (circles, each with a "−40%" tag), format pills (DVD, iTunes selected in black, MP3) each with a discount tag, price "$7.00 ~~$10.00~~ −30%", full-width black "Add to bag", trust row (Secure checkout, Free delivery). (3) Checkout card: "Step 1 of 3", collapsible order summary with item thumbnails and quantity badges, discount-code field + Apply, Subtotal/Shipping/Total, trust tiles, "Continue to shipping ›".
> **Palette:** `#FAF9F5`/`#F2F1EF` warm off-white (measured), `#8E98AB` muted blue-grey, `#111111` buttons, red `#E5484D` (est.) sale badges.
> **Type:** Inter-like; H1 28 px bold; prices 22 px bold.
> **Components:** Discount tags on each variant, step indicator, collapsible summary, trust badges.
> **Why it works:** Showing the discount per variant answers "which option is on sale?" without trial and error; the summary stays visible at every checkout step.
> **Rebuild:** Variant pill `aria-pressed`, with `<span class="sr-only">40% off</span>`; checkout steps as an ordered list with `aria-current="step"`.

Source: [GitHub: saleor/storefront](https://github.com/saleor/storefront)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-05-bagisto-mobile-shop-app-home-with-categories-produ.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/bagisto/temp-media/master/open-source-ecommerce-mobile.png -->

> [!example]- Spec: Bagisto — mobile shop app (home, product, cart)
> **What:** Bagisto Laravel mobile app: three phone screens.
> **Layout:** (1) Home: menu, "Bagisto Laravel App", search/compare/cart icons; round category avatars (Women, Men, Kids, Electronics, Home); a promo banner "UPTO 25% OFF On Summer Collection" with dots; "New Products" 2-up cards with "New"/"Sale" labels and hearts. (2) Product: back/share/cart, large photo with "New" chip and heart, title, price "$107.99 ~~$187.99~~" with a green "50% OFF" tag, "4.5 ★ 20 Reviews · ADD YOUR REVIEW", "IN STOCK – Only 12 Left", Wishlist/Compare/Share row, quantity stepper, outlined "ADD TO CART". (3) Cart: line items (photo, name, stepper, subtotal with old price, Move to Wishlist / Remove), coupon field + black APPLY, Continue shopping / Empty / Update buttons, sticky footer "Amt. to be paid $75.69" + black "PROCEED".
> **Palette:** `#FFFFFF`, `#E8EAEB`/`#F3F0FA` light tints, `#A3927D` photo tones, black `#000000` buttons, green `#2E9E5B` (est.) discount tag, red heart.
> **Type:** Roboto; product title 15 px; price 18 px bold.
> **Components:** Category avatars, low-stock line, sticky total + proceed bar, coupon field.
> **Why it works:** The sticky "Amt. to be paid" bar keeps the total and the next step on screen while editing the cart.
> **Rebuild:** Flutter `bottomNavigationBar: SafeArea(child: Row(children: [Text(total), FilledButton(...)]))`; "Only 12 left" only when true (fake scarcity is a dark pattern and illegal in some markets).

Source: [GitHub: bagisto/bagisto](https://github.com/bagisto/bagisto)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-06-flutter-shop-ui-kit-product-detail-home-with-categ.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/abuanwar072/E-commerce-Complete-Flutter-UI/HEAD/readme%20image/Device_frame.png -->

> [!example]- Spec: Shoplon (Flutter UI kit) — mobile shop screens
> **What:** "Shoplon" e-commerce Flutter UI kit: product detail, home, onboarding.
> **Layout:** (1) Product: back + bookmark, rounded photo with page dots, brand label "LIPSY LONDON", title "Sleeveless Ruffle", green "Available in stock" chip, "★ 4.6 (126 Reviews)", Product info paragraph; bottom bar: violet price block "$140 Unit price" joined to "Buy Now". (2) Home: "Shoplon" title, chat and bell icons, dark promo banner "New items with Free shipping / Shop now", Categories chips (All categories selected in violet, On Sale, Man's…), Popular products cards with discount tags and struck prices; tab bar (Shop, Discover, Bookmark, Bag, Profile). (3) Onboarding: line illustration, "Fast & secure payment", sub, progress dots, round violet → button, "Skip".
> **Palette:** `#FFFFFF`, `#020203` frame, violet `#7B61FF` (est.) accent, `#7E777F` text-2, green `#2ED573` (est.) stock chip.
> **Type:** Plus Jakarta-like 14–16 px; title 20 px semibold.
> **Components:** Price + Buy Now combined bottom bar, category chips, onboarding dots.
> **Why it works:** Joining price and Buy Now in one bar ties the decision to the cost.
> **Rebuild:** SwiftUI `.safeAreaInset(edge: .bottom) { HStack(spacing: 0) { priceBlock; Button("Buy Now") } }`; Compose `BottomAppBar`.

Source: [GitHub: abuanwar072/E-commerce-Complete-Flutter-UI](https://github.com/abuanwar072/E-commerce-Complete-Flutter-UI)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-07-spree-cross-border-cards-showing-different-custome.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/spree/spree/HEAD/docs/images/readme/cross-border-multi-region.webp -->

> [!example]- Spec: Spree — multi-region order cards
> **What:** Illustration of three customers in different regions, each with currency and country.
> **Layout:** Three overlapping cards (middle one raised): avatar + name + email; "CURRENCY: € / $" and "COUNTRY:" flag chips; two order lines each with photo, brand in caps (GREENGROVE, SERENE, ECHO…), product name in grey, "1x $420.00".
> **Palette:** `#EAEAEA`/`#F6F6F6` greys, `#BDB3AA` warm photo tones, black text.
> **Type:** 13 px caps brand, 18 px price.
> **Components:** Currency and country chips per customer.
> **Why it works:** Shows the rule for cross-border stores: currency and country belong to the customer session and must show on every price and order.
> **Rebuild:** Store `{country, currency}` in the cart; format with `Intl.NumberFormat(locale, {style: "currency", currency})`; never convert silently at checkout.

Source: [GitHub: spree/spree](https://github.com/spree/spree)

## Product pages and variant pickers

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-08-spree-product-page-for-an-espresso-machine-with-co.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/spree/spree/HEAD/docs/images/readme/storefront-product.webp -->

> [!example]- Spec: Spree — product detail page
> **What:** Product page "Semi-Automatic Espresso Machine".
> **Layout:** Breadcrumb (Home › Kitchen › Coffee Machines › item). Left: square photo on warm grey with a "🔍 Click to zoom" pill, three thumbnails below (selected one outlined). Right buy box: H1 two lines, price "$549.99" 24 px bold, green "✓ In Stock", "Color" label with the chosen value "Stainless Steel" right-aligned, two square swatches (selected outlined), quantity stepper (− 1 +), black "🛒 Add to Cart". Divider, "Description" paragraph, "Properties" key–value list (Wattage 1350W, Voltage 220-240V, Warranty 2 Years).
> **Palette:** `#FFFFFF`, `#D6D0C8` photo well, `#918C83` muted text, `#111111` CTA, green `#16A34A` (est.) stock.
> **Type:** H1 22 px semibold; labels 12 px; properties 12 px two-column.
> **Components:** Zoom affordance, thumbnails, swatch with selected value echoed in the label, stepper, spec table.
> **Why it works:** The selected colour is echoed as text ("Stainless Steel"), so swatches don't rely on colour perception.
> **Rebuild:** Swatches as a `radiogroup` (`role="radio" aria-checked`), label text updates on change; gallery thumbnails as buttons with `aria-label="Image 2 of 3"`.

Source: [GitHub: spree/spree](https://github.com/spree/spree)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-09-medusa-b2b-product-page-with-sku-variant-table-and.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/2cd8a3ff-5999-49af-890a-4bac7b6f2f15 -->

> [!example]- Spec: Medusa B2B Starter — bulk variant matrix
> **What:** Product page for a T-shirt in Medusa's B2B starter.
> **Layout:** Header: logo, Products, search, "Quote", account name, cart total with an item-count pill ("€3,000.00 300"). Black announcement bar ("Favorites at a great price! For a limited time only · Go to Products ↗"). Left: product photo on light grey with carousel arrows and thumbnails. Right: H1, "From €10.00" + "Excl. VAT", a **table**: SKU, Color, Size, Price, Quantity (− [n] + per row), 8 rows (S–XL × Black/White); full-width black "Add to cart"; orange note "Limited quantity available (0 in stock)".
> **Palette:** `#F5F5F5` page, `#FFFFFF` cards, `#69696A` text-2, `#000000` CTA, blue `#3B82F6` (est.) count pill, orange `#F59E0B` (est.) stock warning.
> **Type:** Inter 13 px table; H1 28 px.
> **Components:** Variant matrix with per-row steppers, "Excl. VAT" price label, stock warning.
> **Why it works:** B2B buyers order many variants at once; a matrix replaces eight trips through a swatch picker.
> **Rebuild:** `<table>` with `<input type="number" min="0" inputmode="numeric">`; total under the table updates live; submit as one `addToCart(lines[])`.

Source: [GitHub: medusajs/b2b-starter-medusa](https://github.com/medusajs/b2b-starter-medusa)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-10-evershop-admin-editing-an-order-with-an-iphone-sto.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/evershopcommerce/evershop/dev/.github/images/banner.png -->

> [!example]- Spec: EverShop — order editing (admin) + mobile product page
> **What:** EverShop (Node/React) admin "Editing #11160" in an iPad Safari frame with a phone storefront overlaid.
> **Layout:** Admin: logo, search, left nav groups (QUICK LINKS: Dashboard, New Product, New Coupon; CATALOG: Products, Categories, Collections, Attributes; SALE: Orders; CUSTOMER; PROMOTION: Coupons; CMS; SETTING). Content: back arrow, "Editing #11160", green "Paid" and amber "Unfulfilled" chips; "Unfulfilled" card listing items with price × qty and line totals and a green "Fulfill items" button; "Cash On Delivery" card with Subtotal, Shipping (Standard Delivery), Discount (DISCOUNT20), Tax, Total. Phone: product photo of a running shoe, colour thumbnails, title, price, SKU.
> **Palette:** `#F7F7F8` admin bg, `#FFFFFF` cards, `#05090A` text, green `#008060` (est.) fulfil button and Paid chip, amber `#FFC453` (est.) Unfulfilled chip.
> **Type:** 13 px admin; 18 px headings.
> **Components:** Payment + fulfilment status chips, fulfil action per group, totals breakdown incl. discount code name.
> **Why it works:** Two independent statuses (payment, fulfilment) shown side by side — the core mental model of order admin (borrowed from Shopify admin).
> **Rebuild:** Status chips as `{label, tone}` tokens; never merge payment and fulfilment into one status field.

Source: [GitHub: evershopcommerce/evershop](https://github.com/evershopcommerce/evershop)

## Carts, quotes and approvals (B2B)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-11-medusa-b2b-cart-with-four-line-items-notes-and-sum.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/095f5565-992e-4c74-acdc-a44bd905e59b -->

> [!example]- Spec: Medusa B2B Starter — cart with quote option
> **What:** Cart page with 4 items.
> **Layout:** "You have 4 items in your cart". Left: item cards (thumb, BRAND label, name, variant "M / Black", qty stepper with value, "Remove" and "Add note" text buttons, line price right). "Total: 4 items €10,000.00" footer card. Right sticky summary card: Subtotal (excl. shipping and taxes), Shipping, Taxes, **Total** bold; black "Checkout"; outlined "Request Quote", "Export Cart (.csv)", "Empty Cart".
> **Palette:** `#F5F5F5` page, `#FFFFFF` cards, `#8E8E8F` labels, `#000000` primary.
> **Type:** 13 px; total 15 px bold.
> **Components:** Per-line notes, quote request, CSV export, sticky summary.
> **Why it works:** One clear primary action; B2B extras are present but visually secondary.
> **Rebuild:** `grid lg:grid-cols-[1fr_360px] gap-6`; summary `lg:sticky lg:top-6`; "Empty Cart" needs a confirm or an Undo toast (see [[Notifications, Toasts and Alerts - Designing a Feedback System]]).

Source: [GitHub: medusajs/b2b-starter-medusa](https://github.com/medusajs/b2b-starter-medusa)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-12-medusa-admin-quote-summary-with-modified-prices-me.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/110c99e8-18ba-49e5-8955-84a058b597c7 -->

> [!example]- Spec: Medusa admin — quote negotiation
> **What:** Medusa admin (dark) quote detail.
> **Layout:** Left admin nav (Search ⌘K, Orders, Products, Inventory, Customers, Promotions, Price Lists; Extensions: Quotes active, Companies; Settings; user at the bottom). Main: "Quote Summary" card with a "Pending Merchant" status chip; line items with SKU + copy icon, old price struck and new price, "100 x" qty chip, orange "Modified" tag, line total with old total struck; Discounts; Original Total vs Quote Total; "Reject Quote" and "Send Quote" buttons. "Messages" card: pick a quote item + textarea + Send. "JSON 13 keys" expander. Right column: Customer (email, phone, spending limit) and Company cards.
> **Palette:** `#212124`/`#18181B` (measured), `#2C2C30` borders, orange `#F97316` (est.) Modified tag, blue `#60A5FA` (est.) links.
> **Type:** Inter 13 px.
> **Components:** Price-change diff (struck old → new), per-item message thread, status chip, raw JSON expander for developers.
> **Why it works:** Changes are shown as diffs, so both sides see exactly what was negotiated.
> **Rebuild:** `<del>` for old prices (screen readers can announce "deleted"); add `aria-label="was €10.00, now €9.00"` for clarity.

Source: [GitHub: medusajs/b2b-starter-medusa](https://github.com/medusajs/b2b-starter-medusa)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-13-medusa-b2b-company-account-page-with-details-emplo.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/361702ce-d491-4509-a930-4361ab3b4126 -->

> [!example]- Spec: Medusa B2B — company account
> **What:** Storefront account → Company page.
> **Layout:** Left text nav (Overview, Profile, Company active, Addresses, Orders, Quotes, Log out). Cards: "Company Details" two-column key-values (Company Name, Email, Phone, Address, Currency EUR (€), Spending Limit Reset Frequency Monthly) + Edit; "Employees" list row "Sergio Perez (You) · Admin" with "€1,400.30 / €100,000.00 spent" + Edit; "Invite Employees" form (First name, Last name, Email) + black "Send Invite".
> **Palette:** `#F5F5F5`, `#FFFFFF` cards, `#DCDCDD` borders, black buttons, blue `#2563EB` (est.) role label.
> **Type:** 13 px labels, 14 px values.
> **Components:** Spend vs limit per employee, inline invite form.
> **Why it works:** Spending limits are visible per person, which is what finance teams ask about.
> **Rebuild:** Key-value grid `grid grid-cols-2 gap-x-8 gap-y-4`; spend as text plus a thin progress bar.

Source: [GitHub: medusajs/b2b-starter-medusa](https://github.com/medusajs/b2b-starter-medusa)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-14-medusa-b2b-approvals-page-with-pending-order-appro.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/b93b7b94-41a9-4c5f-bd6b-abf87492ed46 -->

> [!example]- Spec: Medusa B2B — order approvals
> **What:** Account → Approvals (count badge "1" in the nav).
> **Layout:** "Pending" section: one row card (item thumbnails, date, order id "#8955", "€11.00 · 1 item", outlined "✕ Reject", black "✓ Approve"). "Approved" section: rows with "✓ Order completed at 31/01/2025", totals and item counts; pagination (1, 2). "Rejected" section below.
> **Palette:** `#F5F5F5`, `#FDFDFD` rows, `#DBDBDC` borders, black approve.
> **Type:** 13 px.
> **Components:** Approve/Reject pair, status sections, nav count badge.
> **Why it works:** Pending items are separated and actionable; history is read-only below.
> **Rebuild:** Approve as primary, Reject as secondary with a reason dialog; optimistic update with Undo.

Source: [GitHub: medusajs/b2b-starter-medusa](https://github.com/medusajs/b2b-starter-medusa)

## Checkout

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-15-stripe-sample-merchant-page-with-quantity-stepper-.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/stripe-samples/checkout-one-time-payments/HEAD/demo-gifs/checkout-demo.gif -->

> [!example]- Spec: Stripe Checkout — one-time payment (sample)
> **What:** Official Stripe sample (animated): a merchant product card, then redirect to Stripe-hosted Checkout.
> **Layout:** Merchant page: "Pasha" logo top-left; centred card: pink title "Single photo", sub, photo, quantity stepper (pink − / value / +) with "Number of copies (max 10)", full-width pink "Buy for $5.00" (label updates with quantity: $10.00, $15.00). Checkout: two columns. Left: merchant logo + name + amber "TEST" badge, product "Pasha photo", "$15.00" 32 px, "Qty 3, $5.00 each"; footer "Powered by stripe · Terms · Privacy". Right: "Pay with card", Email, Card information (number with brand logos, MM/YY, CVC), Name on card, Country or region select + ZIP, full-width button "Pay $15.00".
> **Palette:** `#FFFFFF`, pink `#E8576F` (est.) merchant brand (Checkout's button takes the brand colour), `#F2EAEB` light pink, grey borders `#E0E0E0` (est.).
> **Type:** System sans; amount 32 px semibold; labels 13 px.
> **Components:** Dynamic button label with total, hosted card form, TEST badge.
> **Why it works:** The buy button states the exact total; the hosted page handles card validation, wallets, 3-D Secure and localisation.
> **Rebuild:** Server creates a Checkout Session (`mode: "payment"`, `line_items`, `success_url`, `cancel_url`), client redirects to `session.url`. Set brand colour, logo and font in Stripe Dashboard → Branding.

Source: [GitHub: stripe-samples/checkout-one-time-payments](https://github.com/stripe-samples/checkout-one-time-payments)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-16-stripe-sample-plan-picker-with-two-plans-then-host.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/stripe-samples/checkout-single-subscription/HEAD/checkout-demo.gif -->

> [!example]- Spec: Stripe Checkout — subscription (sample)
> **What:** Official sample: plan picker → hosted subscription checkout, teal brand.
> **Layout:** Plan page: teal background split horizontally, "togethere" logo, "Choose a collaboration plan", white card with two columns (Starter $12 / Professional $18, "per month", illustration, grey "Select" pills). Checkout: left on teal — back arrow, logo, "TEST MODE" badge, "Subscribe to Starter", "$12.00 per month"; right on white — "Pay with card" form as above, teal "Subscribe" button, and consent text ("By confirming your subscription, you allow togethere to charge your card for this payment and future payments in accordance with their terms.").
> **Palette:** `#009587`/`#00756B` teal (measured), `#EDF5F3` light teal, `#FFFFFF` form side.
> **Type:** 13 px form labels; price 28 px bold.
> **Components:** Plan cards, recurring price label, mandate/consent text under the button.
> **Why it works:** The recurring nature ("per month") and the consent sentence are next to the button — required for recurring card payments in many markets.
> **Rebuild:** `mode: "subscription"` with a recurring Price; manage cancellations with the Stripe customer portal. UK/EU users need easy online cancellation (see legal table).

Source: [GitHub: stripe-samples/checkout-single-subscription](https://github.com/stripe-samples/checkout-single-subscription)

## Store admin, catalogue and POS

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-17-saleor-dashboard-order-detail-with-fulfilled-and-r.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/c9705611-2729-4e65-ae35-22081f03c569 -->

> [!example]- Spec: Saleor Dashboard — order detail
> **What:** Saleor Dashboard "Order #15" with fulfilment groups.
> **Layout:** Left nav (Home, Search /, Catalog ▾ Products/Categories/Collections/Gift Cards, Fulfillment ▾ Orders active/Drafts, Customers, Discounts, Modeling, Translations, Extensions, Configuration; Command menu ⌘K and Playground at the bottom). Main: "Order #15" + green "Fulfilled" chip, date and channel; "Order lines" table (product with avatar, SKU, Variant, Quantity, Price, actions) and a black "Fulfill" button; "Fulfilled" group with tracking number and "Add Tracking"; "Refunded" group; "Order summary" with "Mark as paid". Right column: Customer details (email, View orders/View profile links), Shipping address, Billing address (Edit), Invoices (Generate), Notes, Apps.
> **Palette:** `#FFFFFF`, `#FBFBFB`/`#F3F4F3` surfaces, `#B7B8B8` borders, black primary, green `#2E7D32` (est.) chips.
> **Type:** Inter 13 px; headings 15 px semibold.
> **Components:** Line groups by fulfilment state, tracking per shipment, `</>` dev buttons (show GraphQL), command menu.
> **Why it works:** Grouping lines by state (unfulfilled, fulfilled, refunded) mirrors what happened physically.
> **Rebuild:** Layout `grid grid-cols-[1fr_320px] gap-6`; groups as cards with a state header; see [[Sleek SaaS and Web App UI References]] for admin chrome.

Source: [GitHub: saleor/saleor-dashboard](https://github.com/saleor/saleor-dashboard)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-18-prestashop-back-office-dashboard-with-activity-ove.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/user-attachments/assets/e6342778-e528-4ae7-acf2-f0d097a1e932 -->

> [!example]- Spec: PrestaShop — back-office dashboard
> **What:** PrestaShop 9 back office dashboard.
> **Layout:** Dark top bar (logo, Quick Access ▾, search, Debug mode, "All stores", notifications, user). Left nav with icon groups (Orders, Catalog, Customers, Customer Service, Stats; Modules, Design, Shipping, Payment, International; Shop Parameters, Advanced Parameters). Main: "Dashboard" H1, period buttons (Day, Month, Year active, Day-1, Month-1, Year-1) and a date range; "Activity overview" (Active Shopping Carts 2; Currently Pending: Orders 0, Return/Exchanges 1, Abandoned Carts 43, Out of Stock Products 8; Notifications; Customers & Newsletters; Traffic) beside a "Dashboard" chart card with KPI tabs (Sales €4,951,110.00 highlighted in blue, Orders, Cart Value, Visits, Conversion Rate, Net Profit) and a line chart. "Products and Sales" card with tabs (Recent Orders, Best Sellers, Most Viewed, Top Searches) and a "Last 10 orders" table.
> **Palette:** `#FFFFFF`, `#F8F8F9` page, `#ABB1B4` borders, `#363A41` (est.) dark headers, blue `#25B9D7` (est., PrestaShop) KPI tab and chart.
> **Type:** Open Sans 12–13 px; dense.
> **Components:** KPI tabs that switch the chart, period presets, "things needing attention" counters.
> **Why it works:** The left column lists what needs action (pending returns, out-of-stock), the right shows performance — action before vanity.
> **Rebuild:** KPI tabs as `role="tablist"` whose panel is the chart; see [[Data Visualisation and Chart Design]].

Source: [GitHub: PrestaShop/PrestaShop](https://github.com/PrestaShop/PrestaShop)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-19-aimeos-admin-dashboard-split-light-teal-and-dark-n.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://aimeos.org/media/aimeos-backend.png -->

> [!example]- Spec: Aimeos — admin dashboard (light/dark)
> **What:** Aimeos admin dashboard, diagonally split teal-light and navy-dark.
> **Layout:** Teal left nav with a white tab-like active item (Dashboard): Default, Sales, Catalog, Users, Marketing, CMS, Locales, Types, Log, English. KPI cards with big numbers and a coloured % chip and an underline in the KPI's colour (19 Total orders +27 %, 11 Completed +22 %, 8 Unfinished −33 % in red, 1 New customers purple). Collapsible "Latest orders" and "Sales of the last 30 days" with an area chart split by currency (EUR, USD).
> **Palette:** Teal `#4AB6CC` (measured) nav, `#FCFCFD` light content, `#202844` dark navy, red `#E53935` (est.) negative, green chips.
> **Type:** 26 px KPI numbers, 13 px labels.
> **Components:** KPI cards with delta chips, multi-currency chart, collapsible sections.
> **Why it works:** Each KPI's underline colour links it to its chart series.
> **Rebuild:** Delta chip `text-xs rounded-full px-2 bg-green-100 text-green-800`; always print the sign and the comparison period ("vs last 30 days").

Source: [GitHub: aimeos/aimeos-laravel](https://github.com/aimeos/aimeos-laravel)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-20-bagisto-point-of-sale-on-a-tablet-with-product-gri.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/bagisto/temp-media/master/pos.webp -->

> [!example]- Spec: Bagisto POS — tablet point of sale
> **What:** Marketing render of Bagisto POS on a tablet with scanner and receipt printer.
> **Layout:** Tablet UI: left icon rail, search, a grid of product tiles (photo, name, price, add icon), a cart panel with Subtotal / TAX / Payable Amount and two buttons "Hold Order" (dark) and "Proceed" (green). Callout labels: "Barcode Scanner", "POS Monitor", "Supported All Kind of Printers".
> **Palette:** `#FFFFFF`, `#5E6465` device greys, `#DFE3E3`, green `#16A34A` (est.) Proceed, blue `#2D7FF9` (est.) callouts.
> **Type:** Large touch-friendly labels.
> **Components:** Hold order (park a sale), proceed, product tiles sized for touch.
> **Why it works:** "Hold Order" lets a cashier park a sale and serve the next customer — essential in physical retail.
> **Rebuild:** Tiles ≥ 96 × 96 px; keyboard-wedge barcode input focused at all times (hidden input that receives scanner keystrokes ending in Enter).

Source: [GitHub: bagisto/bagisto](https://github.com/bagisto/bagisto)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-21-bagisto-multi-vendor-marketplace-admin-with-seller.webp` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/bagisto/temp-media/master/multi-vendor-marketplace.webp -->

> [!example]- Spec: Bagisto — multi-vendor marketplace admin
> **What:** Admin (left) and seller panel (right) for a marketplace.
> **Layout:** Admin: "bagisto" logo, Mega Search, nav with "Marketplace" active (blue) and children (Sellers, Products, Orders, Payment Requests, Transactions, Product Reviews, Seller Reviews, Flag Reasons, Communications, Inventory Sources, Seller Attributes); Orders list with ID, date, status chip (Completed green, Pending orange), customer. Seller panel ("Velocity" theme): icon rail, breadcrumb "Profile / Manage Profile", "Seller Profile" + "Save Profile", language select, banner photo of a clothing shop, shop logo + "Fashion Boutique" + address, General form (Name).
> **Palette:** `#FFFFFF`, `#E3ECF6` light blue, blue `#1E64DC` (est.) active nav and Save, `#8C8783` text-2.
> **Type:** 13 px.
> **Components:** Separate admin vs seller panels, seller storefront banner editor, status chips.
> **Why it works:** Marketplace operators and sellers get different tools with the same visual language.
> **Rebuild:** Role-based nav config; never show admin-only items to sellers (enforce on the server too).

Source: [GitHub: bagisto/bagisto](https://github.com/bagisto/bagisto)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-22-sanity-studio-editing-shopify-products-with-produc.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://user-images.githubusercontent.com/209129/173606241-ae6694f7-57f0-4ed7-9d05-60c563c4233b.png -->

> [!example]- Spec: Sanity Studio + Shopify — headless product content
> **What:** Sanity Studio ("Shopify demo") editing a product's editorial content.
> **Layout:** Black top bar (project, search, Dashboard / Desk active / Media). Four panes: Content (Home, Pages, Collections, Products active, Color themes, Settings); Product list (thumb, name, price, sync icons); Product (Details active, Variants); Editor "LULU Mini Pot" with tabs (All fields, Editorial active, Shopify sync, SEO), Color theme reference field, Body rich-text editor with a callout block, Description. Bottom: document actions menu (Discard changes, Unpublish, Delete, Edit in Shopify) and a "Publish" button.
> **Palette:** `#FFFFFF`, `#F2F4F6` panes, `#888F9C` meta, blue `#2276FC` (est.) selection and Details, black top bar.
> **Type:** Inter 13 px.
> **Components:** Miller-column panes, field-group tabs, "Edit in Shopify" deep link, publish menu.
> **Why it works:** Commerce data (price, stock) stays in Shopify; storytelling lives in the CMS; the "Shopify sync" tab makes ownership explicit.
> **Rebuild:** For headless stores keep a single source of truth per field and label read-only synced fields.

Source: [GitHub: sanity-io/sanity-shopify-studio](https://github.com/sanity-io/sanity-shopify-studio)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-23-unopim-catalogue-management-feature-graphic-with-a.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/unopim/temp-media/main/catalog-management.png -->

> [!example]- Spec: UnoPim — product information management (PIM)
> **What:** UnoPim (open-source PIM) feature graphic "Catalog Management".
> **Layout:** Left: logo, H1 "Catalog Management", violet underline, description. Right: three UI cards: "Add Attributes" (product photo + Properties: Size pills 06/08/09 selected violet/10, Color dots, Style), tag chips (Brand ✕, Size ✕, Color ✕, Style ✕, Category ✕, + Add Tag); "Connect Related Products" (a tree from a parent T-shirt to three variants); "Update Content" form (Product Name, SKU, Product Image, Product Details).
> **Palette:** `#E2EAF7`/`#DFF0F5` pastel gradient (measured), `#FBFCFE` cards, violet `#7C5CFC` (est.) selected size and underline.
> **Type:** 36 px headline; 12 px UI.
> **Components:** Attribute pills, removable tag chips, relation tree.
> **Why it works:** Shows the PIM job in one image: attributes, relations, content.
> **Rebuild:** Tag chips `inline-flex items-center gap-1 rounded-md border px-2 h-7` with a `<button aria-label="Remove Brand">✕</button>`.

Source: [GitHub: unopim/unopim](https://github.com/unopim/unopim)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-24-unopim-dashboard-with-catalogue-overview-counts-an.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/unopim/temp-media/main/dashboard-with-analytics.png -->

> [!example]- Spec: UnoPim — catalogue dashboard
> **What:** UnoPim dashboard feature graphic.
> **Layout:** Header "Welcome back, Jack," + sub; actions (violet "Create Product", outlined "Import Data", "Export"). "Catalog Overview" tiles (Total Products 10, Total Categories 1), "Catalog Structure" tiles (Attributes 21, Groups 5, Families 1, Locales 1, Currencies 1, Channels 1), each with an outline icon in a tinted square. "Analytics": Product Statistics (Total 10 violet tile, Active 10 green, Inactive 0 amber), product type distribution bar (Configurable 4, Simple 6), and "Product Activity (Last 7 Days)" bar chart (Created vs Updated).
> **Palette:** `#DFEDF5`/`#E3EAF8` pastel background, `#FFFFFF` cards, violet `#6D4AFF` (est.) primary, `#BEBDE0` lilac.
> **Type:** 20 px numbers, 12 px labels.
> **Components:** Count tiles with icons, stacked distribution bar, two-series bar chart.
> **Why it works:** Readiness counts ("Locales 1, Channels 1") tell the admin what is still missing before syndication.
> **Rebuild:** Tiles `grid grid-cols-2 md:grid-cols-3 gap-3`; distribution bar as two flex segments with text legends.

Source: [GitHub: unopim/unopim](https://github.com/unopim/unopim)

*(Screenshot `e-commerce-storefront-product-page-and-checkout-ui-25-shopware-theme-builder-mock-up-with-layout-tree-th.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://images.ctfassets.net/nqzs8zsepqpi/1jFqi3uhub8Gl98TikRmu5/521b8024bfbe25a0412913fcf307b1ea/brand-experience.png -->

> [!example]- Spec: Shopware — layout builder and theme tokens
> **What:** Shopware README graphic (labelled by Shopware as a mock-up with an invented shop).
> **Layout:** Header "SHOPPING EXPERIENCES + THEMES", headline "Your brand deserves more than a template", sub. Left card "LAYOUT: HOME PAGE": a tree (Section FULL WIDTH → Image and text BLOCK → Text, image ELEMENTS; Product slider BLOCK; Products from a category DATA). Dark card "THEME.JSON" with `"sw-color-brand-primary": { "value": "#1f5c4a" }`. Right: a storefront preview "Form Studio" (Objects, Our story) with a green hero "Stoneware for everyday use / New autumn collection / Shop the collection" and three product cards (Vase, small €39.00; Serving bowl €54.00; Mug, set of 2 €28.00).
> **Palette:** `#F2F6FC`/`#E4EDEE` light, `#1F5C4A` brand green (from the theme.json shown), `#62818D` muted.
> **Type:** 28 px headline; mono for JSON.
> **Components:** Section → block → element hierarchy, theme tokens in JSON.
> **Why it works:** Makes the page-builder model visible: sections hold blocks, blocks hold elements, and data blocks pull products.
> **Rebuild:** Same three-level model for any CMS-driven storefront; theme colours as tokens (see [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]).

Source: [GitHub: shopware/shopware](https://github.com/shopware/shopware)

## Price display and checkout rules (UK / US / EU)

| Topic | UK | US | EU |
|---|---|---|---|
| Mandatory fees in the headline price ("drip pricing") | Digital Markets, Competition and Consumers Act 2024: consumer-protection provisions in force from 2025-04-06; drip pricing listed as an unfair practice (check CMA guidance for detail) | FTC Rule on Unfair or Deceptive Fees, effective 2025-05-12: total price incl. mandatory fees, but **only for live-event tickets and short-term lodging**; state laws (e.g. California SB 478, in force 2024-07-01) can apply more widely | Unfair Commercial Practices Directive + Price Indication Directive: final price incl. taxes and unavoidable charges |
| "Was" prices / % off | CMA guidance on pricing practices | FTC guides against deceptive pricing (16 CFR 233) | Omnibus Directive (2019/2161): a price reduction must show the lowest price of the prior 30 days (in force 2022-05-28) |
| Subscriptions and cancellation | DMCC subscription-contract rules (commencement planned for later; **unverified** date) | FTC "click-to-cancel" rule was vacated by a US appeals court in July 2025; state auto-renewal laws still apply (**unverified**: check current status) | Withdrawal right (14 days) for distance contracts; "withdrawal button" requirement under Directive (EU) 2023/2673, applying from 2026-06-19 (**unverified** date) |
| Accessibility | Equality Act 2010 (reasonable adjustments) | ADA case law; DOJ Title II rule for public bodies | European Accessibility Act applies to e-commerce services from 2025-06-28 |
| Consent text for stored cards / recurring | Card-scheme rules + PSRs | Card-scheme rules | PSD2 / SCA: merchant-initiated transactions need a mandate |

This is design guidance, not legal advice; confirm with the regulator pages for your market before launch.

## Patterns across these references

| Pattern | Seen in | Rule to copy |
|---|---|---|
| Neutral storefront, product carries colour | Spree, YNS, Saleor, Medusa | White/warm-grey surfaces, near-black primary, red only for sale |
| Gallery left, buy box right | Spree, Saleor, Medusa | Buy box sticky on desktop; on mobile gallery first, then a sticky bottom CTA |
| Selected variant echoed as text | Spree ("Stainless Steel"), Saleor | Never rely on swatch colour alone |
| Price with context | Medusa ("Excl. VAT"), Saleor (old price + %), Stripe ("Qty 3, $5.00 each") | State tax basis, unit price and real discounts |
| Sticky summary | Medusa cart, Bagisto app, Saleor checkout | Total and next step always visible |
| One primary per screen | All | Checkout/Add to cart dark filled; everything else outlined or text |
| Hosted checkout layout | Stripe samples | Summary left, form right; test badge; Terms/Privacy links |
| Status pairs in admin | EverShop, Saleor | Payment status and fulfilment status as separate chips |
| B2B extensions | Medusa B2B | Variant matrix, quotes with price diffs, approvals, spending limits |

## What great looks like (acceptance checklist)
- [ ] Product page: price, availability, variant selection and Add to cart visible without scrolling on a 1366×768 laptop and a 390×844 phone.
- [ ] Variant pickers are radio groups with text labels; unavailable variants are shown as disabled with a reason ("Out of stock"), not hidden.
- [ ] The total shown in the cart equals the amount charged; shipping and taxes are estimated before checkout (or clearly marked "calculated at next step" where law allows).
- [ ] Guest checkout is available; account creation is optional after purchase.
- [ ] Wallets (Apple Pay, Google Pay, Link, PayPal where relevant) appear at the top of checkout.
- [ ] Address forms use autocomplete attributes (`autocomplete="shipping street-address"` etc.) and country-specific fields.
- [ ] Discount-code field is present but collapsed ("Have a code?") so it doesn't send users off to search for codes.
- [ ] Order confirmation shows order number, items, total, delivery estimate and what happens next; the same goes in the confirmation email.
- [ ] Every price uses `Intl.NumberFormat` with the session currency and locale.
- [ ] Contrast ≥ 4.5:1 for prices and sale labels; focus visible on swatches and steppers; checkout passes keyboard-only use.

## Common AI mistakes

| Mistake | Why it's wrong | Fix |
|---|---|---|
| Building a custom card form | PCI scope, no 3-D Secure, no wallets | Hosted checkout or provider Elements |
| Fake urgency ("Only 2 left!", countdown that resets) | Deceptive; regulated in UK/EU/US | Show real stock only; real deadlines only |
| "Was" price that was never charged | Breaks price-reduction rules | Use the real prior price (EU: lowest in 30 days) |
| Adding fees at the last step | Drip pricing; high abandonment | Show all mandatory fees up front |
| Swatches with no labels | Colour-blind users can't choose | Label + `aria-label`, echo the choice as text |
| Disabling the Add to cart button with no reason | Users don't know what's missing | Keep it enabled; on click, scroll to and describe the missing choice |
| Forcing sign-up before checkout | Major abandonment cause | Guest checkout |
| Float maths for money (`0.1 + 0.2`) | Rounding errors in totals | Integer minor units (cents); format at the edge |
| Prices hard-coded with `$` | Wrong for other currencies and locales | `Intl.NumberFormat(locale, { style: "currency", currency })` |
| Trusting client-side prices | Price tampering | Server recalculates totals from catalogue prices |

## Worked example — product page buy box and cart drawer (React + Tailwind v4)

**Goal:** a merch store for an example indie game studio ("Lanternfish Games": T-shirts, prints, enamel pins). Product page with an accessible variant picker and a cart drawer; payment via a hosted checkout. Pattern sources: Spree (buy box), Saleor (variant discounts), Medusa (sticky summary), Stripe sample (button states the total).

**Tokens:** bg `#FFFFFF`, well `#F2EFEA`, border `#E5E2DC`, text `#111111`, text-2 `#6B6760`, primary `#111111` (white text 18.9:1), sale `#B42318` (on white 6.6:1, computed), success `#067647`.

Not run — check before use.

```tsx
// money.ts — integer minor units only
export const fmt = (minor: number, currency = "GBP", locale = undefined as string | undefined) =>
  new Intl.NumberFormat(locale, { style: "currency", currency }).format(minor / 100);
```

```tsx
// BuyBox.tsx
import { useId, useMemo, useState } from "react";
import { fmt } from "./money";

type Variant = { id: string; size: "S" | "M" | "L" | "XL"; colour: "Ink" | "Sand"; price: number; was?: number; stock: number };
type Product = { title: string; currency: string; variants: Variant[] };

export function BuyBox({ p, onAdd }: { p: Product; onAdd: (v: Variant, qty: number) => void }) {
  const colours = [...new Set(p.variants.map(v => v.colour))];
  const sizes = ["S", "M", "L", "XL"] as const;
  const [colour, setColour] = useState(colours[0]);
  const [size, setSize] = useState<Variant["size"] | null>(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");
  const gid = useId();

  const current = useMemo(() => p.variants.find(v => v.colour === colour && v.size === size), [p, colour, size]);
  const shown = current ?? p.variants.find(v => v.colour === colour)!;

  function add() {
    if (!current) { setError("Choose a size"); document.getElementById(`${gid}-size`)?.focus(); return; }
    setError(""); onAdd(current, qty);
  }

  return (
    <section aria-labelledby={`${gid}-title`} className="space-y-5 lg:sticky lg:top-6">
      <h1 id={`${gid}-title`} className="text-2xl font-semibold text-[#111111]">{p.title}</h1>

      <p className="flex items-baseline gap-2">
        <span className="text-2xl font-bold">{fmt(shown.price, p.currency)}</span>
        {shown.was && shown.was > shown.price && (
          <>
            <del className="text-[#6B6760]" aria-label={`was ${fmt(shown.was, p.currency)}`}>{fmt(shown.was, p.currency)}</del>
            <span className="rounded bg-[#FEE4E2] px-1.5 py-0.5 text-xs font-semibold text-[#B42318]">
              −{Math.round(100 - (shown.price / shown.was) * 100)}%
            </span>
          </>
        )}
      </p>

      <fieldset>
        <legend className="mb-2 flex w-full justify-between text-sm font-medium">Colour <span className="font-normal text-[#6B6760]">{colour}</span></legend>
        <div className="flex gap-2">
          {colours.map(c => (
            <label key={c} className="cursor-pointer">
              <input type="radio" name={`${gid}-colour`} value={c} checked={colour === c} onChange={() => setColour(c)} className="peer sr-only" />
              <span className={`block size-9 rounded-full border-2 border-white ring-1 ring-[#E5E2DC] peer-checked:ring-2 peer-checked:ring-[#111111] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#111111] ${c === "Ink" ? "bg-[#1F2433]" : "bg-[#D8CBB3]"}`} />
              <span className="sr-only">{c}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend id={`${gid}-size`} tabIndex={-1} className="mb-2 text-sm font-medium">Size</legend>
        <div className="grid grid-cols-4 gap-2">
          {sizes.map(s => {
            const v = p.variants.find(x => x.colour === colour && x.size === s);
            const out = !v || v.stock === 0;
            return (
              <label key={s} className={out ? "cursor-not-allowed" : "cursor-pointer"}>
                <input type="radio" name={`${gid}-size`} value={s} disabled={out} checked={size === s} onChange={() => setSize(s)} className="peer sr-only" />
                <span className="flex h-11 items-center justify-center rounded-md border border-[#E5E2DC] text-sm peer-checked:border-[#111111] peer-checked:bg-[#111111] peer-checked:text-white peer-disabled:text-[#B5B1AA] peer-disabled:line-through peer-focus-visible:outline-2 peer-focus-visible:outline-[#111111]">
                  {s}<span className="sr-only">{out ? " (out of stock)" : ""}</span>
                </span>
              </label>
            );
          })}
        </div>
        {current && current.stock > 0 && current.stock <= 5 && <p className="mt-2 text-sm text-[#B54708]">{current.stock} left in this size</p>}
      </fieldset>

      <div className="flex gap-3">
        <div className="flex h-12 items-center rounded-md border border-[#E5E2DC]">
          <button aria-label="Decrease quantity" onClick={() => setQty(q => Math.max(1, q - 1))} className="h-full px-3">−</button>
          <output aria-live="polite" className="w-8 text-center">{qty}</output>
          <button aria-label="Increase quantity" onClick={() => setQty(q => Math.min(10, q + 1))} className="h-full px-3">+</button>
        </div>
        <button onClick={add} className="h-12 flex-1 rounded-md bg-[#111111] font-semibold text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]">
          Add to cart · {fmt(shown.price * qty, p.currency)}
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-[#B42318]">{error}</p>}
      <p className="text-sm text-[#6B6760]">Free UK delivery over £40 · 30-day returns · Prices include VAT</p>
    </section>
  );
}
```

```tsx
// CartDrawer.tsx — summary + hosted checkout (server returns the provider's URL)
import { fmt } from "./money";
type Line = { id: string; title: string; variant: string; unit: number; qty: number; img: string };

export function CartDrawer({ open, onClose, lines, currency }: { open: boolean; onClose: () => void; lines: Line[]; currency: string }) {
  const subtotal = lines.reduce((s, l) => s + l.unit * l.qty, 0);
  async function checkout() {
    // Send ids + quantities only; the server looks up prices and creates the session.
    const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lines.map(l => ({ id: l.id, qty: l.qty }))) });
    const { url } = await res.json();
    window.location.assign(url);
  }
  return (
    <dialog open={open} aria-label="Cart" className="fixed inset-y-0 right-0 m-0 ml-auto flex h-dvh w-full max-w-md flex-col bg-white p-0 shadow-2xl">
      <header className="flex items-center justify-between border-b border-[#E5E2DC] p-4">
        <h2 className="text-lg font-semibold">Your cart ({lines.length})</h2>
        <button onClick={onClose} aria-label="Close cart" className="size-10">✕</button>
      </header>
      <ul className="flex-1 divide-y divide-[#E5E2DC] overflow-y-auto px-4">
        {lines.map(l => (
          <li key={l.id} className="grid grid-cols-[64px_1fr_auto] gap-3 py-4">
            <img src={l.img} alt="" className="size-16 rounded bg-[#F2EFEA] object-contain" />
            <div><p className="font-medium">{l.title}</p><p className="text-sm text-[#6B6760]">{l.variant} · Qty {l.qty}</p></div>
            <p className="font-medium tabular-nums">{fmt(l.unit * l.qty, currency)}</p>
          </li>
        ))}
      </ul>
      <footer className="space-y-2 border-t border-[#E5E2DC] p-4">
        <div className="flex justify-between text-sm"><span>Subtotal</span><span className="tabular-nums">{fmt(subtotal, currency)}</span></div>
        <div className="flex justify-between text-sm text-[#6B6760]"><span>Delivery</span><span>{subtotal >= 4000 ? "Free" : fmt(395, currency)}</span></div>
        <div className="flex justify-between text-base font-semibold"><span>Total</span><span className="tabular-nums">{fmt(subtotal + (subtotal >= 4000 ? 0 : 395), currency)}</span></div>
        <button onClick={checkout} disabled={!lines.length} className="h-12 w-full rounded-md bg-[#111111] font-semibold text-white disabled:opacity-40">Checkout</button>
        <p className="text-center text-xs text-[#6B6760]">Secure payment by our payment provider. Taxes included.</p>
      </footer>
    </dialog>
  );
}
```

Server side, create the hosted session from catalogue prices (never from the client's numbers) — see [[Payments Backend Deep Dive - Stripe Paddle and Polar]]. Use a native `<dialog>` with `showModal()` in production for focus trapping and Esc to close.

## Second worked example — mobile checkout summary for a ticketing app (SwiftUI)

**Goal:** an example event app ("Gigline") sells concert tickets on iOS. The checkout summary must show the **all-in price per ticket** before the pay button (US FTC fees rule covers live-event tickets; the UK and EU have equivalent expectations), offer Apple Pay first, and state refund terms. Pattern sources: Stripe Checkout (summary + consent text), Bagisto (sticky total), Saleor (step indicator).

Not run — check before use. Physical goods and real-world services such as event tickets may use Apple Pay / external payment processors on iOS; digital content consumed in the app must use In-App Purchase under App Store rules (see [[Store Fees and Alternative Distribution 2026]]).

```swift
import SwiftUI

struct TicketLine: Identifiable { let id = UUID(); let name: String; let qty: Int; let unitMinor: Int }
struct Fee: Identifiable { let id = UUID(); let label: String; let perTicketMinor: Int }

struct CheckoutSummaryView: View {
    let event: String
    let date: Date
    let lines: [TicketLine]
    let fees: [Fee]          // mandatory fees, already included in the all-in price
    let currency: String     // e.g. "USD"
    var onApplePay: () -> Void
    var onCard: () -> Void

    private var tickets: Int { lines.reduce(0) { $0 + $1.qty } }
    private var base: Int { lines.reduce(0) { $0 + $1.qty * $1.unitMinor } }
    private var feeTotal: Int { fees.reduce(0) { $0 + $1.perTicketMinor } * tickets }
    private var total: Int { base + feeTotal }

    private func money(_ minor: Int) -> String {
        (Decimal(minor) / 100).formatted(.currency(code: currency))
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text("Step 2 of 2 · Review and pay").font(.subheadline).foregroundStyle(.secondary)
                VStack(alignment: .leading, spacing: 4) {
                    Text(event).font(.title2.bold())
                    Text(date.formatted(date: .complete, time: .shortened)).foregroundStyle(.secondary)
                }
                GroupBox {
                    ForEach(lines) { l in
                        HStack {
                            Text("\(l.qty) × \(l.name)")
                            Spacer()
                            Text(money(l.qty * (l.unitMinor + fees.reduce(0) { $0 + $1.perTicketMinor }))).monospacedDigit()
                        }
                    }
                    Divider()
                    DisclosureGroup("What's included") {
                        HStack { Text("Ticket price"); Spacer(); Text(money(base)).monospacedDigit() }
                        ForEach(fees) { f in
                            HStack { Text(f.label); Spacer(); Text(money(f.perTicketMinor * tickets)).monospacedDigit() }
                        }
                    }
                    .font(.subheadline)
                    Divider()
                    HStack {
                        Text("Total").font(.headline)
                        Spacer()
                        Text(money(total)).font(.headline).monospacedDigit()
                    }
                    .accessibilityElement(children: .combine)
                    .accessibilityLabel("Total \(money(total)), all fees included")
                }
                Label("Refunds: full refund if the event is cancelled or moved. Otherwise tickets can be resold in the app.", systemImage: "arrow.uturn.backward.circle")
                    .font(.footnote).foregroundStyle(.secondary)
            }
            .padding()
        }
        .safeAreaInset(edge: .bottom) {
            VStack(spacing: 10) {
                Button(action: onApplePay) {
                    Label("Pay with Apple Pay", systemImage: "apple.logo").frame(maxWidth: .infinity, minHeight: 50)
                }
                .buttonStyle(.borderedProminent).tint(.black)
                Button("Pay \(money(total)) by card", action: onCard)
                    .frame(maxWidth: .infinity, minHeight: 44)
                    .buttonStyle(.bordered)
            }
            .padding()
            .background(.bar)
        }
        .navigationTitle("Checkout")
    }
}
```

In production use `PKPaymentButton` (via `UIViewRepresentable`) or SwiftUI's `PayWithApplePayButton` for the official Apple Pay button — Apple's guidelines require the system button, not a custom label (**unverified** SwiftUI API name for your target iOS; check PassKit docs).

## FAQ

**Hosted or custom checkout?** Hosted (Stripe Checkout, Shopify, Polar, Paddle, Lemon Squeezy) for almost every small store: faster, safer, localised, with wallets and tax. Custom (Stripe Payment Element in your page) when you need the checkout inside your design or a multi-step B2B flow — still never handle raw card numbers yourself.

**Where should the cart live: drawer or page?** Drawer for small baskets (merch, D2C) so users keep browsing; a full page for big or B2B carts (Medusa) where editing, notes and quotes matter.

**How do I show sale prices legally?** Real prior price, struck through, with the % off; in the EU the reference price must be the lowest in the prior 30 days. Avoid permanent "sales".

**Should prices include tax?** UK/EU consumer prices must include VAT; US prices are usually shown pre-tax with tax at checkout. B2B stores often show "excl. VAT" (Medusa).

**How many checkout steps?** As few as possible: contact → delivery → payment, ideally on one page with sections; show progress ("Step 1 of 3").

**Do I need reviews and ratings?** They raise trust, but fake or selectively-published reviews are illegal in the UK (DMCC) and the US (FTC rule on consumer reviews, effective 2024-10-21). Show real reviews only.

**What about digital goods and games?** Web stores selling digital items can use Stripe/Paddle/merchant-of-record providers; mobile apps selling in-app digital content must follow store rules ([[Store Fees and Alternative Distribution 2026]]); Roblox items use Robux and Roblox's own purchase prompts ([[Roblox UI References]]).

**What admin screens matter first?** Orders (with payment and fulfilment status), products/variants/stock, customers, discounts, and a dashboard of things needing action.

## Pitfalls
- **Hiding sold-out variants** confuses users who know a colour exists; show them disabled with "Out of stock" and a notify-me option.
- **Image galleries without dimensions** cause layout shift; set `aspect-ratio`.
- **Carousels that auto-advance** with no pause control fail WCAG 2.2.2 and hurt conversion.
- **Discount field shown prominently** sends users to coupon sites; collapse it.
- **Currency switching that changes prices silently at checkout**; lock currency per cart.
- **Unclear delivery costs** until the last step; show a delivery estimate on the product page or cart.
- **Admin bulk actions without undo** (delete products, cancel orders): confirm with counts and offer undo.
- **POS screens with tiny tap targets** — cashiers use them fast and standing up; 48 px minimum, larger preferred.

## Unverified / changes fast
- UK DMCC Act: unfair-practices provisions in force 2025-04-06 (from memory; not re-checked); subscription-contract provisions commencement date **unverified**.
- US FTC Rule on Unfair or Deceptive Fees: effective 2025-05-12, scope limited to live-event tickets and short-term lodging (confirmed via FTC FAQ and Federal Register, 2026-12-01). FTC "click-to-cancel" status after the July 2025 court ruling — **unverified** whether re-proposed.
- EU "withdrawal button" (Directive (EU) 2023/2673) application date 2026-06-19 — **unverified**.
- `vercel/commerce` is archived; its README says development moved to `vercel/shop` (checked 2026-12-01).
- SwiftUI Apple Pay button API name — **unverified**.
- Hex accents marked "(est.)" are by eye.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — open-source web apps to study, including commerce.
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]], [[Payment Providers Compared - Fees Table]], [[Monetisation and Payments]].
- Baymard Institute checkout usability research (large public benchmark of checkout UX; some content paid).
- Stripe Checkout docs and stripe-samples; Shopify Polaris (admin design system); Medusa, Saleor and Spree docs.

## Sources
- GitHub READMEs and repo media: spree/spree, yournextstore/yournextstore, aimeos/aimeos-laravel (aimeos.org media), saleor/storefront, saleor/saleor-dashboard, bagisto/bagisto (temp-media), abuanwar072/E-commerce-Complete-Flutter-UI, medusajs/b2b-starter-medusa, evershopcommerce/evershop, PrestaShop/PrestaShop, stripe-samples/checkout-one-time-payments, stripe-samples/checkout-single-subscription, sanity-io/sanity-shopify-studio, unopim/unopim, shopware/shopware — images loaded and measured 2026-12-01.
- [FTC: Rule on Unfair or Deceptive Fees — FAQ](https://www.ftc.gov/business-guidance/resources/rule-unfair-or-deceptive-fees-frequently-asked-questions) and [Federal Register 2025-01-10](https://www.govinfo.gov/content/pkg/FR-2025-01-10/html/2024-30293.htm) — effective date and scope, checked 2026-12-01.
- [GitHub: vercel/commerce README](https://github.com/vercel/commerce) — archived notice, checked 2026-12-01.

## Related
- [[UI References MOC]] · [[Sleek Landing Page and Marketing Site References]] · [[Web and SaaS UI References]] · [[Sleek SaaS and Web App UI References]] · [[Mobile App UI References]]
- [[Game Menus Shops and Inventory References]] · [[Roblox UI References]] · [[Discord Bot Dashboard and Website UI References]]
- [[Forms and Validation UX]] · [[Component State Matrix]] · [[Accessibility Checklist]] · [[Data Visualisation and Chart Design]]
- [[Monetisation and Payments]] · [[Payments Backend Deep Dive - Stripe Paddle and Polar]] · [[Payment Providers Compared - Fees Table]] · [[Store Fees and Alternative Distribution 2026]]
