export interface JsonValidationResult {
  valid: boolean;
  formatted?: string;
  minified?: string;
  error?: string;
}

/**
 * Validates, pretty-prints, and minifies JSON text safely without throwing.
 */
export function validateJson(input: string, indent = 2): JsonValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: false, error: "Input is empty." };
  }
  try {
    const parsed: unknown = JSON.parse(trimmed);
    return {
      valid: true,
      formatted: JSON.stringify(parsed, null, indent),
      minified: JSON.stringify(parsed),
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid JSON.",
    };
  }
}

export function formatJson(input: string, indent = 2): JsonValidationResult {
  return validateJson(input, indent);
}

export function minifyJson(input: string): JsonValidationResult {
  return validateJson(input, 0);
}
