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
        launch, with a draft of their ingredients and allergens. Anything already there is left as it is, except that blank ingredients and allergens get
        the draft. The draft comes from typical recipes: correct it against your real recipes and every packet label (stock cubes and curry powder vary by
        brand), then tick the Allergen check and set it to Available.
      </p>
      <LoadStarterMenu />
    </KitchenChrome>
  );
}
