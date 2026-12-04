'use client';

import Link from 'next/link';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';

import r from './receipt.module.css';

/*
 * Printing a kitchen ticket. The page is printed with the browser's own Print, so it works on
 * any printer the device can print to: an AirPrint receipt printer from the iPad, or the
 * built-in printer of an Android handheld.
 */

// Settings remembered on this device: the roll width, and whether Accept prints a ticket.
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

export const receiptUrl = (id: number, print = true) => `/kitchen/orders/${id}/receipt${print ? '?print=1' : ''}`;

/**
 * Opens the ticket in a new tab and prints it. Call straight from a tap: browsers only allow a
 * new tab from a tap. Returns the tab, so a caller that waits for something first can point it
 * at the ticket afterwards (or close it if that failed).
 */
export function openReceipt(id?: number) {
  const w = window.open(id ? receiptUrl(id) : 'about:blank', '_blank');
  return w;
}

/** A plain link to the ticket in a new tab: links aren't caught by pop-up blockers. */
export function PrintButton({ id, className, children = 'Print' }: { id: number; className?: string; children?: ReactNode }) {
  return (
    <a href={receiptUrl(id)} target="_blank" rel="noopener" className={className} style={{ textDecoration: 'none', display: 'inline-block' }}>
      {children}
    </a>
  );
}

/** The ticket page's controls (not printed), and printing straight away when opened to print. */
export function ReceiptFrame({ back, autoPrint, children }: { back: string; autoPrint: boolean; children: ReactNode }) {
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
      <div className={`${r.ticket} ${width === '58' ? r.w58 : r.w80}`}>{children}</div>
    </div>
  );
}
