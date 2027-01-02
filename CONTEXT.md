# OlaJesu — Domain Glossary

**Meal**
A single portioned, freshly cooked ready meal from the meal-prep menu, delivered locally (never frozen or shipped by courier). Rice comes in one standard **Portion** of 500 g; soups and stews come in two container sizes, 500ml and 650ml. Can be ordered on its own or as part of a Pack.

**Option**
The one choice a Customer makes on a Meal: a protein for rice (no protein, chicken, beef or turkey) or a container size for soups and stews (500ml or 650ml). Each choice carries its own price. A Meal never has both a protein choice and a size choice.

**Add-on**
An extra item added alongside a Meal (e.g. plantain, Moi Moi, extra protein, a swallow such as eba or pounded yam), priced separately and never discounted by a Pack.

**Batch**
One cooking run of a Meal. Its cook date sets the use-by date printed on the Customer slip. Each Batch has a cooking temperature and a cooling record in the Food safety records.

**Pack**
A fixed-size bundle of Meals (5 or 10) where the Customer chooses each Meal. The chosen Meals' prices are reduced by a percentage set in the Admin Dashboard. Add-ons don't count toward a Pack. Any mix of Meals is allowed, including the same Meal several times, and an Order may hold several Packs alongside single Meals. A Pack can only be bought full; a part-filled one is either filled or turned into single Meals at full price, by the Customer's choice.

**Shelf life**
How many days a Meal stays safe to eat after cooking. With the Batch's cook date it sets the use-by date on the Customer slip.

**Customer slip**
The printed sheet that goes in the bag with every Order: each Meal's allergens and use-by date, and how to keep and reheat it. Containers carry no labels. Distinct from the kitchen ticket, which is for the kitchen and is printed when the Order is accepted.

**Allergen check**
A named person's dated confirmation that a Meal's ingredients and allergens were checked against every packet label. A Meal can't go on sale without one.

**Allergen table**
The public list of every Meal and Add-on on the menu against the 14 allergens, with any "may contain" warning. Built from the Allergen checks, so it is never out of step with them; also printed for the kitchen wall, with a QR code Customers scan to open it on their phone.

**Order**
A one-time purchase of Meals and/or Packs, paid by card at checkout. Distinct from a Catering Enquiry.

**Order step**
Where a paid Order is in the kitchen, moved on one Order at a time: New → Accepted → Cooking → Packed → Out for delivery (or Ready to collect) → Delivered (or Collected). A New Order isn't confirmed until the kitchen accepts it; only the Master admin can reject one, which cancels it with a full refund. A part refund leaves the Order on its step.
_Avoid_: status (also covers payment, cancellation and refunds)

**Cut-off**
The latest time an Order can be placed, or cancelled, for a given delivery day. After it, cooking starts. Its day and time are set by the delivery rules, and an Order keeps the Cut-off it was placed under even if the rules change later.

**Same-day delivery**
A delivery day whose Cut-off falls on that same day, so an Order placed that morning is delivered that afternoon, with its own delivery times. Used at weekends; on other days the Cut-off is days ahead. A Customer can always choose any open delivery day, not only the earliest.

**Hot delivery**
A Meal delivered ready to eat, chosen Meal by Meal in place of chilled, at the same price and with the same Cut-off. The Customer picks one delivery hour, and the whole Order comes in it, chilled Meals included. Delivery only, never Collection. A hot Meal is eaten straight away, so it has no use-by date on the Customer slip.
_Avoid_: hot (for spicy Meals, say "hot" only as a spice level)

**Delivery area**
A named group of postcode districts the kitchen delivers to, with its own delivery fee and an optional Order total from which delivery is free. A Customer outside every Delivery area can only choose Collection.

**Collection**
An Order picked up by the Customer from the kitchen on its delivery day, free, instead of being delivered. Offered only when the Master admin switches it on.

**Cancellation**
A Customer withdrawing a paid Order before the Cut-off, for a full refund. Not possible after the Cut-off; the legal 14-day right doesn't apply to fresh food. A paid Order can't be edited, only cancelled and placed again.

**Refund**
Money returned to the Customer's card through Stripe, for a whole Order or only the affected Meals and their Add-ons. Given for a Cancellation, a kitchen cancellation, or a problem the kitchen is responsible for (missing, wrong, damaged, warm or spoiled food, or a missed delivery); a replacement on the next delivery is the alternative.

**Daily limit**
An optional cap, set by the Master admin, on how many of a Meal (or how many Meals in total) can be ordered for one delivery day. When it's reached, the Meal (or the day) shows as sold out. Blank means no limit.

**Cook list, Packing list, Delivery list**
The three kitchen lists for a delivery day, produced at the Cut-off: how many of each Meal and Option to cook; what goes in each Order; and where each Order goes, with delivery notes, in route order. Emailed to the kitchen shortly after the Cut-off. On the kitchen screens, the Orders board shows the cooking totals ("What to cook") and each Order's contents, and Deliver shows the delivery list.

**Kitchen inbox**
The shared email address where Customer replies land and kitchen notifications go. Set in the Admin Dashboard.

**Catering Enquiry**
A request for a quote for an event, sent via the catering form. Not paid online; no price is shown up front.

**Subscription** _(later phase)_
A recurring Order placed automatically on a schedule. Not part of the one-time ordering phase.

**Customer**
A person who places an Order. A Customer may order as a guest or with an Account.

**Account**
An optional login a Customer is encouraged (never required) to create, to make repeat ordering smoother. Required only for Subscriptions. Holds the Customer's saved details (name, phone, one delivery address, delivery notes), their Order history and reorder. Signed into only by Login link; no password. Exists only once its email is proven by clicking a Login link, and every Order placed with that email (as a guest or not, before or after) appears in it. Kept until deleted or 3 years unused; deleting it keeps the Orders as anonymised sales records.

**Login link**
A single-use link emailed to a Customer that signs them in to their Account. Expires after 15 minutes; the sign-in then lasts 30 days on that device.

**Marketing consent**
A Customer's recorded, opt-in agreement (separate, unticked by default) to receive marketing emails. Order emails never need it.

**Terms**
The agreement a Customer accepts by paying for an Order. The version showing when the Order was placed applies to it.

**Privacy notice**
What personal data OlaJesu keeps, why, who it is shared with, for how long, and the Customer's rights. Lists every cookie the site sets.

**Business details**
The company's registered name, company number, registered office and ICO registration number, shown in the Terms and Privacy notice. A line needing a detail not yet entered is hidden rather than shown half-written.

**Admin Dashboard**
Where OlaJesu staff manage Orders, Meals, Packs and prices. Prices and the menu are changed here, not in code.

**Master admin**
The top staff role in the Admin Dashboard, with every right, including Refunds and kitchen cancellations. Other staff roles get only the rights given to them. There is always at least one, and Master admins must use two-step login.

**Kitchen** (staff role)
Cooks, packs and delivers: records Allergen checks, sets Meal availability, and works from the Cook, Packing and Delivery lists. OlaJesu delivers its own Meals, so there is no separate Driver role. Sees Customers' names and Order contents, and delivery details only on the delivery day. No prices, Refunds or Customer emails.

**Food safety record**
A dated reading or check made by named kitchen staff, kept as the kitchen's food safety diary for inspectors: fridge and freezer temperatures, cooking and cooling of each Batch, food temperature on delivery, supplier deliveries, opening and closing checks, cleaning, probe thermometer checks, pest checks, Problems and the 4-weekly review. Never edited or deleted; a mistake is fixed by a Correction. Kept at least 2 years.

**Kitchen day**
A day the kitchen is open, set by the Master admin. Daily Food safety records are due only on Kitchen days.

**Problem**
A Food safety record outside its safe limit (e.g. a fridge above 8°C), or a problem staff report. It can't be saved without what was done about it, and the Kitchen inbox is told at once.

**Correction**
A Food safety record that fixes a mistake in an earlier one, pointing to it. The earlier record stays, marked as corrected.

**4-weekly review**
The Master admin's sign-off, at least every 4 weeks, that the Food safety records were kept and the Problems dealt with.

**Kitchen team**
Everyone who works with the food, with or without a staff login (e.g. a helper at a big cook). Each person has Training records. People are switched off, never removed, so their records stay.

**Training record**
A dated record of a Kitchen team member's training or health clearance: a food hygiene certificate, allergen awareness training, the induction, other training, or Fitness to work. Certificates carry a renewal date (3 years by default) and the Master admin confirms seeing the original. Never deleted; a renewal is a new record.

**Fitness to work**
A Kitchen team member's clearance to handle food: declared on starting, and again on returning after illness, once 48 hours free of vomiting or diarrhoea. Only the clearance and its dates are kept, never symptoms or a diagnosis.

**Activity log**
The record of who did each sensitive action in the Admin Dashboard, and when: price changes, Meal availability, Allergen checks, Refunds, kitchen cancellations, Account deletions and staff changes. Staff are switched off, never deleted, so their name stays on it.
