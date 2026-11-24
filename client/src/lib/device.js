// What this browser remembers between visits (Nov 24). Never the password or the sign-in token
// (the token stays in memory, AuthContext). Every read and write is wrapped, because storage can be
// blocked or full (private windows, strict settings) and the app must work without it.
//   finsight-last-account   { email, name } of the last sign-in, if the user ticked "Remember my email"
//   finsight-u<id>-<key>    per-user choices: last page, last dashboard month
//   finsight-u<id>-draft-*  unsaved form drafts, removed on sign-out
// "Forget this device" removes all of them (theme and glass settings stay: they are not personal).

const ACCOUNT_KEY = 'finsight-last-account';
const userKey = (userId, key) => `finsight-u${userId}-${key}`;

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    if (value === null || value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked: nothing is remembered */
  }
}
function removeWhere(test) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && test(k)) localStorage.removeItem(k);
    }
  } catch {
    /* nothing to remove */
  }
}

export const getLastAccount = () => {
  const a = read(ACCOUNT_KEY);
  return a && typeof a.email === 'string' ? a : null;
};
export const setLastAccount = (account) => write(ACCOUNT_KEY, account ? { email: account.email, name: account.name || '' } : null);

export const getUserPref = (userId, key) => (userId ? read(userKey(userId, key)) : null);
export const setUserPref = (userId, key, value) => userId && write(userKey(userId, key), value);

export const getDraft = (userId, name) => getUserPref(userId, `draft-${name}`);
export const setDraft = (userId, name, value) => setUserPref(userId, `draft-${name}`, value);
/** On sign-out: drafts can hold figures, so they do not outlive the session on a shared computer. */
export const clearDrafts = (userId) => userId && removeWhere((k) => k.startsWith(userKey(userId, 'draft-')));

/** Everything personal this browser remembers about any FinSight account. */
export function forgetDevice() {
  removeWhere((k) => k === ACCOUNT_KEY || /^finsight-u\d+-/.test(k));
}
