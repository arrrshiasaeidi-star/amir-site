# AMIR Fashion Center

Persian RTL clothing storefront with product variants, cart, pro-forma orders and an admin panel.

## Current architecture
- Static storefront: `index.html`, `style.css`, `app.js`
- Cloudflare Worker API: `worker.js`
- Cloudflare D1 database: `amir-db`
- Admin password and token salt remain Cloudflare Worker secrets. Never commit them.

## One-time database migration
The original database already contains the `products` table. Before using the new ordering features, run **`schema_v2.sql` once** against the existing remote D1 database named `amir-db` (Cloudflare Dashboard → Workers & Pages → D1 → amir-db → Console, or Wrangler D1 execute). This adds product price, image gallery, variants and active flag, and creates orders/settings tables. Do not run this ALTER migration twice.

Existing product rows are preserved. Set a price and at least one color/size/stock variant for each product in the admin panel.

## Worker configuration
Keep the existing Worker secrets `ADMIN_PASSWORD` and `TOKEN_SALT` unchanged. The Worker binding in `wrangler.toml` points to the existing `amir-db` database. Deploy `worker.js` after applying the database migration.

## First admin setup
1. Open the storefront and use the gear icon.
2. Sign in with the existing admin password.
3. In Settings, enter the shop cardholder, card number, and WhatsApp Business number (international digits, e.g. 98912...).
4. Add products with price, photos, and color/size/stock combinations.

## Order flow
Customers submit contact and delivery address details. The server calculates totals from saved product prices and creates a pro-forma order. The invoice shows the saved card details and opens WhatsApp with order details; customers must attach their transfer receipt manually. Payment is **not** automatically verified; the admin must verify the transfer and update order status.

Shipping cost is not yet calculated automatically. The displayed total is the merchandise subtotal; configure shipping instructions in Settings and confirm the shipping amount with the customer before payment.

## Important
- Image uploads are limited in the browser to keep each stored image within D1 value-size limits.
- Orders currently check stock at submission but do not reserve or decrement stock. Confirm stock before accepting payment.
- The checkout stores customer personal data in D1; restrict access to the Worker admin secret and keep the repository free of customer data.
