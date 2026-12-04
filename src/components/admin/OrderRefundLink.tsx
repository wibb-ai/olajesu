'use client';

import { useDocumentInfo } from '@payloadcms/ui';

/** On an Order in the dashboard: the way to its kitchen screen, to move it on, refund or cancel it. */
export default function OrderRefundLink() {
  const { id } = useDocumentInfo();
  if (!id) return null;
  return (
    <div style={{ margin: '0 0 24px' }}>
      <a href={`/kitchen/orders/${id}`} style={{ display: 'inline-block', background: '#1B4332', color: '#fff', padding: '10px 18px', borderRadius: 999, fontWeight: 700, textDecoration: 'none' }}>
        Open in the kitchen screens →
      </a>
      <div style={{ fontSize: 12, opacity: 0.7, marginTop: 6 }}>Move it to its next step, or refund or cancel it (Master admins). Refunds go back to the card through Stripe.</div>
    </div>
  );
}
