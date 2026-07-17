# Catering Order Form

A 6-step, mobile-responsive order form for corporate catering orders. No login, no build step, no database, no server of any kind — every feature (payment QR, order notification email, downloadable receipt) runs entirely in the customer's browser.

**Steps:** Menu → Checkout & Promo → Customer Details → Delivery Date/Time → PayNow Payment → Confirmation.

---

## 1. What's in this folder

```
index.html                     The whole form (structure only)
styles.css                     All visual styling
config.js                      ← THE FILE YOU EDIT (business name, logo, products, prices, photos, promo codes, payment methods, blocked dates, Web3Forms key)
app.js                         Form logic — you shouldn't need to touch this
vendor/qrcode.js                Third-party QR code generator (MIT, kazuhikoarase/qrcode-generator) — generates the PayNow QR live in the browser
vendor/jspdf.umd.min.js         Third-party PDF generator (MIT, parallax/jsPDF) — generates the downloadable receipt live in the browser
assets/harvest-hub-logo.jpg    Your logo, shown in the header
assets/paynow-qr.png           FALLBACK-ONLY static PayNow QR (used only if the live/dynamic QR fails to generate)
assets/products/*.jpg          Real product photos (1-2 per SKU depending on the item)
assets/products/no-image-placeholder.svg  Shown automatically if a product is ever added without photos
netlify.toml                   Netlify build configuration (just the publish directory — nothing else needed)
```

You will only ever need to edit **`config.js`** and swap files in **`assets/`**. Everything else can be left alone.

> **Architecture note:** earlier versions of this project used a Netlify serverless function + Resend to send order emails, which needed environment variables and a domain to verify. That's gone now — order emails go through **Web3Forms** instead (see section 3), sent directly from the browser with no backend at all. Simpler to set up, and one less moving part to break.

---

## 2. Deploy to Netlify (no coding required)

**Option A — Drag and drop (fastest):**
1. If you have the `catering-order-form.zip` file, either:
   - Drag the **.zip file itself** onto the dropzone (Netlify unzips it automatically), **or**
   - Extract/unzip it first, then drag the resulting folder's **contents** (or the folder itself) onto the dropzone.
2. Log into [app.netlify.com](https://app.netlify.com), then **Add new site → Deploy manually** (or use [app.netlify.com/drop](https://app.netlify.com/drop) if you're not fussed about which account it lands in).
3. Netlify gives you a live URL immediately (e.g. `random-name-123.netlify.app`).
4. You can rename the site and/or connect a custom domain under **Site configuration → Domain management**.

> ⚠️ **"Page not found" right after deploying?** This almost always means `index.html` ended up nested one folder too deep in whatever got dragged in — e.g. the dropped item was `catering-order-form/index.html` instead of `index.html` at the top level. Check the deploy's file list (**Deploys → click the deploy → Deploy summary**) to see what was actually published. Fix: redeploy, making sure `index.html` sits at the top level of whatever you drag in (drag the zip itself, or go *inside* the extracted folder and drag its contents out, rather than dragging a folder that merely *contains* the site folder).

**Option B — Connect a Git repository (better for ongoing edits):**
1. Push this folder to a new GitHub/GitLab repo.
2. In Netlify: **Add new site → Import an existing project** → pick the repo.
3. Build settings: leave **Build command** blank, **Publish directory** = `.` (Netlify should detect this automatically from `netlify.toml`).
4. Deploy. Every future `git push` redeploys automatically — this is the easiest way to update `config.js` yourself over time (edit the file on GitHub's website, commit, done).

Nothing else to configure for this part — there's no serverless function anymore, so there's nothing for Netlify to "pick up" after you deploy.

---

## 3. Set up Web3Forms (for order emails)

Order emails are sent through **[Web3Forms](https://web3forms.com)** — a free service built exactly for "send form data straight to my inbox" on a site with no backend. No domain to verify, no DNS records, no environment variables.

1. Go to **[web3forms.com](https://web3forms.com)** and click **Create your Form**.
2. Sign up with **Continue with Email** (or Google, if you'd rather) — this is a real account with Web3Forms, since they now need one to manage your form(s) from a dashboard.
   - With email: type in the address that should receive new-order notifications, click **Send Verification Code**, then check that inbox for a short numeric code and enter it on the page (not a link to click — a code).
3. Once you're in, create a form (name it anything, e.g. "Harvest Hub Orders") — Web3Forms shows you an **Access Key** for it (looks like a UUID, e.g. `a1b2c3d4-...`). Copy it.
4. Open **`config.js`**, find `web3FormsAccessKey`, and paste your key in, replacing the placeholder text:
   ```js
   web3FormsAccessKey: "a1b2c3d4-your-real-key-here",
   ```
5. Redeploy (drag-and-drop the folder again, or `git push` if using Option B above).

That's it — every time a customer clicks "Payment is made," the browser sends the full order straight to Web3Forms, which emails it to the inbox you registered.

> ⚠️ **Is this key safe to leave visible in the code?** Yes — this is intentional, not an oversight. Web3Forms is specifically designed to have this key sitting in public front-end code (that's literally how it recognizes a submission belongs to your form). It's not able to read your email, send email as you, or do anything beyond triggering a notification to the inbox you registered it with. This is a different security model than something like the old `RESEND_API_KEY`, which genuinely needed to stay server-side.

**If order emails ever stop arriving:** open your browser's developer console (F12 → Console tab) while placing a test order and look for a failed request to `api.web3forms.com` — the error there will say why (e.g. an invalid access key). By design, the customer is never shown a scary error and always reaches the confirmation screen regardless — the form retries once automatically on a failed send, and the downloadable receipt (section 5D) still works even if the email fails, so a customer is never left with nothing.

---

## 4. Edit your menu, prices, images, and promo codes

Open **`config.js`**. It's heavily commented — every section explains itself. Quick summary:

- **Business name & logo** — `businessName` and `logoImage` control the header. Swap the file in `assets/` and update the path to change the logo.
- **Products** — edit `name`, `priceSGD`, and `images` for any item. Add/remove product entries the same way. Each product can also optionally have `description` (a short write-up shown under the price), `nutrition` (`{ kcal, protein, carbs, fat, fibre }` — `fibre` is optional, omit it for products with no fibre figure), and `allergens` (an array of strings). These render as a collapsible "Nutrition & macros" section on the product card — tap it to expand. Leaving any of the three out on a product just hides that part of its card; nothing breaks.
- **Images** — each product has an `images` **array**, not a single image. Give it 1 photo, or 2+ — if there's more than one, shoppers get small tap-through dots under the photo (used here for a food shot + the ingredients-label shot). Upload real photos into `assets/products/`, then list their filenames in the array, e.g. `images: ["assets/products/my-photo-1.jpg", "assets/products/my-photo-2.jpg"]`, or use full URLs to images hosted elsewhere.
- **Discounts** — two independent mechanisms, see section 5C for the full picture: `promoCodes` (targeted, customer types the code in) and `storeWideDiscount` (automatic, shown on every page, no code needed — currently "FirstOrder$20off"). Both support percentage-off, flat-amount-off, and an optional minimum spend.
- **Payment methods** — `payNowUen` is used to generate a fresh, exact-amount PayNow QR for every order (see section 5A). `bankTransfer` holds the bank name / account number / account name shown side-by-side with the QR as an alternative payment method.
- **Lead time / time slots / blocked dates** — `leadTimeDays`, `timeSlots`, and `blockedDeliveryDates` control the delivery-date rules described in section 5B.

After editing, redeploy (drag-and-drop the folder again, or `git push` if using Option B above).

**Current catalog status:** all 10 products in `config.js` are real menu items with real photos — no more placeholders. 4 chilled noodle SKUs (2 photos each: a food shot + the label shot) and 6 dessert SKUs (1 photo each).

---

## 5A. About the payment methods (PayNow + Bank Transfer, side by side)

**PayNow QR — now dynamic, exact amount, "scan and swipe."** Every time a customer reaches the payment step, the browser generates a brand-new PayNow QR **for that exact order total** — nothing is typed in manually, the amount is already baked into the QR (this uses your UEN `202521135G` and the vendored `vendor/qrcode.js` library, following the official EMVCo/SGQR PayNow payload format, entirely client-side — no server call, no external dependency at runtime).

- If, for any reason, the browser can't generate the dynamic QR (e.g. a script failed to load), the form automatically falls back to `assets/paynow-qr.png` — a permanent "any amount" QR the customer scans and types the amount into themselves. Customers are never stuck unable to pay.
- **Testing note:** I verified the QR-generation code thoroughly — built payloads for 18 different order amounts from $6 to $9,999.99, rendered each one, and decoded every rendered image back with an independent library to confirm it matches exactly. That process actually caught a real bug: my first choice of QR pixel density rendered technically-valid QR codes that didn't reliably decode for some amounts, so I increased it until all 18 passed reliably. **What I could not do is a real bank-app scan test** — please do one before relying on this for real payments.

**Bank Transfer — shown side-by-side as an alternative.** `config.js`'s `bankTransfer` object holds the bank name, account number, and account name shown on the payment page.
> ⚠️ **Please double-check `bankTransfer.accountName` in `config.js`.** You gave me the bank (OCBC Bank) and account number (604662809001) but not the account name, so I defaulted it to your business name ("Harvest Hub"). Confirm this exactly matches what's on your bank statement/passbook for that account — showing the wrong name to customers could cause confusion or a failed transfer.

**Which method did the customer use?** The payment page asks the customer to select PayNow or Bank Transfer before confirming — this is included in the order notification email so you know which channel (PayNow notifications vs. bank transfer activity) to check for the incoming payment.

## 5B. How the delivery date rule works

- "Today" is calculated in **Singapore time (UTC+8)**, not the visitor's device time zone — so the rule is consistent no matter where a customer's phone thinks it is.
- With `leadTimeDays: 3`, the earliest selectable date is **today + 3 days**; today, today+1, and today+2 are all disabled.
- **Weekends (Saturday & Sunday) are always blocked automatically** — no configuration needed.
- **Singapore public holidays are blocked** via the `blockedDeliveryDates` list in `config.js`, covering all of 2026 and 2027 (both years are officially gazetted by MOM already), including the "observed" substitute Monday whenever a holiday falls on a Sunday. **This list needs a yearly top-up** — MOM typically publishes the next year's public holidays around mid-June; add them to the array when they're out (a comment right above the list in `config.js` has the reminder).
- The date picker is a native browser date input, so it can't visually grey out specific blocked dates the way a custom calendar could — instead, picking a weekend, holiday, or too-soon date shows an inline error immediately (and again if you try to continue without fixing it).

## 5C. Discounts: targeted codes vs. the storewide discount

There are two independent discount mechanisms, for two different purposes — and yes, **you can always come back and ask for more of either, any time**, just by adding a line to `config.js` and redeploying.

**`promoCodes`** — targeted vouchers a customer has to type in themselves (see section 4 above). Use these for company-specific or one-off deals:

```js
COMPANYA20: { type: "flat", value: 20, minSpend: 150 },
```

**`storeWideDiscount`** — one discount, shown proactively on the Menu and Checkout pages, that applies automatically to every customer once the cart hits its minimum — no code needed. This is what's live right now, for broad marketing:

```js
storeWideDiscount: {
  label: "FirstOrder$20off",   // shown to customers exactly as written
  type: "flat",
  value: 20,
  minSpend: 150,
},
```

Customers see this as a banner on **both** the product-selection page and checkout — a nudge ("Spend $30.00 more to unlock FirstOrder$20off!") below the threshold, and a confirmation ("🎉 FirstOrder$20off applied automatically...") once they cross it. To turn it off entirely, set `storeWideDiscount: null`.

**How they interact:** a customer never gets both at once. If they've also entered a `promoCodes` voucher, they automatically get **whichever discount is bigger** — the storewide one, or their code. Nothing stacks. This is also why the demo code changed from `FLAT20` to **`FLAT30`** (now `$30 off at $200 spend`) — keeping it identical to the new storewide discount would have made the two indistinguishable in a test order.

**A few things worth knowing, since there's no database:**
- **"Which company used a code" is just the Company Name field.** There's no code-to-company enforcement for `promoCodes` — anyone who has the code can type it in. You'll see which company actually redeemed it from the **Company Name** field already collected in Step 3, shown right next to the promo/discount info in the order notification email. `storeWideDiscount` has no such concept — it's for everyone by design.
- **Nothing here tracks "used once."** If a `promoCodes` voucher should only ever be redeemed once, the workflow is manual: watch for it in an order email, then delete that line and redeploy so it can't be reused. A standing code (like `SAVE10`) can just stay indefinitely.
- **One `promoCodes` code per order, no stacking with other codes**, and codes aren't case-sensitive (`companya20` and `COMPANYA20` both match).
- **`minSpend` is optional** on both — leave it out for a code/discount with no minimum (like the demo `SAVE10`).

## 5D. The downloadable receipt

Right after a customer clicks "Payment is made," the confirmation screen shows a **Download Receipt** button. Clicking it builds a one-page PDF **entirely in the browser** (via the vendored `jspdf.umd.min.js` — no server involved) with the business name, customer/delivery details, itemized order, discount, final total, and payment method, then triggers a normal browser download.

- **Works even if the order email fails.** The receipt doesn't depend on Web3Forms or any network call at all — it's generated from the same order data already sitting in the page, so it's available even with no internet connection at that moment.
- **Only available during that session.** There's no database, so once the customer closes the tab or reloads the page, that order's data is gone — they can't come back later and re-download the same receipt from this site. If a customer needs a copy after the fact, the order notification email (section 3) is the durable record on your end; you'd resend a copy yourself if asked.
- **Filename** is `{BusinessName}-Receipt-{delivery date}.pdf`, e.g. `Harvest-Hub-Receipt-2026-07-24.pdf`.
- Tested against a worst-case order (all 10 menu items at once) to confirm everything fits cleanly on one page — it does, with room to spare.

---

## 6. Design decisions & things worth knowing

- **No database at launch, by design.** The order notification email *is* your order record. If you outgrow this and want a durable, searchable record (Airtable, Google Sheets, a real database), that would mean adding a small server-side piece — the natural place to send the order data alongside the Web3Forms call is inside `submitOrder()` in `app.js`, where the full order details are already assembled.
- **Custom quantity always wins.** If a product's custom-quantity field is > 0, it overrides that product's dropdown value, exactly as specified. Clearing the custom field back to 0 hands control back to the dropdown.
- **Promo codes never block checkout.** An invalid code shows a small inline message but never prevents continuing, per the brief. Only one code can be applied at a time (no stacking).
- **Designation field.** Controlled by the "Is this for an office event/catering order?" toggle, **defaulting to Yes**. When on, the field is shown and required; toggling it off hides the field and skips the requirement.
- **Weekends and Singapore public holidays are blocked** for delivery, on top of the 3-day lead time (see section 5B).
- **The confirmation screen always shows once "Payment is made" is clicked.** This is intentional: a customer who has just paid shouldn't be shown a scary error if the notification email has a hiccup. See section 3 for how to check whether an email actually went out.
- **Multiple photos per product.** Each product's `images` array can hold any number of photos; 2+ shows small tap dots under the image, and the photo can also be swiped left/right on a touchscreen (more reliable on mobile than precisely tapping a small dot). If a product is ever added with an empty/missing `images` array, `assets/products/no-image-placeholder.svg` is shown automatically as a visible reminder to add photos, rather than a broken image icon.
- **Source photos get resized before upload.** Camera photos straight off a phone or DSLR are often 5-20MB — way too large for a mobile order form. Photos in this repo were resized to a 1400px long edge and compressed to roughly 150-250KB each; do the same for any new photos you add (any free image resizer / "compress image" tool works).
- **$0.00 orders skip payment entirely.** If a promo code fully cancels out the total (e.g. a flat discount larger than the subtotal), the payment step shows "no payment needed" instead of a QR/bank transfer for zero dollars, and the button becomes "Confirm Order." The notification email still gets sent either way — you still need to know about and prepare the order.
- **Both the order email and the receipt PDF are generated client-side, on purpose.** Web3Forms is explicitly designed to be called from the browser rather than a server (calling it from a backend actually gets blocked without a paid plan) and the receipt has no reason to need a server round-trip when all its data is already in the page. The upside: fewer moving parts, nothing to misconfigure on a server, and both features keep working even if Netlify itself has a bad day.

---

## 7. Local preview (optional, for developers)

No build step is required, but opening `index.html` directly via `file://` will fail (browsers block `fetch` calls from `file://` origins). Since this site has no backend to emulate anymore, any static file server works — e.g. from inside this folder:

```bash
python3 -m http.server 8000
```

then open `http://localhost:8000`. (The [Netlify CLI](https://docs.netlify.com/cli/get-started/)'s `netlify dev` also still works fine if you already have it installed, but it's no longer necessary — there's no function for it to run locally.)
