'use client';

import s from './shop.module.css';

/** Prints the page (the shop's header, footer and basket bar are hidden in print). */
export function PrintButton({ label = 'Print this table' }: { label?: string }) {
  return (
    <button type="button" className={s.smallPillLight} onClick={() => window.print()} style={{ fontSize: 12, padding: '10px 14px' }}>
      {label}
    </button>
  );
}
