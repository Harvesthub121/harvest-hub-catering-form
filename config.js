/**
 * ============================================================================
 *  BUSINESS CONFIG — EDIT THIS FILE ONLY
 * ============================================================================
 *
 *  Everything a non-developer needs to change lives in this one file:
 *    1. Business name & logo
 *    2. Products (name, price, photos)
 *    3. Promo codes (targeted, customer types them in) + a storewide
 *       discount (automatic, no code needed — good for broad marketing)
 *    4. Payment methods — PayNow (UEN) + Bank Transfer details
 *    5. Delivery lead time, time slots, and blocked dates (weekends are
 *       always blocked automatically; public holidays are listed and need
 *       a yearly top-up — see the note above blockedDeliveryDates below)
 *
 *  HOW TO EDIT
 *  -----------
 *  - Text goes between quotes, e.g. name: "New Product Name"
 *  - Prices are plain numbers, no currency symbol, e.g. priceSGD: 45.50
 *  - Don't remove commas between entries.
 *  - After saving, re-deploy to Netlify (drag-and-drop the folder again, or
 *    push to your connected Git repo) for changes to go live.
 *
 *  IMAGES
 *  ------
 *  - Each product has an "images" ARRAY — 1, 2, or more photos are all fine.
 *    Shoppers see the first photo by default, with small dots under the
 *    photo to tap through to the rest if there's more than one.
 *  - Put your real photos in the assets/products/ folder, then list their
 *    filenames, e.g. images: ["assets/products/my-photo-1.jpg", "assets/products/my-photo-2.jpg"]
 *  - You can also use a full web URL instead of a local file.
 *  - Recommended: square-ish or portrait photos, at least 800px on the long
 *    edge. Large camera photos (multiple MB) should be resized before
 *    uploading — huge images will slow the form down on mobile data.
 *
 *  NOTE ON THE NOTIFICATION EMAIL ADDRESS
 *  ---------------------------------------
 *  The address that actually receives order emails is set separately, in
 *  Netlify's environment variables (NOTIFICATION_EMAIL) — NOT here. This is
 *  intentional: keeping it server-side means a customer's browser can never
 *  tamper with where order notifications are sent. See README.md for setup.
 *  The value below is just displayed for your own reference.
 * ============================================================================
 */

window.CATERING_CONFIG = {

  // --------------------------------------------------------------------
  // 1. BUSINESS INFO
  // --------------------------------------------------------------------
  businessName: "Harvest Hub",
  currency: "SGD",
  currencySymbol: "S$",

  // Shown in the page header. Swap the file in assets/ and update the path
  // here to change it.
  logoImage: "assets/harvest-hub-logo.jpg",

  // --------------------------------------------------------------------
  // 1B. ORDER NOTIFICATION EMAIL (via Web3Forms)
  // --------------------------------------------------------------------
  // This is how you get an email every time a customer confirms payment.
  // Powered by Web3Forms (web3forms.com) — a free service made exactly
  // for "send form data straight to my inbox" on a site with no backend.
  //
  // SETUP (about 2 minutes, no coding):
  //   1. Go to https://web3forms.com and enter the email address that
  //      should receive new-order notifications (any inbox works — no
  //      domain verification, no DNS records, unlike the old Resend setup).
  //   2. Check that inbox for a confirmation email and click the link.
  //   3. Web3Forms shows you an "Access Key" (looks like a UUID) — copy
  //      it and paste it below, replacing the placeholder text.
  //   4. Redeploy (drag-and-drop the folder again, or git push).
  //   That's it — no environment variables, no Netlify configuration.
  //
  // This key is NOT a traditional secret. Web3Forms is specifically
  // designed to have this key sitting in a website's public front-end
  // code — that's how it recognizes a submission belongs to your form.
  // It can't be used to read your email or do anything besides trigger a
  // notification to the inbox you registered it with.
  web3FormsAccessKey: "PASTE-YOUR-WEB3FORMS-ACCESS-KEY-HERE",

  // --------------------------------------------------------------------
  // 2. PRODUCTS
  //    Real menu — chilled noodles range + desserts range (10 real SKUs
  //    total, matching the original menu size).
  //
  //    Each product can optionally include:
  //      - description: a short write-up shown under the price.
  //      - nutrition: { kcal, protein, carbs, fat, fibre } -- all in grams
  //        except kcal. "fibre" is OPTIONAL; omit it entirely for products
  //        with no fibre figure (it just won't show a pill for it).
  //      - allergens: an array of strings, e.g. ["Gluten", "Dairy"].
  //    Leave out description/nutrition/allergens entirely on a product to
  //    just hide that part of the card -- nothing breaks.
  // --------------------------------------------------------------------
  products: [
    {
      id: "sku-hcs-breast",
      name: "Hainanese Chicken Somen (Breast)",
      priceSGD: 10.00,
      images: [
        "assets/products/hainanese-chicken-somen-1-topshot.jpg",
        "assets/products/hainanese-chicken-somen-2-label.jpg",
      ],
      description: "Poached chicken breast over chilled somen with chye sim, cucumber and scallion in a savoury soy-oyster dressing. Net 475g.",
      nutrition: { kcal: 550, protein: 37, carbs: 62, fat: 10 },
      allergens: ["Gluten", "Soy", "Sesame", "Nuts", "Egg", "Fish", "Shellfish", "Dairy"],
    },
    {
      id: "sku-hcs-thigh",
      name: "Hainanese Chicken Somen (Thigh)",
      priceSGD: 10.50,
      images: [
        "assets/products/hainanese-chicken-somen-1-topshot.jpg",
        "assets/products/hainanese-chicken-somen-2-label.jpg",
      ],
      description: "Juicy chicken thigh over chilled somen with chye sim, cucumber and scallion in a savoury soy-oyster dressing. Net 475g.",
      nutrition: { kcal: 575, protein: 35, carbs: 62, fat: 14 },
      allergens: ["Gluten", "Soy", "Sesame", "Nuts", "Egg", "Fish", "Shellfish", "Dairy"],
    },
    {
      id: "sku-thai-beef",
      name: "Thai Beef Salad Glass Noodles",
      priceSGD: 12.00,
      images: [
        "assets/products/thai-beef-glass-noodles-1-topshot.jpg",
        "assets/products/thai-beef-glass-noodles-2-label.jpg",
      ],
      description: "Beef flank with glass noodles, cherry tomato, cucumber, mint and peanuts in a zesty Thai lime dressing. Net 450g.",
      nutrition: { kcal: 485, protein: 35, carbs: 61, fat: 15 },
      allergens: ["Gluten", "Soy", "Sesame", "Nuts", "Egg", "Fish", "Shellfish", "Dairy"],
    },
    {
      id: "sku-yuzu-prawn-udon",
      name: "Mentaiko Yuzu Glazed Prawn Udon",
      priceSGD: 13.00,
      images: [
        "assets/products/yuzu-prawn-udon-1-topshot.jpg",
        "assets/products/yuzu-prawn-udon-2-label.jpg",
      ],
      description: "Prawn and broccoli over chilled udon in a creamy yuzu-mentaiko sauce with tobiko and crispy seaweed. Net 470g.",
      nutrition: { kcal: 530, protein: 28, carbs: 59, fat: 19 },
      allergens: ["Gluten", "Soy", "Sesame", "Nuts", "Egg", "Fish", "Shellfish", "Dairy"],
    },
    {
      id: "sku-strawberry-cheesecake-yogurt",
      name: "Strawberry Cheesecake High Protein Yoghurt",
      priceSGD: 8.00,
      images: ["assets/products/strawberry-cheesecake-protein-yogurt.jpg"],
      description: "Dessert-style high-protein yoghurt — 25g protein, tastes like cheesecake.",
      nutrition: { kcal: 230, protein: 25, carbs: 24, fat: 5, fibre: 2 },
      allergens: ["Dairy"],
    },
    {
      id: "sku-choc-banana-chia",
      name: "Chocolate Banana Chia Pudding",
      priceSGD: 8.00,
      images: ["assets/products/chocolate-banana-chia-pudding.jpg"],
      description: "Rich cacao chia pudding layered with banana. Fibre-packed and filling.",
      nutrition: { kcal: 300, protein: 10, carbs: 40, fat: 11, fibre: 9 },
      allergens: ["Dairy"],
    },
    {
      id: "sku-acai-yoghurt-swirl",
      name: "Acai Yoghurt Swirl",
      priceSGD: 7.50,
      images: ["assets/products/acai-yoghurt-swirl.jpg"],
      description: "Smooth açaí blended into creamy yoghurt, swirled and ready to eat.",
      nutrition: { kcal: 280, protein: 12, carbs: 38, fat: 8, fibre: 6 },
      allergens: ["Dairy"],
    },
    {
      id: "sku-apple-almond-muesli",
      name: "Apple Almond Museli",
      priceSGD: 7.00,
      images: ["assets/products/apple-almond-muesli.jpg"],
      description: "Toasted almond muesli with apple, soaked for a soft overnight crunch.",
      nutrition: { kcal: 340, protein: 11, carbs: 52, fat: 11, fibre: 7 },
      allergens: ["Gluten", "Tree nuts", "Dairy"],
    },
    {
      id: "sku-blueberry-coconut-oats",
      name: "Blueberry Coconut Flakes Overnight Oats",
      priceSGD: 6.00,
      images: ["assets/products/blueberry-coconut-overnight-oats.jpg"],
      description: "Rolled oats soaked in greek yoghurt with blueberries, coconut flakes and chia. Net 230g.",
      nutrition: { kcal: 275, protein: 11, carbs: 38, fat: 7 },
      allergens: ["Gluten", "Soy", "Sesame", "Nuts", "Egg", "Fish", "Shellfish", "Dairy"],
    },
    {
      id: "sku-strawberry-cacao-oats",
      name: "Strawberry Cacao Nibs Overnight Oats",
      priceSGD: 6.00,
      images: ["assets/products/strawberry-cacao-nibs-overnight-oats.jpg"],
      description: "Rolled oats soaked in greek yoghurt with strawberries, cacao nibs and chia. Net 230g.",
      nutrition: { kcal: 280, protein: 11, carbs: 37, fat: 8 },
      allergens: ["Gluten", "Soy", "Sesame", "Nuts", "Egg", "Fish", "Shellfish", "Dairy"],
    },
  ],

  // --------------------------------------------------------------------
  // 3. PROMO CODES  (this is how you issue voucher/discount codes yourself)
  //    - type: "percent"  -> value is a % taken off the subtotal (e.g. 10 = 10%)
  //    - type: "flat"     -> value is a flat SGD amount taken off (e.g. 20 = $20)
  //    - minSpend         -> OPTIONAL. If set, the code only applies once the
  //                          subtotal reaches this amount. Below it, the
  //                          customer sees "add $X more to use this code" —
  //                          it is NOT rejected outright, it just activates
  //                          automatically once they add enough to the cart.
  //                          Leave this out entirely for a no-minimum code.
  //    - Codes are matched without case-sensitivity (save10 = SAVE10).
  //    - To deactivate a code, delete its line (or comment it out with //).
  //    - To issue a NEW code (e.g. for a specific company): copy a line,
  //      rename the key to whatever code you want customers to type (e.g.
  //      COMPANYA20), and set value/minSpend. No other file needs touching
  //      — just add the line here and redeploy.
  //    - Only ONE code can be applied per order (no stacking).
  //    - There's no database, so nothing here tracks "used once" or which
  //      company redeemed a code automatically. If a code should only ever
  //      be used once (e.g. a one-off company voucher), your workflow is:
  //      give that company their unique code, watch for it in the order
  //      emails (the customer's Company Name field is right there in the
  //      same email), and delete the line here once it's been used so it
  //      can't be reused. Reusable codes (e.g. a standing SAVE10) can just
  //      stay forever.
  // --------------------------------------------------------------------
  promoCodes: {
    SAVE10:  { type: "percent", value: 10 },                        // 10% off, no minimum
    FLAT30:  { type: "flat",    value: 30, minSpend: 200 },         // $30 off, only once subtotal reaches $200
  },

  // --------------------------------------------------------------------
  // 3B. STOREWIDE DISCOUNT  (no code needed — applies to every customer)
  //    Unlike promoCodes above (which a customer has to type in), this
  //    discount is shown proactively on the Menu and Checkout pages and
  //    applies automatically the moment the cart reaches minSpend. Use
  //    this for broad promotions (e.g. marketing a "$20 off your first
  //    $150 order" campaign across every channel), and use promoCodes for
  //    targeted ones (e.g. a specific company's voucher).
  //
  //    - "label" is exactly what customers see (kept verbatim, not
  //      reformatted) — e.g. "FirstOrder$20off".
  //    - Same type/value/minSpend shape as promoCodes above.
  //    - If a customer ALSO has a promoCodes voucher applied, they get
  //      whichever discount is larger — this one and their code never
  //      stack on top of each other.
  //    - To turn this off entirely, set it to null:
  //        storeWideDiscount: null,
  // --------------------------------------------------------------------
  storeWideDiscount: {
    label: "FirstOrder$20off",
    type: "flat",
    value: 20,
    minSpend: 150,
  },

  // --------------------------------------------------------------------
  // 4. PAYMENT METHODS — PayNow QR (dynamic, exact amount) + Bank Transfer
  // --------------------------------------------------------------------
  // Your UEN. Used to generate a FRESH PayNow QR in the browser for every
  // single order, with that order's exact Final Total already built into
  // the QR — the customer scans and just confirms/swipes, no typing an
  // amount. (Generated client-side using the vendor/qrcode.js library +
  // the official EMVCo/SGQR PayNow payload format.)
  payNowUen: "202521135G",

  // Fallback ONLY: if the browser can't generate the dynamic QR for any
  // reason (e.g. JavaScript error), this pre-made "any amount, type it in
  // yourself" QR is shown instead, so a customer is never stuck unable to
  // pay. This one has no expiry and doesn't need regenerating.
  payNowQrFallbackImage: "assets/paynow-qr.png",

  // Bank transfer — shown side-by-side with the PayNow QR as an
  // alternative payment method.
  // >>> IMPORTANT: "accountName" below defaults to your business name
  // >>> (Harvest Hub) since that wasn't specified separately. Please check
  // >>> this EXACTLY matches the name on your bank statement/passbook for
  // >>> this account, and correct it here if not — an incorrect account
  // >>> name shown to customers could cause confusion or failed transfers.
  bankTransfer: {
    bankName: "OCBC Bank",
    accountNumber: "604662809001",
    accountName: "Harvest Hub",
  },

  // --------------------------------------------------------------------
  // 5. DELIVERY RULES
  // --------------------------------------------------------------------
  // Minimum number of full days of lead time required before the earliest
  // selectable delivery date. Example: leadTimeDays = 3 means if a customer
  // fills the form on Monday, the earliest they can choose is Thursday.
  leadTimeDays: 3,

  // Available delivery time slots (shown in this exact order).
  timeSlots: ["10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM"],

  // The message shown under the date picker.
  leadTimeNote: "*3 days lead time is required for food preparation.",

  // Weekends (Saturday & Sunday) are always blocked automatically — no
  // need to list them here.
  weekendHolidayNote: "Delivery is available on weekdays only (Mon-Fri), excluding public holidays.",

  // Singapore public holidays to block, as "YYYY-MM-DD" strings. Covers
  // 2026 and 2027 (both are officially gazetted by MOM as of this list).
  // Includes the "observed" substitute Monday whenever a holiday falls on
  // a Sunday (e.g. National Day 2026 falls on a Sunday, so both 9 Aug 2026
  // AND the observed 10 Aug 2026 are listed).
  //
  // >>> MAINTENANCE: MOM usually publishes next year's list around mid-June
  // >>> (see mom.gov.sg/employment-practices/public-holidays). Add next
  // >>> year's dates to this array each year, ideally before December.
  blockedDeliveryDates: [
    // 2026
    "2026-01-01", // New Year's Day
    "2026-02-17", // Chinese New Year
    "2026-02-18", // Chinese New Year
    "2026-03-21", // Hari Raya Puasa
    "2026-04-03", // Good Friday
    "2026-05-01", // Labour Day
    "2026-05-27", // Hari Raya Haji
    "2026-05-31", // Vesak Day
    "2026-06-01", // Vesak Day (observed)
    "2026-08-09", // National Day
    "2026-08-10", // National Day (observed)
    "2026-11-08", // Deepavali
    "2026-11-09", // Deepavali (observed)
    "2026-12-25", // Christmas Day
    // 2027
    "2027-01-01", // New Year's Day
    "2027-02-06", // Chinese New Year
    "2027-02-07", // Chinese New Year
    "2027-02-08", // Chinese New Year (observed)
    "2027-03-10", // Hari Raya Puasa
    "2027-03-26", // Good Friday
    "2027-05-01", // Labour Day
    "2027-05-17", // Hari Raya Haji
    "2027-05-20", // Vesak Day
    "2027-08-09", // National Day
    "2027-10-28", // Deepavali
    "2027-12-25", // Christmas Day
  ],
};
