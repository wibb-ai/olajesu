import { KitchenChrome } from '../../../../components/kitchen/KitchenChrome';
import { LoadStarterMenu } from '../../../../components/kitchen/LoadStarterMenu';
import s from '../../../../components/shop/shop.module.css';
import { requireStaff } from '../shared';

/** Load the launch menu into an empty database. Master admin only. */
export default async function StarterMenuPage() {
  const { staff } = await requireStaff(['master-admin']);
  return (
    <KitchenChrome role={staff.role} name={staff.name ?? undefined}>
      <div className={s.eyebrow}>Before launch</div>
      <h1 className={s.h2}>
        Load the <span className={s.accent}>starter menu.</span>
      </h1>
      <p className={s.subtle} style={{ margin: '0 0 14px' }}>
        Adds the 8 launch Meals (Jollof Rice, Fried Rice and 6 soups and stews), their 8 Add-ons and the 5 and 10 Meal Packs, with the prices agreed for
        launch. Anything already there is left exactly as it is. Everything arrives as &quot;Not on the menu&quot;: check each one, record its ingredients,
        allergens and Allergen check, then set it to Available.
      </p>
      <LoadStarterMenu />
    </KitchenChrome>
  );
}
