# Security policy

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Report them privately through GitHub: go to the repository's **Security** tab and choose **Report a vulnerability**. You'll get a reply as soon as possible, and we'll agree on a fix and a disclosure date together.

## What's in scope

- The template site (`src/`), its build scripts and checks.
- The skill instructions (`SKILL.md`, `profiles/`), for example an instruction that could lead an agent to change or leak a user's code or secrets.

## Good to know

- The generated site is static: no server, no accounts, no data collection. It stores only lesson progress and the theme in your browser.
- The code profile reads a repository; it never pushes, opens pull requests or runs the analysed code. Fix prompts tell your own agent not to push until you say so.
- The sample project in `test/fixtures/shopfast-demo/` contains a deliberately fake, truncated key (`sb_secret_9f2c...`) for the "secret in browser code" example. It is not a real credential.
