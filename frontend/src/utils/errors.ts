import axios from "axios";

/**
 * Extract a human-readable message from a failed API call.
 * Actix-web error bodies are plain text, so `error.response.data` is
 * usually a string; fall back to the Axios message or the given default.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (typeof data === "string" && data.trim().length > 0) {
      return data;
    }
    if (data && typeof data === "object" && "error" in data) {
      const message = (data as { error?: unknown }).error;
      if (typeof message === "string" && message.trim().length > 0) {
        return message;
      }
    }
    if (error.message) {
      return error.message;
    }
  }
  return fallback;
}
