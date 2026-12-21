import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres';

/**
 * Launch settings the owner confirmed on 21 December 2026: the Kitchen inbox, the business
 * details shown on Help, Terms and Privacy, and the Kitchen days and units for food safety.
 * Data only: no schema change.
 */
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  await payload.updateGlobal({
    slug: 'kitchen-settings',
    req,
    overrideAccess: true,
    data: { kitchenInbox: 'orders@olajesu.com' } as never,
  });

  await payload.updateGlobal({
    slug: 'site-pages',
    req,
    overrideAccess: true,
    data: {
      business: {
        company: 'OLAJESU KITCHEN SERVICES LTD',
        companyNumber: '15965762',
        registeredAddress: 'Unit 3, 20-22 Mary Street\nManchester\nM3 1DZ',
        ico: 'ZC331405',
      },
    } as never,
  });

  const unit = (name: string, kind: 'fridge' | 'freezer') => ({
    name,
    kind,
    inUse: true,
  });
  await payload.updateGlobal({
    slug: 'food-safety-settings',
    req,
    overrideAccess: true,
    data: {
      // Monday to Saturday (0 is Sunday).
      kitchenDays: ['1', '2', '3', '4', '5', '6'],
      units: [
        unit('Fridge 1', 'fridge'),
        unit('Fridge 2', 'fridge'),
        unit('Freezer 1', 'freezer'),
        unit('Freezer 2', 'freezer'),
        unit('Freezer 3', 'freezer'),
        unit('Freezer 4', 'freezer'),
      ],
    } as never,
  });
}

export async function down(_args: MigrateDownArgs): Promise<void> {}
