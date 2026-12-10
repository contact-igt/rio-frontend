/** Pure validators shared by the browser form and the server handlers (no environment access, safe in client bundles). */
export const MAX_EMAIL_LENGTH = 254;
export const CONSENT_TEXT = "I agree to receive blog updates by email from Rio Children's Hospital. I can unsubscribe at any time.";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // the CRM backend's own rule
const TOKEN_PATTERN = /^[0-9a-f]{64}$/i; // randomBytes(32).toString("hex")

export const isValidEmail = (value) => typeof value === "string" && value.length <= MAX_EMAIL_LENGTH && !/[\u0000-\u001f\u007f]/.test(value) && EMAIL_PATTERN.test(value.trim());
export const isValidToken = (value) => typeof value === "string" && TOKEN_PATTERN.test(value);

export const MESSAGES = Object.freeze({
  invalid_email: "Please enter a valid email address.",
  consent_required: "Please tick the consent box to subscribe.",
  rate_limited: "Too many attempts. Please try again in a few minutes.",
  unavailable: "We couldn't complete your subscription right now. Please try again later.",
  success: "Thanks! Please check your inbox and confirm your email to complete your subscription.",
});

/**
 * Unsubscribe links carry a stateless signed token (v2.<client id>.<subscriber id>.<signature>), not a 64-hex token.
 * Only the shape is checked here; the signature (which binds the tenant) is verified by the CRM.
 */
const UNSUBSCRIBE_TOKEN_PATTERN = /^v2\.\d{1,20}\.\d{1,20}\.[A-Za-z0-9_-]{16,128}$/;
export const isValidUnsubscribeToken = (token) => typeof token === "string" && token.length <= 200 && UNSUBSCRIBE_TOKEN_PATTERN.test(token);
