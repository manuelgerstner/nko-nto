/**
 * Company or invitation details entered at sign-up. They are sent to the backend
 * once the email is confirmed, because there is no token before that.
 */
const KEY = 'nko-pending-registration';

export function savePendingRegistration(pending) {
  localStorage.setItem(KEY, JSON.stringify(pending));
}

export function getPendingRegistration(email) {
  try {
    const pending = JSON.parse(localStorage.getItem(KEY));
    return pending?.email?.toLowerCase() === email?.toLowerCase() ? pending : null;
  } catch {
    return null;
  }
}

export function clearPendingRegistration() {
  localStorage.removeItem(KEY);
}
