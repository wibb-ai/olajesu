/**
 * The launch menu decided in the menu ticket (.scratch/meal-prep/issues/04-meal-prep-menu.md).
 * Safe to load more than once: anything that already exists (by name) is left alone, except that
 * blank ingredients and allergens are filled in with the draft below.
 *
 * The ingredients and allergens are a DRAFT from typical recipes, for the kitchen to correct
 * against the real recipes and packet labels. Stock cubes and curry powder vary by brand, so they
 * are marked "check the packet". Nothing gets an Allergen check here: everything starts as
 * "Not on the menu" until the kitchen ticks the check on each one.
 */
import type { Payload } from 'payload';

import type { Meal } from '../payload-types';

const ADD_ONS = [
  { name: 'Eba', price: 3 },
  { name: 'Amala', price: 3 },
  { name: 'Semo', price: 3 },
  { name: 'Pounded Yam', price: 3.5 },
  { name: 'Plantain', price: 3 },
  { name: 'Moi Moi', price: 2.5 },
  { name: 'Extra protein', price: 4 },
  { name: 'Puff Puff (6 pieces)', price: 3 },
];

const SWALLOWS = ['Eba', 'Amala', 'Semo', 'Pounded Yam'];
const FOR_ALL = ['Plantain', 'Extra protein', 'Puff Puff (6 pieces)'];

/** Container sizes for soups and stews. */
const SIZE_OPTIONS = [
  { name: '500ml', price: 10 },
  { name: '650ml', price: 13.5 },
];

const PROTEIN_OPTIONS = [
  { name: 'No protein', price: 6 },
  { name: 'Chicken', price: 10 },
  { name: 'Beef', price: 12 },
  { name: 'Turkey', price: 15 },
];

type Draft = { ingredients: string; allergens: NonNullable<Meal['allergens']> };

const STOCK = 'stock cube (check the packet: usually CELERY)';
const CURRY = 'curry powder (check the packet: often MUSTARD)';
const SOUP = (extra: string): Draft => ({
  ingredients: `${extra}, palm oil, assorted meat, dried FISH and stockfish (FISH), ground CRAYFISH, locust beans, scotch bonnet, onions, ${STOCK}, salt`,
  allergens: ['celery', 'crustaceans', 'fish'],
});

const DRAFTS: Record<string, Draft> = {
  'Jollof Rice': {
    ingredients: `Long grain rice, tomatoes, tomato purée, red bell peppers, scotch bonnet, onions, vegetable oil, ${STOCK}, ${CURRY}, dried thyme, bay leaves, NUTMEG, salt. Protein if chosen: chicken, beef or turkey`,
    allergens: ['celery', 'mustard', 'nutmeg'],
  },
  'Fried Rice': {
    ingredients: `Long grain rice, carrots, green beans, peas, sweetcorn, green bell pepper, onions, vegetable oil, ${STOCK}, ${CURRY}, dried thyme, salt. Protein if chosen: chicken, beef or turkey`,
    allergens: ['celery', 'mustard'],
  },
  'Egusi Soup': SOUP('Ground egusi (melon seeds), spinach'),
  'Efo Riro': SOUP('Spinach, red bell peppers'),
  'Okra Stew': SOUP('Fresh okra'),
  'Bitter Leaf Soup': SOUP('Washed bitter leaf, cocoyam'),
  Ayamase: {
    ingredients: `Green bell peppers, green scotch bonnet, onions, bleached palm oil, locust beans, assorted meat, ground CRAYFISH, ${STOCK}, salt`,
    allergens: ['celery', 'crustaceans'],
  },
  'Assorted Meat Stew': {
    ingredients: `Tomatoes, red bell peppers, scotch bonnet, onions, vegetable oil, assorted meat, ${STOCK}, ${CURRY}, dried thyme, salt`,
    allergens: ['celery', 'mustard'],
  },
  Eba: { ingredients: 'Garri (cassava), water', allergens: [] },
  Amala: { ingredients: 'Yam flour, water', allergens: [] },
  Semo: { ingredients: 'Semolina (WHEAT), water', allergens: ['gluten'] },
  'Pounded Yam': { ingredients: 'Yam, water', allergens: [] },
  Plantain: { ingredients: 'Ripe plantain, vegetable oil, salt', allergens: [] },
  'Moi Moi': {
    ingredients: `Peeled black-eyed beans, red bell peppers, scotch bonnet, onions, vegetable oil, ground CRAYFISH, boiled EGGS, ${STOCK}, salt`,
    allergens: ['celery', 'crustaceans', 'eggs'],
  },
  'Extra protein': {
    ingredients: `Chicken, beef or turkey, onions, dried thyme, ${STOCK}, ${CURRY}`,
    allergens: ['celery', 'mustard'],
  },
  'Puff Puff (6 pieces)': { ingredients: 'WHEAT flour, sugar, yeast, water, NUTMEG, vegetable oil, salt', allergens: ['gluten', 'nutmeg'] },
};

type Blankable = { status?: string | null; ingredients?: string | null; allergens?: string[] | null; allergenCheck?: { checkedAt?: string | null } | null };
/** Only fills items that are off the menu and have nothing recorded yet, so it never changes anything the kitchen has entered or checked. */
const blank = (doc: Blankable) => doc.status === 'hidden' && !doc.ingredients?.trim() && !doc.allergens?.length && !doc.allergenCheck?.checkedAt;

type SeedMeal = {
  name: string;
  category: 'rice' | 'soups-stews';
  description: string;
  price?: number;
  options?: typeof PROTEIN_OPTIONS;
  spice: 'none' | 'mild' | 'medium' | 'hot';
};

const MEALS: SeedMeal[] = [
  { name: 'Jollof Rice', category: 'rice', options: PROTEIN_OPTIONS, spice: 'medium', description: 'Smoky party-style jollof, cooked slowly in a rich tomato and pepper base.' },
  { name: 'Fried Rice', category: 'rice', options: PROTEIN_OPTIONS, spice: 'mild', description: 'Nigerian fried rice with mixed vegetables and a fragrant curry and thyme seasoning.' },
  { name: 'Egusi Soup', category: 'soups-stews', options: SIZE_OPTIONS, spice: 'medium', description: 'Ground melon seed soup with leafy greens, assorted meat and fish.' },
  { name: 'Efo Riro', category: 'soups-stews', options: SIZE_OPTIONS, spice: 'medium', description: 'Rich spinach stew in a pepper and palm oil base, with assorted meat and fish.' },
  { name: 'Okra Stew', category: 'soups-stews', options: SIZE_OPTIONS, spice: 'medium', description: 'Fresh okra cooked in a seasoned stew with assorted meat and fish.' },
  { name: 'Bitter Leaf Soup', category: 'soups-stews', options: SIZE_OPTIONS, spice: 'medium', description: 'Traditional bitter leaf soup with cocoyam, assorted meat and fish.' },
  { name: 'Ayamase', category: 'soups-stews', options: SIZE_OPTIONS, spice: 'hot', description: 'Green pepper designer stew with locust beans and assorted meat.' },
  { name: 'Assorted Meat Stew', category: 'soups-stews', options: SIZE_OPTIONS, spice: 'medium', description: 'Classic Nigerian tomato and pepper stew with assorted meat.' },
];

const STORAGE = 'Keep refrigerated at 5°C or below. Eat by the use-by date on the slip in your bag.';
const REHEATING = 'Remove the lid and microwave until piping hot all the way through, stirring halfway. Do not reheat more than once.';

export type StarterMenuResult = { added: string[]; filled: string[]; kept: string[] };

export async function loadStarterMenu(payload: Payload): Promise<StarterMenuResult> {
  const result: StarterMenuResult = { added: [], filled: [], kept: [] };
  const addOnIds = new Map<string, number>();

  for (const [i, addOn] of ADD_ONS.entries()) {
    const found = await payload.find({ collection: 'add-ons', where: { name: { equals: addOn.name } }, limit: 1, overrideAccess: true });
    const existing = found.docs[0];
    const draft = DRAFTS[addOn.name];
    if (existing && blank(existing as Blankable)) {
      await payload.update({ collection: 'add-ons', id: existing.id, data: draft, overrideAccess: true });
      result.filled.push(`Add-on: ${addOn.name}`);
    } else if (existing) result.kept.push(`Add-on: ${addOn.name}`);
    const doc = existing ?? (await payload.create({ collection: 'add-ons', data: { ...addOn, ...draft, status: 'hidden', sortOrder: i + 1 }, overrideAccess: true }));
    if (!existing) result.added.push(`Add-on: ${addOn.name}`);
    addOnIds.set(addOn.name, doc.id);
  }

  for (const [i, meal] of MEALS.entries()) {
    const found = await payload.find({ collection: 'meals', where: { name: { equals: meal.name } }, limit: 1, overrideAccess: true });
    const existing = found.docs[0];
    if (existing && blank(existing as Blankable)) {
      await payload.update({ collection: 'meals', id: existing.id, data: DRAFTS[meal.name], overrideAccess: true });
      result.filled.push(`Meal: ${meal.name}`);
      continue;
    }
    if (existing) {
      result.kept.push(`Meal: ${meal.name}`);
      continue;
    }
    const offered = [...(meal.category === 'rice' ? ['Moi Moi'] : SWALLOWS), ...FOR_ALL].map(n => addOnIds.get(n)!);
    await payload.create({
      collection: 'meals',
      overrideAccess: true,
      data: {
        ...meal,
        ...DRAFTS[meal.name],
        addOns: offered,
        portionGrams: 500,
        shelfLifeDays: 2,
        storage: STORAGE,
        reheating: REHEATING,
        status: 'hidden',
        sortOrder: i + 1,
      },
    });
    result.added.push(`Meal: ${meal.name}`);
  }

  const packs = await payload.findGlobal({ slug: 'pack-settings', overrideAccess: true });
  if (!packs.packs?.length) {
    await payload.updateGlobal({
      slug: 'pack-settings',
      overrideAccess: true,
      data: { packs: [{ size: 5, discountPercent: 10 }, { size: 10, discountPercent: 15 }] },
    });
    result.added.push('Packs: 5 Meals 10% off, 10 Meals 15% off');
  }
  return result;
}
