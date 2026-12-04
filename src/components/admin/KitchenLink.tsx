import Link from 'next/link';
import type { Payload } from 'payload';

import { launchChecklist } from '../../lib/launchChecklist';

const box = { padding: '16px 20px', margin: '0 0 16px', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' } as const;
const pill = { padding: '10px 18px', borderRadius: 999, fontWeight: 700, textDecoration: 'none' } as const;

/** Banners at the top of the Admin Dashboard: the Launch checklist (Master admin), the screens for the day, and the food safety records. */
export default async function KitchenLink({ payload, user }: { payload: Payload; user?: { role?: string } | null }) {
  const master = user?.role === 'master-admin';
  const checklist = master ? await launchChecklist(payload) : [];
  const left = checklist.filter(i => !i.done);
  return (
    <div style={{ margin: '0 0 24px' }}>
      {master && <Checklist items={checklist} left={left.length} />}
      <div style={{ ...box, background: '#1B4332', color: '#fff' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>Kitchen screens</div>
          <div style={{ opacity: 0.8, fontSize: 13 }}>Day to day work happens here: Orders, tickets, deliveries, sold out and food safety checks. Made for the iPad and phones.</div>
        </div>
        <a href="/kitchen" style={{ ...pill, background: '#fff', color: '#1B4332' }}>
          Open the kitchen screens →
        </a>
      </div>
      {master && (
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
      )}
    </div>
  );
}

const live = process.env.VERCEL_ENV === 'production';

/** The Launch checklist (docs/go-live-plan.md), for the Master admin. Open until everything is done. */
function Checklist({ items, left }: { items: Awaited<ReturnType<typeof launchChecklist>>; left: number }) {
  const groups = [
    { key: 'Vercel', title: live ? 'Vercel settings (Production)' : 'Vercel settings (this preview)' },
    { key: 'Admin', title: 'In Admin' },
  ] as const;
  return (
    <details open={left > 0} style={{ ...box, display: 'block', background: left ? '#FFF4E5' : '#E8F3EC', color: '#1a1a1a', border: `1px solid ${left ? '#F0C27B' : '#9CC9AE'}` }}>
      <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 16 }}>
        Launch checklist: {left ? `${items.length - left} of ${items.length} done` : 'everything is ready'}
      </summary>
      <div style={{ opacity: 0.8, fontSize: 13, margin: '6px 0 12px' }}>
        What must be in place before the shop takes real Orders. It ticks itself off; key values are never shown.
        {!live && ' The Vercel settings shown are this preview’s; Production is checked on the live site.'}
      </div>
      <div style={{ fontSize: 13, margin: '0 0 12px' }}>
        On launch day, <Link href="/kitchen/clear-test-data">clear the test data</Link> just before switching the shop on.
      </div>
      {groups.map(g => (
        <div key={g.key} style={{ marginBottom: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.5, margin: '0 0 6px' }}>{g.title}</div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {items
              .filter(i => i.group === g.key)
              .map(i => (
                <li key={i.label} style={{ display: 'flex', gap: 10, padding: '6px 0', borderTop: '1px solid rgba(0,0,0,0.08)', fontSize: 14 }}>
                  <span aria-label={i.done ? 'Done' : 'To do'} style={{ fontWeight: 700, color: i.done ? '#1B4332' : '#a14d00', minWidth: 16 }}>
                    {i.done ? '✓' : '○'}
                  </span>
                  <span>
                    <b>{i.label}</b>
                    {!i.done && (
                      <>
                        <br />
                        <span style={{ opacity: 0.8 }}>{i.fix}</span>
                        {i.href && (
                          <>
                            {' '}
                            <Link href={i.href}>Open →</Link>
                          </>
                        )}
                      </>
                    )}
                  </span>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </details>
  );
}
