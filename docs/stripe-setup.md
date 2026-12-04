# Setting up Stripe

Two passes: **test mode first**, which takes no real money and is used for the full test on the preview (go-live plan Stage 3), then **live mode** on launch day (Stage 5).

You copy every key yourself, straight from Stripe into Vercel. Don't paste keys into chat, email or WhatsApp, Claude included.

---

## Part 1: The account (do this now, it takes a few days)

1. Sign up at https://dashboard.stripe.com/register with the business email.
2. Click **Activate payments** and fill in:
   - **Business type:** Company, using the company name and number exactly as on Companies House.
   - **Directors and owners:** each director, with their ID when asked.
   - **What you sell:** prepared meals for delivery and collection in Manchester. Website: `https://olajesu.com`.
   - **Bank account:** the company bank account payouts go to.
3. Stripe may ask for more documents over the next few days. Check the email and the dashboard banner. Live payments stay off until Stripe approves the account; test mode works straight away.

## Part 2: Account settings (any time)

In **Settings** (the cog, top right):

- [ ] **Business > Public details:**
  - **Statement descriptor:** `OLAJESU`, which is what appears on customers' bank statements
  - **Support email and phone:** the ones customers should use
  - **Website:** `https://olajesu.com`
- [ ] **Branding:** upload the logo and set the brand colour to the site's green, `#1B4332`. This styles the checkout page.
- [ ] **Payments > Payment methods:** keep these **on**:
  - Cards
  - Apple Pay
  - Google Pay
  - Link

  Turn **off** anything that takes days to settle, such as **Bacs Direct Debit** or other bank debits. The site only waits for instant payments, so those Orders would sit unpaid.
- [ ] **Customer emails:** turn **off** "Successful payments" receipts. The site already sends its own Order confirmation, so Stripe's would be a duplicate.
- [ ] **Team:** add anyone else who needs the dashboard, with the lowest role that does the job.

## Part 3: Test mode for the preview (Stage 3)

Turn on **Test mode** using the switch at the top of the dashboard. Everything in this part is in test mode.

### 3a. Let Stripe through Vercel's preview protection

Preview links need a Vercel sign-in, which Stripe can't do, so it needs a bypass.

1. In Vercel: **olajesu > Settings > Deployment Protection > Protection Bypass for Automation**.
2. Click **Add a secret** (or **Generate**) and copy the value. Treat it like a password.

### 3b. Add the test webhook

1. In Stripe (test mode): **Developers > Webhooks > Add endpoint**, sometimes shown as **Add destination**.
2. **Endpoint URL**: the address below with your bypass secret from 3a pasted at the end:
   `https://olajesu-git-meal-prep-ordering-sammywibs-projects.vercel.app/api/stripe/webhook?x-vercel-protection-bypass=PASTE_THE_SECRET_HERE`
3. **Events to send**: choose exactly these three:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.expired`
4. Save, then click **Reveal** under **Signing secret** and copy it (it starts `whsec_`).

### 3c. Put the test keys in Vercel

In Vercel: **olajesu > Settings > Environment Variables**. For each one below, tick **Preview** only, not Production:

| Name | Value |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe test mode: **Developers > API keys > Secret key** (starts `sk_test_`) |
| `STRIPE_WEBHOOK_SECRET` | The signing secret from 3b (starts `whsec_`) |
| `CRON_SECRET` | Any long random string, e.g. from a password generator |
| `ORDERS_EMAIL_FROM` | `OlaJesu <orders@olajesu.com>` (needs olajesu.com verified in Resend) |

Mark the first three as **Sensitive**.

Then tell Claude. Vercel only picks up new settings on the next build, so Claude starts one and runs the full test order (go-live plan Stage 3). Test payments use Stripe's test cards, such as `4242 4242 4242 4242` with any future date and any CVC.

## Part 4: Live mode on launch day (Stage 5)

Only once Stripe has approved the account.

1. Turn **Test mode off**.
2. **Developers > Webhooks > Add endpoint** with:
   - **URL:** `https://olajesu.com/api/stripe/webhook`. The custom domain needs no bypass.
   - **Events:** the same three as in 3b.

   Copy the new signing secret.
3. In Vercel, add these for **Production** only:
   - `STRIPE_SECRET_KEY`: the **live** secret key (starts `sk_live_`)
   - `STRIPE_WEBHOOK_SECRET`: the live signing secret
4. Carry on with the rest of Stage 5 in the go-live plan.

The site refuses to run with a live key anywhere but Production, so a live key put on the preview by mistake can't take real money.

## After launch

- **Refunds:** always refund from the Order's page in the kitchen screens (/kitchen), not the Stripe dashboard. That way the Order, the customer's email and the kitchen lists stay correct.
- **Payouts:** Stripe pays into the company bank account a few days after each payment. **Balance > Payouts** shows when.
- **Disputes:** if a customer disputes a charge with their bank, Stripe emails you, and you answer in the dashboard. The delivery records and Order emails are your evidence.
