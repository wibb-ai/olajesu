import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres';

/*
 * Data only: the launch delivery settings as confirmed by the owner on 20 Dec 2026, entered here
 * because Claude can't sign in to Admin. Runs once. Change them in Admin from now on.
 */
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const current = await payload.findGlobal({ slug: 'delivery-settings', depth: 0, req, overrideAccess: true });
  const twoDays = (day: string) => ({ day, cutoffDaysBefore: 2, cutoffHour: '24', window: '' });
  const sameDay = (day: string) => ({ day, cutoffDaysBefore: 0, cutoffHour: '12', window: '12pm to 8pm' });
  const closed = (date: string, note: string) => ({ date: `${date}T12:00:00.000Z`, note });

  await payload.updateGlobal({
    slug: 'delivery-settings',
    req,
    overrideAccess: true,
    data: {
      draft: false,
      deliveryDays: [twoDays('2'), twoDays('3'), twoDays('4'), twoDays('5'), sameDay('6'), sameDay('0')],
      closedDates: [closed('2026-12-24', 'Christmas Eve'), closed('2026-12-25', 'Christmas Day'), closed('2026-12-31', "New Year's Eve"), closed('2027-01-01', "New Year's Day")],
      areas: [
        { name: 'Manchester and Salford', fee: 5, freeOver: 50, postcodes: 'M' },
        { name: 'Stockport', fee: 5, freeOver: 50, postcodes: 'SK1, SK2, SK3, SK4, SK5, SK6, SK7, SK8' },
        { name: 'Oldham', fee: 5, freeOver: 50, postcodes: 'OL1, OL2, OL3, OL4, OL5, OL6, OL7, OL8, OL9' },
      ],
      deliveryWindow: '12pm to 9pm',
      failedDelivery:
        "If no one is in, our driver will call you and wait 10 minutes. If we still can't hand it over, we'll take your Order back to the kitchen, and you can collect it from us the same day, until 8pm. We can't refund Meals we couldn't deliver, because they're cooked fresh for you.",
      collection: {
        enabled: true,
        address: (current.collection?.address ?? '').trim() || undefined,
        times: 'between 12pm and 8pm',
      },
    } as never,
  });
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Settings, not schema: nothing to undo. Change them in Admin.
}
