import { ClearTestData } from '../../../../components/kitchen/ClearTestData';
import { KitchenChrome } from '../../../../components/kitchen/KitchenChrome';
import s from '../../../../components/shop/shop.module.css';
import { londonToday } from '../../../../lib/staff';
import { requireStaff } from '../shared';

/** Clear test data before launch (go-live plan, Stage 5). Master admin only. */
export default async function ClearTestDataPage() {
  const { staff } = await requireStaff(['master-admin']);
  return (
    <KitchenChrome role={staff.role} name={staff.name ?? undefined}>
      <div className={s.eyebrow}>Before launch</div>
      <h1 className={s.h2}>
        Clear the <span className={s.accent}>test data.</span>
      </h1>
      <p className={s.subtle} style={{ margin: '0 0 14px' }}>
        The preview and the live site share one database, so test Orders made on the preview would show on the live site. Do this on launch day, just before
        switching the shop on. It stops working for good once the shop takes a real card payment.
      </p>
      <ClearTestData today={londonToday()} />
    </KitchenChrome>
  );
}
