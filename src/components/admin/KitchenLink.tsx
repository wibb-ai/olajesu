import Link from 'next/link';
import type { Payload } from 'payload';

import { getSitePages } from '../../lib/legalServer';

const box = { padding: '16px 20px', margin: '0 0 16px', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' } as const;
const pill = { padding: '10px 18px', borderRadius: 999, fontWeight: 700, textDecoration: 'none' } as const;

/** Banners at the top of the Admin Dashboard: the screens for the day, the food safety records, and missing business details. */
export default async function KitchenLink({ payload }: { payload: Payload }) {
  const { missing } = await getSitePages(payload);
  return (
    <div style={{ margin: '0 0 24px' }}>
      {missing.length > 0 && (
        <div style={{ ...box, background: '#FFF4E5', color: '#5c3b00', border: '1px solid #F0C27B' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Business details missing</div>
            <div style={{ opacity: 0.85, fontSize: 13 }}>
              Add your {missing.join(', ')} before launch. Until then, the Terms and Privacy notice leave those lines out.
            </div>
          </div>
          <Link href="/admin/globals/site-pages" style={{ ...pill, background: '#5c3b00', color: '#fff' }}>
            Add them →
          </Link>
        </div>
      )}
      <div style={{ ...box, background: '#1B4332', color: '#fff' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>Screens for the day</div>
          <div style={{ opacity: 0.8, fontSize: 13 }}>Cook list, packing list, deliveries and food safety checks, made for a phone.</div>
        </div>
        <a href="/kitchen" style={{ ...pill, background: '#fff', color: '#1B4332' }}>
          Open the kitchen screens →
        </a>
      </div>
      <div style={{ ...box, background: '#EDE6D3', color: '#1a1a1a' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>Food safety records</div>
          <div style={{ opacity: 0.8, fontSize: 13 }}>The diary for inspectors: readings, checks, Problems, missed checks and staff training, to print or download.</div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a href="/kitchen/records" style={{ ...pill, background: '#1B4332', color: '#fff' }}>
            Open the records →
          </a>
          <a href="/kitchen/team" style={{ ...pill, background: '#fff', color: '#1B4332' }}>
            Kitchen team
          </a>
          <Link href="/admin/globals/food-safety-settings" style={{ ...pill, background: '#fff', color: '#1B4332' }}>
            Settings
          </Link>
        </div>
      </div>
    </div>
  );
}
