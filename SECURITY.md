# Security Policy

## Supported versions

Security fixes are provided for the latest released `0.4.x` version of this
plugin. Older versions are expected to be upgraded before reporting an issue.

## Reporting a vulnerability

Please report security issues privately through the repository's GitHub
Security tab using **Report a vulnerability** (GitHub private vulnerability
reporting). Do not put API keys, `.env` contents, workspace paths, screenshots
with local paths, or other sensitive data in a public issue.

If private reporting is unavailable, open a minimal public issue asking the
maintainer for a private channel; do not include exploit details or secrets in
that issue.

## API keys and privacy

- This repository does not contain an API key. Never commit `.tuzi-skills/.env`
  or any other real credential.
- The plugin resolves the key at call time from DSH credentials, the process
  environment, or `.tuzi-skills/.env`; it does not return the key in tool
  results, route responses, logs, or browser storage.
- Prompts, reference images, and generation parameters are sent to the
  configured Tuzi API. Review that provider's privacy and retention policy
  before sending sensitive content.
- If a key may have been exposed, revoke and rotate it immediately at
  <https://api.tu-zi.com/token>, then inspect commits, artifacts, and logs.

Before publishing screenshots, logs, issues, or commits, remove local absolute
paths, workspace names, account-specific information, and credentials.

## Scope

The plugin runs inside DeepSeek Harness and writes only inside the current
session workspace. Its browser routes are restricted to the local owner and
validate request size, image signatures, file paths, symlinks, and overwrite
intent. Reports of a bypass of those boundaries are in scope.
