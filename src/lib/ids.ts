import { sha256 } from 'js-sha256';
let n = 0;
export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 7)}`;
/** Demo-only. In production, hashing belongs on the server with a slow algorithm. */
export const hashPassword = (userId: string, password: string) => sha256(`${userId}:${password}`);
