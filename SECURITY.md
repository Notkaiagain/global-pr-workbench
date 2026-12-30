# Privacy and security

The static app uses bundled scripts and local map data. Its content security policy blocks programmatic network connections. Opening an article visits the external source. A web host can log page requests. The optional command-line search sends the query to an external service after confirmation.

- Use fictional examples on public deployments. For confidential work, run a reviewed copy locally on a dedicated origin and browser profile. Other scripts on the same origin can read browser storage, even across repository paths.
- Changes live in memory by default. Remember on this device writes unencrypted browser storage. Use one tab. Clear workspace removes the saved entry for this origin. Clear site data before reusing a shared device.
- Never paste credentials, signed links, embargoed material or personal contact details into a public demo. Review imported links before opening them. Only process trusted files.
- Keep data, local settings and search results outside source control. Review staged files and commit author metadata before pushing. Ignore rules cannot protect files already tracked.
- For private data providers, keep authentication in a separate local process with an operating system secret store. Export only the approved fields described in the README.
- Report security issues privately through the repository's private reporting channel if available. Use synthetic examples. Never include live credentials or private records in a public issue.

## Storage boundaries

This version scopes the saved copy to the deployment path. This helps avoid accidental overlap but does not isolate scripts on the same origin. Older copies using the previous storage format are not read, migrated or deleted. Clear old copies separately in the original browser profile. Back up any important records first.

A changed storage snapshot stops subsequent writes from a stale tab. This is a best-effort safeguard. Simultaneous edits are not transactional. Keep one tab open. A cleared copy may still be visible in another tab until that tab closes. The app has no encrypted vault, user authentication, shared backend or automatic backup.

The import filter drops URL fragments and rejects common credential parameters. It cannot detect secrets in free text, paths or every custom query field. Inspect files before importing. The collector creates a new output file outside the repository and requests owner-only permissions on POSIX systems. Choose a private folder on all platforms.
