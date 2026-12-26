/** Provider-independent authentication error. `code` is a key of MESSAGES. */
export class AuthError extends Error {
  constructor(code, cause) {
    super(MESSAGES[code] ?? cause?.message ?? code, { cause });
    this.name = 'AuthError';
    this.code = code;
  }
}

const MESSAGES = {
  'invalid-credentials': 'Invalid email or password.',
  'not-confirmed': 'Please verify your email address first.',
  'email-in-use': 'An account with this email already exists.',
  'weak-password': 'Password does not meet the requirements. Use a longer password.',
  'invalid-input': 'Please check the details you entered.',
  'invalid-code': 'That code is not correct.',
  'expired-code': 'That code has expired. Request a new one.',
  'too-many-requests': 'Too many attempts. Please try again later.',
  'unsupported-step': 'This account needs an extra sign-in step that is not supported here.',
};

export function authErrorMessage(err, fallback) {
  return MESSAGES[err?.code] ?? fallback;
}
