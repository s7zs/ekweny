import { common } from './strings/common';
import { customerStrings } from './strings/customer';
import { shopStrings } from './strings/shop';
/** Every UI string as [English, Arabic]. */
export const STRINGS = { ...common, ...customerStrings, ...shopStrings };
