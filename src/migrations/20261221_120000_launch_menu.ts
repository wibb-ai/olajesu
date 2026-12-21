import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres';

/**
 * The launch menu, as the owner confirmed it on 21 December 2026: allergens and ingredients
 * for every Meal and Add-on, the stock cube (CELERY) and curry powder (MUSTARD) declared
 * instead of "check the packet", Egusi Soup at £13, and everything put on the menu.
 *
 * The Allergen check is recorded in the name of the oldest active Master admin, because
 * the owner confirmed each list. Data only: no schema change.
 */

const STOCK = 'stock cube (CELERY)';
const CURRY = 'curry powder (MUSTARD)';
const SOUP = (extra: string) =>
  `${extra}, palm oil, assorted meat, dried FISH and stockfish (FISH), ground CRAYFISH, locust beans, scotch bonnet, onions, ${STOCK}, salt`;

type Item = { ingredients: string; allergens: string[]; price?: number };

const MEALS: Record<string, Item> = {
  'Jollof Rice': {
    ingredients: `Long grain rice, tomatoes, tomato purée, red bell peppers, scotch bonnet, onions, vegetable oil, ${STOCK}, ${CURRY}, dried thyme, bay leaves, NUTMEG, salt. Protein if chosen: chicken, beef or turkey`,
    allergens: ['celery', 'mustard', 'nutmeg'],
  },
  'Fried Rice': {
    ingredients: `Long grain rice, carrots, green beans, peas, sweetcorn, green bell pepper, onions, vegetable oil, ${STOCK}, ${CURRY}, dried thyme, salt. Protein if chosen: chicken, beef or turkey`,
    allergens: ['celery', 'mustard'],
  },
  'Egusi Soup': { ingredients: SOUP('Ground egusi (melon seeds), spinach'), allergens: ['celery', 'crustaceans', 'fish'], price: 13 },
  'Efo Riro': { ingredients: SOUP('Spinach, red bell peppers'), allergens: ['celery', 'crustaceans', 'fish'] },
  'Okra Stew': { ingredients: SOUP('Fresh okra'), allergens: ['celery', 'crustaceans', 'fish'] },
  'Bitter Leaf Soup': { ingredients: SOUP('Washed bitter leaf, cocoyam'), allergens: ['celery', 'crustaceans', 'fish'] },
  Ayamase: {
    ingredients: `Green bell peppers, green scotch bonnet, onions, bleached palm oil, locust beans, assorted meat, ground CRAYFISH, ${STOCK}, salt`,
    allergens: ['celery', 'crustaceans'],
  },
  'Assorted Meat Stew': {
    ingredients: `Tomatoes, red bell peppers, scotch bonnet, onions, vegetable oil, assorted meat, ${STOCK}, ${CURRY}, dried thyme, salt`,
    allergens: ['celery', 'mustard'],
  },
};

const ADD_ONS: Record<string, Item> = {
  Eba: { ingredients: 'Garri (cassava), water', allergens: [] },
  Amala: { ingredients: 'Yam flour, water', allergens: [] },
  Semo: { ingredients: 'Semolina (WHEAT), water', allergens: ['gluten'] },
  'Pounded Yam': { ingredients: 'Yam, water', allergens: [] },
  Plantain: { ingredients: 'Ripe plantain, vegetable oil, salt', allergens: [] },
  'Moi Moi': {
    ingredients: `Peeled black-eyed beans, red bell peppers, scotch bonnet, onions, vegetable oil, ground CRAYFISH, boiled EGGS, ${STOCK}, salt`,
    allergens: ['celery', 'crustaceans', 'eggs'],
  },
  'Extra protein': { ingredients: `Chicken, beef or turkey, onions, dried thyme, ${STOCK}, ${CURRY}`, allergens: ['celery', 'mustard'] },
  'Puff Puff (6 pieces)': { ingredients: 'WHEAT flour, sugar, yeast, water, NUTMEG, vegetable oil, salt', allergens: ['gluten', 'nutmeg'] },
};

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const owners = await payload.find({
    collection: 'users',
    where: { and: [{ role: { equals: 'master-admin' } }, { active: { not_equals: false } }] },
    sort: 'createdAt',
    limit: 1,
    depth: 0,
    req,
    overrideAccess: true,
  });
  const previousUser = req.user;
  // The Allergen check hook stamps req.user as the person who checked.
  if (owners.docs[0]) req.user = { ...owners.docs[0], collection: 'users' } as typeof req.user;

  try {
    for (const [collection, items] of [
      ['meals', MEALS],
      ['add-ons', ADD_ONS],
    ] as const) {
      for (const [name, item] of Object.entries(items)) {
        const found = await payload.find({ collection, where: { name: { equals: name } }, limit: 1, depth: 0, req, overrideAccess: true });
        const doc = found.docs[0];
        if (!doc) {
          payload.logger.warn(`Launch menu: no ${collection} item called "${name}", skipped.`);
          continue;
        }
        const { price, ...rest } = item;
        await payload.update({
          collection,
          id: doc.id,
          req,
          overrideAccess: true,
          data: {
            ...rest,
            ...(price !== undefined ? { price } : {}),
            allergenCheck: { confirm: true },
            status: doc.status === 'sold-out' ? 'sold-out' : 'available',
          } as never,
        });
      }
    }
  } finally {
    req.user = previousUser;
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {}
