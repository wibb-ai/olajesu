'use client';

import Link from 'next/link';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';

import r from './receipt.module.css';

/*
 * Printing a kitchen ticket. The page is printed with the browser's own Print, so it works on
 * any printer the device can print to: an AirPrint receipt printer from the iPad, or the
 * built-in printer of an Android handheld.
 */

// Settings remembered on this device: the roll width, and whether Accept and Packed print.
const listeners = new Set<() => void>();
const read = (key: string, fallback: string) => {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
  listeners.forEach(l => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function usePaperWidth() {
  const width = useSyncExternalStore(subscribe, () => read('kitchen-paper', '80'), () => '80');
  return [width === '58' ? '58' : '80', (w: '58' | '80') => write('kitchen-paper', w)] as const;
}

export function usePrintOnAccept() {
  const on = useSyncExternalStore(subscribe, () => read('kitchen-print-on-accept', 'on') === 'on', () => false);
  return [on, (next: boolean) => write('kitchen-print-on-accept', next ? 'on' : 'off')] as const;
}

/** The kitchen ticket ("receipt"), or the Customer slip that goes in the bag. */
export type Sheet = 'receipt' | 'slip';
export const receiptUrl = (id: number, sheet: Sheet = 'receipt') => `/kitchen/orders/${id}/${sheet}?print=1`;

/**
 * Opens an empty tab for a ticket or slip. Call straight from a tap: browsers only allow a new
 * tab from a tap. The caller points it at the page afterwards (or closes it if something failed).
 */
export const openPrintTab = () => window.open('about:blank', '_blank');

/** A plain link to the ticket or slip in a new tab: links aren't caught by pop-up blockers. */
export function PrintButton({ id, sheet, className, children = 'Print' }: { id: number; sheet?: Sheet; className?: string; children?: ReactNode }) {
  return (
    <a href={receiptUrl(id, sheet)} target="_blank" rel="noopener" className={className} style={{ textDecoration: 'none' }}>
      {children}
    </a>
  );
}

/** The ticket page's controls (not printed), and printing straight away when opened to print. */
export function ReceiptFrame({ back, autoPrint, warning, children }: { back: string; autoPrint: boolean; warning?: string; children: ReactNode }) {
  const [width, setWidth] = usePaperWidth();
  useEffect(() => {
    if (!autoPrint) return;
    // Let the page lay out at the remembered width first.
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [autoPrint]);

  return (
    <div className={r.screen}>
      <div className={r.controls}>
        <button className={r.btn} onClick={() => window.print()}>
          Print
        </button>
        <span style={{ fontSize: 13 }}>Paper:</span>
        {(['80', '58'] as const).map(w => (
          <button key={w} className={`${r.chip} ${width === w ? r.chipOn : ''}`} aria-pressed={width === w} onClick={() => setWidth(w)}>
            {w} mm
          </button>
        ))}
        <Link href={back} className={r.back}>
          Back to the Order
        </Link>
      </div>
      {warning && (
        <div className={r.warning} role="alert">
          {warning}
        </div>
      )}
      <div className={`${r.ticket} ${width === '58' ? r.w58 : r.w80}`}>{children}</div>
    </div>
  );
}
