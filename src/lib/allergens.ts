/** The 14 allergens UK law requires us to declare. Shared by the dashboard and the shop. */
export const ALLERGENS = [
  { label: 'Celery', value: 'celery' },
  { label: 'Cereals containing gluten', value: 'gluten' },
  { label: 'Crustaceans', value: 'crustaceans' },
  { label: 'Eggs', value: 'eggs' },
  { label: 'Fish', value: 'fish' },
  { label: 'Lupin', value: 'lupin' },
  { label: 'Milk', value: 'milk' },
  { label: 'Molluscs', value: 'molluscs' },
  { label: 'Mustard', value: 'mustard' },
  { label: 'Tree nuts', value: 'tree-nuts' },
  { label: 'Peanuts', value: 'peanuts' },
  { label: 'Sesame', value: 'sesame' },
  { label: 'Soya', value: 'soya' },
  { label: 'Sulphur dioxide and sulphites', value: 'sulphites' },
] as const;

export type Allergen = (typeof ALLERGENS)[number]['value'];

/**
 * Not one of the 14, but used in our cooking and asked about, so it is declared the same way:
 * ticked on the Meal, shown in its own column on the Allergen table and under "Also contains".
 */
export const ALSO_DECLARED = [{ label: 'Nutmeg', value: 'nutmeg' }] as const;

/** Everything the kitchen can tick: the 14, then the extras. */
export const DECLARABLE = [...ALLERGENS, ...ALSO_DECLARED];

export const isLegalAllergen = (value: string) => ALLERGENS.some(a => a.value === value);

export const allergenLabel = (value: string) => DECLARABLE.find(a => a.value === value)?.label ?? value;
