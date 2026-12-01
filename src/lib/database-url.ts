const PG_SSL_MODES_EQUIVALENT_TO_VERIFY_FULL = new Set([
  "prefer",
  "require",
  "verify-ca",
]);

/** Makes the current pg-connection-string TLS behavior explicit in connection URLs. */
export function normalizePostgresConnectionString(connectionString: string) {
  try {
    const url = new URL(connectionString);
    const sslMode = url.searchParams.get("sslmode")?.toLowerCase();

    if (sslMode && PG_SSL_MODES_EQUIVALENT_TO_VERIFY_FULL.has(sslMode)) {
      url.searchParams.set("sslmode", "verify-full");
    }

    return url.toString();
  } catch {
    return connectionString;
  }
}
