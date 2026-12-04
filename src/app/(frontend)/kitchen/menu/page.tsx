import { KitchenChrome } from '../../../../components/kitchen/KitchenChrome';
import { MenuToggles } from '../../../../components/kitchen/MenuToggles';
import s from '../../../../components/shop/shop.module.css';
import { requireStaff } from '../shared';

/** Sold out or available, for everything on the menu. Prices, allergens and new Meals stay in Admin. */
export default async function KitchenMenu() {
  const { payload, staff } = await requireStaff(['master-admin', 'kitchen']);
  const where = { status: { in: ['available', 'sold-out'] } };
  const select = { name: true, status: true } as const;
  const [meals, addOns] = await Promise.all([
    payload.find({ collection: 'meals', overrideAccess: true, depth: 0, pagination: false, sort: 'sortOrder', select, where }),
    payload.find({ collection: 'add-ons', overrideAccess: true, depth: 0, pagination: false, sort: 'sortOrder', select, where }),
  ]);
  const items = (docs: { id: number; name: string; status?: string | null }[]) => docs.map(d => ({ id: d.id, name: d.name, status: d.status ?? 'available' }));

  return (
    <KitchenChrome role={staff.role} name={staff.name ?? undefined}>
      <div className={s.eyebrow}>Menu</div>
      <h1 className={s.h2}>
        Run out? <span className={s.accent}>Mark it sold out.</span>
      </h1>
      <p className={s.subtle} style={{ margin: '0 0 14px' }}>
        Sold out stops new Orders for it straight away; Orders already placed aren’t changed. Tap again when it’s back. Prices, allergens and new Meals are changed in
        the dashboard.
      </p>
      <MenuToggles meals={items(meals.docs)} addOns={items(addOns.docs)} />
    </KitchenChrome>
  );
}
