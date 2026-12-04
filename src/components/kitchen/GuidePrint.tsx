'use client';

import s from '../shop/shop.module.css';
import g from './guide.module.css';

/** Prints the guide (one A4 sheet). */
export function GuidePrint() {
  return (
    <div className={g.printBtn}>
      <button className={s.pillDark} onClick={() => window.print()}>
        Print this guide
      </button>
    </div>
  );
}
