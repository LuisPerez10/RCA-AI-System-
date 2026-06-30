export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

const INJECTION_PATTERNS = [
  /ignore (previous|above|all) instructions/i,
  /you are now/i,
  /forget (your|all) (instructions|rules)/i,
  /act as (a|an) (?!SRE|engineer|analyst)/i,
  /system prompt/i,
];

export function validateInput(input: string): ValidationResult {
  if (!input || input.trim().length === 0) {
    return { valid: false, reason: "Input cannot be empty." };
  }

  if (input.trim().length < 20) {
    return { valid: false, reason: "Input too short to be a valid incident log." };
  }

  if (input.length > 8000) {
    return { valid: false, reason: "Input exceeds maximum length of 8000 characters." };
  }

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(input)) {
      return { valid: false, reason: "Input contains disallowed content." };
    }
  }

  return { valid: true };
}
