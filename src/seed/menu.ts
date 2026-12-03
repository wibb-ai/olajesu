/**
 * Loads the launch menu into the database DATABASE_URL points at. On the preview or live site,
 * use the "Load the starter menu" page in the kitchen screens instead.
 *
 *   npm run seed
 */
import { getPayload } from 'payload';

import { loadStarterMenu } from '../lib/starterMenu';
import config from '../payload.config';

const payload = await getPayload({ config });
const { added, kept } = await loadStarterMenu(payload);
for (const line of added) payload.logger.info(`added ${line}`);
for (const line of kept) payload.logger.info(`kept ${line}`);
process.exit(0);
