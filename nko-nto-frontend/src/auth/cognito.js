import { Amplify } from 'aws-amplify';
import {
  autoSignIn, confirmSignUp, fetchAuthSession, resendSignUpCode, signIn, signOut, signUp,
} from 'aws-amplify/auth';
import { AuthError } from './errors';

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID,
      userPoolClientId: import.meta.env.VITE_COGNITO_CLIENT_ID,
    },
  },
});

const ERROR_CODES = {
  NotAuthorizedException: 'invalid-credentials',
  UserNotFoundException: 'invalid-credentials',
  UserNotConfirmedException: 'not-confirmed',
  UsernameExistsException: 'email-in-use',
  InvalidPasswordException: 'weak-password',
  InvalidParameterException: 'invalid-input',
  CodeMismatchException: 'invalid-code',
  ExpiredCodeException: 'expired-code',
  LimitExceededException: 'too-many-requests',
  TooManyRequestsException: 'too-many-requests',
  TooManyFailedAttemptsException: 'too-many-requests',
};

async function translateErrors(action) {
  try {
    return await action();
  } catch (err) {
    if (err instanceof AuthError) throw err;
    throw new AuthError(ERROR_CODES[err.name] ?? 'unknown', err);
  }
}

async function getIdToken() {
  const { tokens } = await fetchAuthSession();
  return tokens?.idToken ?? null;
}

export const cognitoProvider = {
  getSession: () => translateErrors(async () => {
    const claims = (await getIdToken())?.payload;
    return claims ? { uid: claims.sub, email: claims.email, displayName: claims.name } : null;
  }),

  getToken: () => translateErrors(async () => (await getIdToken())?.toString() ?? null),

  signIn: (email, password) => translateErrors(async () => {
    // Amplify refuses to sign in while an earlier session is still stored
    await signOut();
    const { isSignedIn, nextStep } = await signIn({ username: email, password });
    if (nextStep.signInStep === 'CONFIRM_SIGN_UP') throw new AuthError('not-confirmed');
    if (!isSignedIn) throw new AuthError('unsupported-step');
  }),

  signUp: ({ name, email, password }) => translateErrors(async () => {
    await signUp({
      username: email,
      password,
      options: { userAttributes: { email, name }, autoSignIn: true },
    });
  }),

  confirmSignUp: (email, code) => translateErrors(async () => {
    const { nextStep } = await confirmSignUp({ username: email, confirmationCode: code });
    if (nextStep.signUpStep !== 'COMPLETE_AUTO_SIGN_IN') return false;
    try {
      return (await autoSignIn()).isSignedIn;
    } catch {
      return false; // The account is confirmed; the user can still sign in manually
    }
  }),

  resendCode: (email) => translateErrors(async () => {
    await resendSignUpCode({ username: email });
  }),

  signOut: () => translateErrors(() => signOut()),
};
