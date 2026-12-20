/**
 * Writes text to the system clipboard using the standard Web Clipboard API,
 * falling back to a temporary textarea + execCommand when unavailable.
 * Never throws: returns a structured success/error result.
 */
export async function writeTextToClipboard(
  text: string
): Promise<{ ok: boolean; error?: string }> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true };
    } catch (err) {
      const fallback = tryExecCommandCopy(text);
      if (fallback.ok) {
        return fallback;
      }
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Clipboard write failed.",
      };
    }
  }

  return tryExecCommandCopy(text);
}

function tryExecCommandCopy(text: string): { ok: boolean; error?: string } {
  if (typeof document === "undefined" || !document.body) {
    return { ok: false, error: "Clipboard API is unavailable in this environment." };
  }

  const textarea = document.body.createEl("textarea", {
    cls: "canvas-stash-hidden-textarea",
    attr: { readonly: "true" },
  });
  textarea.value = text;
  try {
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    return ok
      ? { ok: true }
      : { ok: false, error: "Browser copy command returned false." };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Fallback clipboard copy failed.",
    };
  } finally {
    document.body.removeChild(textarea);
  }
}

/**
 * Reads clipboard text strictly on demand (never polled in background).
 * Returns an empty string if permission is denied or unavailable.
 */
export async function readTextFromClipboardOnDemand(): Promise<string> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.readText) {
    try {
      return await navigator.clipboard.readText();
    } catch {
      return "";
    }
  }
  return "";
}
