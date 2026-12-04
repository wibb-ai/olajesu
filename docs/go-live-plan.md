# Go-live plan: taking meal-prep orders on olajesu.com

Everything needed before the live site takes its first paid Order, in the order it has to happen. Anything not listed here can wait until after launch (see the end).

Owners: **You** (only you can do it: accounts, payments, legal, keys), **Kitchen** (you and the team, in Admin), **Claude** (building and testing).

Claude never types keys or passwords. You add every secret in Vercel yourself.

---

## Stage 1: Start the slow jobs (this week)

These take days or weeks to come through, so start them first. None of them depends on anything else.

- [x] **You: register with Manchester City Council** as a food business. Done. The inspection visit hasn't happened yet, but you can trade while you wait for it.
- [ ] **You: ask the council two questions now, by phone or email.** Is a 2-day shelf life right for these Meals, and how do your labels need to look? Don't wait for the visit to ask.
- [ ] **You: open a Stripe account** for the company and complete Stripe's business and bank checks. Live payments stay switched off until these are done.
- [ ] **You: verify olajesu.com in Resend** by adding the DNS records Resend gives you. Until then, the site can't email customers their order confirmation, which the law requires.
- [ ] **You: pay the ICO data protection fee** at ico.org.uk and keep the registration number.
- [ ] **You: upgrade Vercel to Pro.** The free plan isn't allowed for a business.
- [ ] **You (optional): apply for Google Business Profile API access** ([steps](google-business-profile-access.md)). It doesn't block launch.

## Stage 2: Finish the build (Claude): done

- [x] **Homepage placeholders hidden.** "Our story" and "Customer stories" show only once you add them in Admin > Help, Terms and Privacy. Only add real reviews, given with the customer's permission.
- [x] **Launch checklist on the Admin dashboard**, for the Master admin. It ticks itself off as things are set up, and never shows a key's value. On the preview it checks the preview's Vercel settings; Production is checked on the live site.
- [x] **Clear test data page** at /kitchen/clear-test-data, for the Master admin. Pick a date, see exactly what would go, then confirm. It deletes:
  - test Orders
  - Customers left with no Orders
  - Login links
  - food safety records, unless you tick to keep them

  Test staff logins are switched off, never deleted. It stops working for good once a real card payment comes in.

## Stage 3: Test a real order on the preview

Needs Stripe test keys from Stage 1. No real money moves.

- [ ] **You: in Vercel, add these for Preview only:**
  - `STRIPE_SECRET_KEY` (a test key, `sk_test_…`)
  - `STRIPE_WEBHOOK_SECRET`, from a Stripe test webhook pointing at the preview. Claude will tell you which address.
  - `CRON_SECRET`, any long random string
  - `ORDERS_EMAIL_FROM` set to `OlaJesu <orders@olajesu.com>` (needs Resend verified)
- [ ] **Claude: run a full test order on the preview.** Check every step:
  - checkout
  - payment confirmed
  - the confirmation email
  - the Order in Admin
  - the Cut-off lists email
  - the kitchen screens
  - cancelling before the Cut-off, with the refund landing in Stripe
  - a part refund from the Order's kitchen page

  Claude fixes anything that breaks.

## Stage 4: Set up the shop in Admin (Kitchen)

You can do this any time before launch, on the preview, because the preview and the live site share the same data.

- [ ] **The menu:** check every Meal, Option, Add-on, price and Pack. Do the **Allergen check** on each Meal; a Meal without one can't go on sale.
- [ ] **Delivery settings:**
  - delivery days and Cut-offs
  - postcode areas and fees
  - Collection from Mary Street (on or off)
  - the delivery window
  - what happens if no one is in

  Then untick **Draft**.
- [ ] **Kitchen emails:** set the Kitchen inbox address.
- [ ] **Help, Terms and Privacy:**
  - enter the company name, number and registered office, and the ICO number
  - read all three pages and change anything that isn't right
  - have a solicitor or a template service check the Terms and Privacy notice
- [ ] **Staff:** create a login for each person, then the Kitchen team on the Team screen, with their certificates.
- [ ] **Food safety settings:** your Kitchen days and your fridge and freezer units.

## Stage 5: Launch day

Only once the Stage 3 test has passed and the Admin Launch checklist is all ticked (apart from the Production settings below). The council inspection doesn't have to have happened.

- [ ] **You: in Vercel, add these for Production:**
  - `PAYLOAD_SECRET` (a new long random string, not the preview one)
  - `STRIPE_SECRET_KEY` (the **live** key)
  - `STRIPE_WEBHOOK_SECRET`, from a live webhook pointing at `https://olajesu.com/api/stripe/webhook`
  - `CRON_SECRET`
  - `ORDERS_EMAIL_FROM`
  - `NEXT_PUBLIC_SERVER_URL=https://olajesu.com`
  - `SHOP_ENABLED=true`
- [ ] **You: reset the Neon database password** (Vercel picks up the new one automatically). It's also worth turning on database branches so previews stop sharing the live data.
- [ ] **You: clear the test data** at /kitchen/clear-test-data (linked from the Launch checklist). Check the list it shows, then confirm.
- [ ] **Claude: open the pull request** from `meal-prep-ordering` into `main`. **You merge it.** Vercel builds the live site, applying the database changes first.
- [ ] **Claude and you: final check on the live site.**
  - The homepage, a Meal page, the Allergen table and the Help, Terms and Privacy pages all load.
  - The old catering links still work.
  - You place one small real Order and refund it from its kitchen page.
- [ ] **You: check Google.** Your Google Business Profile should link to olajesu.com.

## Can wait until after launch

- The food hygiene rating, which comes from the council's inspection visit. Once you have it, Claude adds it to the site's footer with a link to its page on the Food Standards Agency site.
- Meal photos. The shop works without them, but add them soon, because they help sales.
- The Google Business Profile connection (once Google approves you).
- Your founder story and real customer reviews (the sections appear once added).
- Subscriptions (phase 2).
- Two-step login for Kitchen staff, delivery-day text messages, and delivery time slots.
- Seeing refunds made in the Stripe dashboard on our side. Until then, always refund from the kitchen screens.
- Uploading staff certificates.
- A cookie banner, which is only needed once marketing tracking is added.
