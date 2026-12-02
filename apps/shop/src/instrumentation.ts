// Runs once when the server starts. Fails start-up clearly if a required variable is missing.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { env } = await import("@ibrandz/core/env");
    env();
  }
}
