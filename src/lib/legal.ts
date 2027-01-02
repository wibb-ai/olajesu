/**
 * The Help, Terms and Privacy pages: the first drafts, and the small text format the Master admin
 * edits them in (Admin > Help, Terms and Privacy). Pure, safe in the browser.
 *
 * Text format: paragraphs are separated by a blank line, and lines starting "- " make a list.
 * {company}, {companyNumber}, {registeredAddress}, {ico}, {email} and {kitchenAddress} are filled
 * in from the business details. A paragraph that needs a detail not yet entered is left out, so
 * nothing half-written ever shows.
 */

export type Section = { heading: string; body: string };
export type Faq = { question: string; answer: string };
export type LegalDetails = { company: string; companyNumber: string; registeredAddress: string; ico: string; email: string; kitchenAddress: string };
export type Review = { quote: string; name: string; source: string };
export type Homepage = { story: string; reviews: Review[] };
export type Block = { kind: 'p'; text: string } | { kind: 'ul'; items: string[] };

/** The date the first drafts were written, shown until the Master admin changes a page. */
export const DRAFT_UPDATED = '2026-11-30';

const TOKEN = /\{(company|companyNumber|registeredAddress|ico|email|kitchenAddress)\}/g;

/** Splits text into paragraphs and lists, filling in details; drops any part with a detail missing. */
export function blocks(text: string, details: LegalDetails): Block[] {
  const fill = (s: string) => {
    let missing = false;
    const out = s.replace(TOKEN, (_, k: keyof LegalDetails) => {
      const v = details[k]?.trim();
      if (!v) missing = true;
      return v ?? '';
    });
    return missing ? null : out;
  };
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map(chunk => chunk.trim())
    .filter(Boolean)
    .map((chunk): Block | null => {
      const lines = chunk.split('\n').map(l => l.trim());
      if (lines.every(l => l.startsWith('- '))) {
        const items = lines.map(l => fill(l.slice(2))).filter((l): l is string => !!l);
        return items.length ? { kind: 'ul', items } : null;
      }
      const p = fill(lines.join(' '));
      return p ? { kind: 'p', text: p } : null;
    })
    .filter((b): b is Block => !!b);
}

/** Which business details are still blank, for the Admin dashboard warning. */
export function missingDetails(d: Pick<LegalDetails, 'company' | 'companyNumber' | 'registeredAddress' | 'ico'>) {
  return (
    [
      ['company', 'company name'],
      ['companyNumber', 'company number'],
      ['registeredAddress', 'registered office address'],
      ['ico', 'ICO registration number'],
    ] as const
  )
    .filter(([k]) => !d[k]?.trim())
    .map(([, label]) => label);
}

export const DEFAULT_TERMS: Section[] = [
  {
    heading: 'Who we are',
    body: `OlaJesu is a trading name of {company}, a company registered in England and Wales.

Company number {companyNumber}. Registered office: {registeredAddress}.

Our kitchen is at {kitchenAddress}. You can reach us at {email}, or by WhatsApp from the link at the bottom of every page.`,
  },
  {
    heading: 'Your Order',
    body: `Your Order is placed when your payment goes through, and we email you a confirmation straight away. That confirmation is our agreement to cook and deliver the Order.

Prices are in pounds and include any VAT. The delivery fee, if there is one, is shown before you pay.

If we can't make your Order (for example, we can't get an ingredient, or the kitchen has to close), we'll tell you as soon as we can and refund you in full.`,
  },
  {
    heading: 'Delivery and Collection',
    body: `We deliver on the days, to the areas and for the fees shown in the basket and on our Help page. The delivery window for your Order is in your confirmation email. If any of your Meals are delivered hot, your whole Order comes in the hour you chose.

Hot Meals are for delivery only. If you chose Collection, collect your Order from the kitchen on its delivery day, at the times shown.

If no one is in when we deliver, we follow the instructions on our Help page. Please make sure the address and phone number you give us are right.`,
  },
  {
    heading: 'Cancelling',
    body: `You can cancel a paid Order for a full refund at any time before its Cut-off, from your confirmation email or your Account. The Cut-off for your Order is shown at checkout and in your confirmation email.

After the Cut-off we start buying and cooking, so the Order can't be cancelled.

Our Meals are fresh food that spoils quickly, so the 14-day cancellation right for online shopping doesn't apply to them.

A paid Order can't be changed. To change one, cancel it before the Cut-off and place a new one.`,
  },
  {
    heading: 'If something is wrong',
    body: `If anything is missing, wrong, damaged or spoiled, a chilled Meal arrives warm or a hot Meal arrives cold, or we miss your delivery, tell us as soon as you can, ideally within 24 hours, with a photo if possible. We'll refund the affected Meals or replace them on your next delivery, whichever you prefer.

This doesn't affect your legal rights.`,
  },
  {
    heading: 'Keeping your food safe',
    body: `- Eat Meals delivered hot straight away. Don't keep or reheat them.
- Put chilled Meals in the fridge (5°C or colder) as soon as they arrive.
- Eat each chilled Meal by the use-by date on the slip in your bag.
- Reheat chilled Meals until piping hot all the way through, and don't reheat more than once.

We can't be responsible for food that isn't kept and reheated this way.`,
  },
  {
    heading: 'Allergies',
    body: `Each Meal page and our Allergen table list the 14 major allergens in every Meal and Add-on. Everything is cooked in one kitchen that handles all of them, so we can't promise any Meal is free from traces. If you have a severe allergy, message us before you order.`,
  },
  {
    heading: 'Accounts',
    body: `You don't need an Account to order. If you make one, you sign in with a link we email you, and you can delete it at any time from the Account page. How we use your details is in our Privacy notice.`,
  },
  {
    heading: 'Our responsibility to you',
    body: `We're responsible for loss or damage you suffer that is a foreseeable result of us breaking these terms or not taking reasonable care. We're not responsible for loss that wasn't foreseeable, or for business losses.

Nothing in these terms limits our responsibility for death or personal injury caused by our negligence, for fraud, or for anything else the law doesn't allow us to limit.`,
  },
  {
    heading: 'Changes and the law',
    body: `We may update these terms. The version on this page when you placed your Order is the one that applies to it.

These terms are governed by the law of England and Wales, and you can bring legal proceedings in the courts of England and Wales, or of Scotland or Northern Ireland if you live there.`,
  },
];

export const DEFAULT_PRIVACY: Section[] = [
  {
    heading: 'Who we are',
    body: `This notice explains how {company} ("OlaJesu", "we") uses your personal data. We are the controller of that data.

We are registered with the Information Commissioner's Office (ICO), registration number {ico}.

Questions about your data: {email}.`,
  },
  {
    heading: 'What we collect',
    body: `- When you order: your name, email, phone number, delivery address and delivery notes, and what you ordered.
- If you make an Account: the details you save there and your Order history.
- If you tick the box: that you agreed to marketing emails, and when.
- If you send a catering enquiry: the details you put in the form.
- Messages you send us by email or WhatsApp.

Card payments are handled by Stripe. We never see or store your full card number.`,
  },
  {
    heading: 'Why we use it',
    body: `- To take, cook, deliver and refund your Orders, and to email you about them (to carry out our agreement with you).
- To keep sales records for tax, for 6 years (because the law requires it).
- To send marketing emails, only if you said yes (your consent, which you can withdraw at any time).
- To reply to catering enquiries, stop spam and fraud, and keep the site working (our legitimate interests).`,
  },
  {
    heading: 'Who we share it with',
    body: `We never sell your data. We share it only with the services that help us run OlaJesu, and only what each one needs:

- Stripe, for card payments and refunds.
- Resend, to send our emails.
- Vercel, which hosts the website and counts visits without cookies or identifying you.
- Neon, which hosts our database.
- Cloudflare Turnstile, which checks the catering form isn't being used by a bot.
- Whoever delivers your Order, who sees your name, address, phone number and delivery notes.

Some of these services may handle data outside the UK. Where they do, they use the safeguards UK law requires.`,
  },
  {
    heading: 'How long we keep it',
    body: `- Orders: 6 years, for tax records. If you delete your Account, your Orders are kept without your name and contact details.
- Accounts: until you delete yours, or after 3 years unused, following a warning email.
- Marketing consent: until you unsubscribe.
- Catering enquiries: as long as we need to arrange your event, and no more than 2 years.`,
  },
  {
    heading: 'Cookies and storage',
    body: `We only use what the site needs to work:

- oj_account: keeps you signed in to your Account, for 30 days.
- Your basket, kept in your browser's storage so it survives a refresh.
- payload-token and oj_staff_2fa: staff sign-in only.
- Cloudflare Turnstile may set a cookie on the catering form to check you're a person.

We don't use advertising or tracking cookies. If we add any, we'll ask you first.`,
  },
  {
    heading: 'Your rights',
    body: `You can ask us for a copy of your data, to correct it, to delete it, or to stop using it, and you can withdraw your marketing consent at any time with the link in any marketing email. You can delete your Account yourself from the Account page.

To ask, email {email}. We'll reply within a month.

If you're unhappy with how we've used your data, you can complain to the ICO at ico.org.uk or on 0303 123 1113.`,
  },
  {
    heading: 'Changes',
    body: `If we change this notice, we'll update the date at the top of this page.`,
  },
];

export const DEFAULT_HELP: Faq[] = [
  {
    question: 'How does ordering work?',
    answer: `Choose your Meals, pick a delivery day (or Collection if it's offered), and pay by card. We cook fresh for that day and deliver in the window shown in your confirmation email.`,
  },
  {
    question: 'What is the Cut-off?',
    answer: `The last time you can order, or cancel, for a delivery day. After it we start buying and cooking. The Cut-off for each delivery day is shown below and at checkout.`,
  },
  {
    question: 'Can I change or cancel my Order?',
    answer: `A paid Order can't be changed, but you can cancel it for a full refund before the Cut-off, from your confirmation email or your Account, and place a new one.`,
  },
  {
    question: 'How do I store and reheat my Meals?',
    answer: `- Put chilled Meals in the fridge as soon as they arrive.
- Eat each one by the use-by date on the slip in your bag.
- Reheat until piping hot all the way through: in the microwave, stir halfway; on the hob, heat gently with a splash of water.
- Don't reheat a Meal more than once.`,
  },
  {
    question: 'Can my food be delivered hot?',
    answer: `Yes. Choose "Hot, ready to eat" when you add a Meal, then pick a delivery hour in your basket. It costs the same as a chilled Meal, and the same Cut-off applies.

If you order hot and chilled Meals together, they all come in the hour you picked. Collection is for chilled Meals only.

Eat hot Meals straight away. Please don't keep or reheat them.`,
  },
  {
    question: 'I have an allergy. What should I do?',
    answer: `Check the Allergen table and the ingredients on each Meal page. Everything is cooked in one kitchen that handles all 14 major allergens, so if your allergy is severe, message us before you order.`,
  },
  {
    question: 'Something is wrong with my Order.',
    answer: `Sorry about that. Reply to your confirmation email or message us on WhatsApp as soon as you can, ideally within 24 hours, with a photo if possible. We'll refund the affected Meals or replace them on your next delivery.`,
  },
  {
    question: 'Do I need an Account?',
    answer: `No. You can order as a guest. An Account saves your details and lets you reorder in a tap. There's no password: we email you a sign-in link.`,
  },
  {
    question: 'How do I pay?',
    answer: `By card, on Stripe's secure payment page. We never see your full card number.`,
  },
];
