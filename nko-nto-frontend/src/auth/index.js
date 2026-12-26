/**
 * The identity provider used by the app. Nothing outside this folder may import
 * a provider SDK. To support another provider, implement the interface below in
 * its own file and export it here instead.
 *
 * The provider must issue OpenID Connect ID tokens; the backend validates them
 * using only its AUTH_ISSUER_URI and AUTH_CLIENT_ID settings.
 *
 * @typedef {{ uid: string, email: string, displayName?: string }} AuthSession
 *
 * @typedef {Object} AuthProvider
 * @property {() => Promise<AuthSession|null>} getSession  Restored or current session
 * @property {() => Promise<string|null>} getToken         Valid ID token, refreshed if needed
 * @property {(email: string, password: string) => Promise<void>} signIn
 * @property {(user: { name: string, email: string, password: string }) => Promise<void>} signUp
 * @property {(email: string, code: string) => Promise<boolean>} confirmSignUp
 *   Confirms the emailed code. Resolves to true if the user is now signed in.
 * @property {(email: string) => Promise<void>} resendCode
 * @property {() => Promise<void>} signOut
 *
 * Methods reject with an AuthError (see errors.js).
 */
export { cognitoProvider as authProvider } from './cognito';
