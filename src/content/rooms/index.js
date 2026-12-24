import { bank_old } from './bank_old.js';
import { bank_docks } from './bank_docks.js';
import { bank_frost } from './bank_frost.js';
import { casino } from './casino.js';
import { train } from './train.js';
import { prison } from './prison.js';
import * as side from './side_banks.js';
import * as houses from './houses.js';
import * as tower from './tower.js';

export const ROOMS = { bank_old, bank_docks, bank_frost, casino, train, prison, ...side, ...houses, ...tower };
