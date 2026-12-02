# Admin demo script (client, Thu 2026-12-03)

Story: "Build course, build site, sell it, manage people + team." ~20 min. Space: Old-Time Fiddle.

## Before demo (10 min)

1. Production build, not `pnpm dev` (dev compiles each page on first click = slow, no prefetch): `pnpm build && pnpm start`. Stop `pnpm dev` first (same port). Open `http://fiddle.localhost:3000/studio`.
   Click every demo page once before the call.
2. Window A: sign in qa-owner@test.dev (admin side).
3. Window B (private window): sign in qa-member@test.dev (student side). Use to show result of each admin action.
4. Have a second email ready for "add person", e.g. `client-demo-1@test.dev` (new email = sign-in link shown).

## 1. Content — Studio > Programs (5 min)

Studio = own admin shell: side nav left, no site header links or footer. "View site" (top bar, right) opens the public site.

1. Click program "Old-Time Fiddle: First Tunes".
2. Show cover image + "Save program".
3. Curriculum: "Add module", then "Add lesson". Open lesson: video, text, files, quiz.
4. Reorder with "Move up" / "Move down".
5. "Program colours": per-program theme.
6. Window B: student sees new lesson in library.

Also there: Communities, Coaching, Podcasts, Downloads (same pattern: create, edit, publish).

## 2. Site — Studio > Site + Branding (5 min)

1. Site: list of pages + blog posts. "Add page".
2. Open page "About": "Add section", edit text/image, "Hide", "Duplicate", "Move up".
3. Preview, then "Publish changes". Open public page to show it live.
4. "Edit navigation": header + footer links.
5. Branding: colours, fonts, "Save branding". Whole site changes. Hard-to-read colour: warning + "Use readable colours".
6. "Header and icon": site title, "Header shows" (Logo / Site title / both), logo, browser icon.

## 3. Sell — Offers, Coupons, Payments (4 min)

1. Offers: one offer = one or more products, price, checkout link `/checkout/<slug>`.
2. Coupons: percent/amount off, code + share link.
3. Payments: PayPal connection (sandbox now, live later).
4. Customers: orders, subscriptions, contacts, "Export CSV".

## 4. People — Studio > People (3 min)

1. "Add a person": name, email, offer. "Add person".
2. New email: sign-in link appears. Copy, send to them (no email provider yet). Existing account: access only, no link.
3. Click "Manage": shows every product they have + where access came from.
4. "Grant an offer": pick offer, "Grant".
5. "Revoke" on one product: confirm dialog, access gone now.

## 5. Team — Studio > Team (2 min)

1. Add someone: name, email, role (Admin, Assistant, Support).
2. Roles: Admin = all except payments. Assistant = content, site, community moderation. Support = People, Customers, comment moderation.
3. Change role with dropdown + "Save". "Remove" with confirm.

## 6. Student side (Window B, 2 min)

1. Top bar: Library link, bell (unread count), account menu: Settings (Profile, Account, Notifications, Billing).
2. Post: "Reply" opens reply box. "Add reaction": any emoji, search (needs internet).
3. Checkout for owned course: "You already have access" + "Open your library".

## 7. Community moderation (optional, 2 min)

1. Studio > Communities > "Front Porch": channels, events, reports.
2. Window B: post. Window A: hide/lock from post menu.

## Not ready yet (say if asked)

- Email sending (sign-in links shown on screen instead). Needs email provider.
- Own domain per instructor. Needs platform domain.
- Live payments. Sandbox only now.
- Adding a product to an offer does not reach people who already bought it.
