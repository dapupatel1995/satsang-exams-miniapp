// The CloudStorage namespace is shared across the user's devices.
// The local cache is separated by Telegram account (or guest), not used for authorization.
const userId = window.App?.inTg ? window.App.user?.id : null;
export const state = Store.open('bookread_v1', {
  localKey: 'tgstore:bookread_v1:' + (userId == null ? (window.App?.inTg ? 'session-'+crypto.randomUUID() : 'guest') : String(userId))
});
export const lastKey = (exam,book) => exam+':'+book+':last';
export const marksKey = (exam,book) => exam+':'+book+':marks';
export const marks = (exam,book) => {
  const saved = state.get(marksKey(exam,book));
  return Array.isArray(saved) ? [...new Set(saved.filter(n=>Number.isInteger(n)&&n>0))].slice(0,50).sort((a,b)=>a-b) : [];
};
