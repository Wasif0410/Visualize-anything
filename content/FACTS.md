# Facts

Lessons may only state what is written here. Compile it from the real sources first (code, docs, READMEs, architecture notes), **one fact per line, each with its source**. Mark anything uncertain `(unclear)` and leave it out of lessons until it's confirmed. Mark future work `(planned)`.

The example lessons describe a fictional bookstore, so the facts below are made up. Replace them with your own.

## System
- The public website and the app run as separate services on separate addresses. _(source: example)_
- The app is one server with modules: Auth, Catalog, Orders, Messages. _(source: example)_
- Only the server connects to the database. _(source: example)_
- The website's **Sign in** link opens the app. _(source: example)_
- Only the Orders module calls the card partner and holds its secret key; Orders also keeps the cart. _(source: example)_
- The Messages module sends order receipts by email; nothing comes back through it. _(source: example)_
- When Orders records an order it checks the price again and reserves the book. _(source: example)_
- The modules share one platform layer: settings, logging and safety checks. _(source: example)_

## Partners
- A card payment partner charges cards; the shop never stores card numbers. _(source: example)_

## Shipping
- The code lives on a code host that keeps every version and handles reviews. _(source: example)_
- Every change runs the automated tests before it is built into a container and deployed. _(source: example)_
- The server sends logs and errors to a monitor, which alerts the team. _(source: example)_

## Planned
- (planned) _Add future work here; lessons must tag it `planned`._

## Concepts
General technical knowledge the lessons teach, in both profiles. Mainstream and checkable: each line has a source.
- An **N+1 query** loads a list with one query, then runs one more query per item; batching the second part with `IN (…)` makes it one query. _(source: https://supabase.com/docs/reference/javascript/in)_
- `await` inside a loop runs the calls one after another; `Promise.all` runs them at the same time but makes just as many calls. _(source: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all)_
- A **cache** serves a stored copy instead of asking the source again; a **TTL** caps how old that copy can get, so a cached value can be stale until it expires or is invalidated. _(source: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching)_
- In **cache-aside**, the app checks the cache first and on a miss loads from the database and fills the cache; when many requests miss at once they all hit the database (a **stampede**). _(source: https://aws.amazon.com/builders-library/caching-challenges-and-strategies/)_
- An in-memory cache lives inside one server process; several servers each keep their own copy, so shared caches such as Redis are used when copies must agree. _(source: https://redis.io/docs/latest/develop/use/patterns/)_
- Supabase's **publishable** key (`sb_publishable_…`, the newer form of the **anon** key) is meant for the browser and is limited by **row level security**; **secret** keys (`sb_secret_…`, like the older **service_role** key) bypass row level security and must stay on the server. A table without row level security is open to any role granted access to it. _(source: https://supabase.com/docs/guides/api/api-keys, https://supabase.com/docs/guides/database/postgres/row-level-security)_
- Config that differs between deploys (keys, URLs) belongs in environment variables, not in code. _(source: https://12factor.net/config)_
- A leaked key stays usable until it is **rotated**; tools such as GitHub secret scanning look for keys in pushed code. _(source: https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning)_
- Calls to another service can fail or time out, so code should catch errors and decide what the user sees. _(source: https://docs.stripe.com/error-handling)_
- Retrying a failed call can repeat its effect; retries should be limited, spaced out with **backoff and jitter**, and only used for safe or idempotent calls. _(source: https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)_
- An **idempotency key** lets a payment API recognise a repeated request and return the first result instead of acting twice. _(source: https://docs.stripe.com/api/idempotent_requests)_
- A **webhook** is a message a partner sends to your server when something happens (for example a payment succeeding); it is how you learn the final result. _(source: https://docs.stripe.com/webhooks)_
- A card payment partner can keep card numbers off your servers entirely, which shrinks what you have to protect. _(source: https://docs.stripe.com/security)_
- **Continuous integration** runs the build and tests automatically on every change, so problems surface while the change is small. _(source: https://martinfowler.com/articles/continuousIntegration.html, https://docs.github.com/en/actions/about-github-actions/about-continuous-integration-with-github-actions)_
- **Preview / staging** deployments give each change its own copy of the app to try before production. _(source: https://vercel.com/docs/deployments/environments)_
- **Blue-green deployment** keeps the old version running beside the new one so traffic can switch back quickly. _(source: https://martinfowler.com/bliki/BlueGreenDeployment.html)_
- Monitoring watches the four **golden signals**: latency, traffic, errors and saturation; alerts should fire on symptoms users feel. _(source: https://sre.google/sre-book/monitoring-distributed-systems/)_
- A **container** packages an app with everything it needs, so the same image runs the same way everywhere. _(source: https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/)_
- A database **index** lets it find rows without reading the whole table, at the cost of slower writes and more storage. _(source: https://www.postgresql.org/docs/current/indexes-intro.html)_
- Next.js **route handlers** (`app/**/route.ts`) are server code: they run on the server, never in the browser. _(source: https://nextjs.org/docs/app/building-your-application/routing/route-handlers)_
- HTTP is request and response: the browser asks, the server answers, and each request stands on its own. _(source: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview)_
- Broken access control and leaked secrets are among the most common web security problems. _(source: https://owasp.org/www-project-top-ten/)_
- In the Next.js App Router, pages are **Server Components** by default; `'use client'` marks a boundary, and that file plus everything it imports ships to the browser. _(source: https://nextjs.org/docs/app/getting-started/server-and-client-components, https://nextjs.org/docs/app/api-reference/directives/use-client)_
- Next.js only puts environment variables prefixed `NEXT_PUBLIC_` into browser code; the rest exist only on the server. _(source: https://nextjs.org/docs/app/guides/environment-variables)_
- React effects don't run on the server, so a page that fetches in an effect arrives without its data, and chained fetches form a network waterfall. _(source: https://react.dev/reference/react/useEffect)_
- supabase-js returns `{ data, error }` instead of throwing, and `select()` can embed related tables. _(source: https://supabase.com/docs/reference/javascript/select)_
- Supabase serves each table over a web API; secret keys act as the `service_role` role, which bypasses row level security, and a secret key sent from a browser is refused with 401. _(source: https://supabase.com/docs/guides/api, https://supabase.com/docs/guides/api/api-keys)_
- Payment API secret keys are for the server only; publishable keys are for the browser. _(source: https://docs.stripe.com/keys)_
- In a Stripe Checkout session, `line_items.price` is the id of a Stripe Price, and a completed payment emits `checkout.session.completed`, which is how fulfilment should be triggered. _(source: https://docs.stripe.com/api/checkout/sessions/create, https://docs.stripe.com/checkout/fulfillment)_
- Stripe signs webhooks (`Stripe-Signature`, checked against the raw body), may deliver an event more than once, and retries failed deliveries for up to three days in live mode. _(source: https://docs.stripe.com/webhooks)_
- After a lost connection a Stripe call's result is indeterminate; invalid requests raise `StripeInvalidRequestError`. _(source: https://docs.stripe.com/error-handling)_
- Stripe keeps idempotency keys for at least 24 hours and rejects a reused key sent with different parameters. _(source: https://docs.stripe.com/api/idempotent_requests)_
- stripe-node waits 80 seconds by default and retries network failures (`maxNetworkRetries`) with backoff and idempotency keys added for you. _(source: https://github.com/stripe/stripe-node#configuration)_
- 502 Bad Gateway means a server upstream failed; 500 is a generic server error. _(source: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/502, https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/500)_
- Checks in the browser are easy to bypass, so input has to be validated on the server. _(source: https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation, https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)_
- Broken access control is first in the OWASP Top 10 (2021); an **insecure direct object reference** finds a record by its id without checking its owner, and hard-to-guess ids are only an extra layer. _(source: https://owasp.org/Top10/2021/A01_2021-Broken_Access_Control/, https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html)_
- **Least privilege**: give each part only the access its job needs. _(source: https://csrc.nist.gov/glossary/term/least_privilege)_
- After a secret leaks into git history, revoke or rotate it first; rewriting history doesn't reach forks and clones. _(source: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)_
- Modules in one program versus separate services trade firmer walls and separate deploys against network calls that can fail and more to run. _(source: https://martinfowler.com/articles/microservice-trade-offs.html)_
- A part whose failure stops the whole system is a **single point of failure**; a **load balancer** with health checks spreads traffic across redundant servers. _(source: https://learn.microsoft.com/en-us/azure/well-architected/reliability/redundancy, https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/what-is-load-balancing.html)_
- Caching details: hit rate, request coalescing, soft and hard TTLs, cold caches on new servers, and local versus shared caches. _(source: https://aws.amazon.com/builders-library/caching-challenges-and-strategies/)_
- **stale-while-revalidate** serves a stored copy while a fresh one is fetched in the background. _(source: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control)_
- GitHub can require status checks to pass before a pull request merges (branch protection). _(source: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)_
- Flaky (non-deterministic) tests erode trust in a test suite; quarantine and fix them. _(source: https://martinfowler.com/articles/nonDeterminism.html)_
- `npm ci` installs exactly what the lockfile lists and fails if it is missing or out of date. _(source: https://docs.npmjs.com/cli/v10/commands/npm-ci)_
- A database **migration** is SQL that changes the schema; Supabase branching gives each pull request its own database, starting without data. _(source: https://supabase.com/docs/guides/deployment/database-migrations, https://supabase.com/docs/guides/deployment/branching)_
- Keep staging and production alike (dev/prod parity). _(source: https://12factor.net/dev-prod-parity)_
- Vercel Instant Rollback points the domain back at a previous deployment and does not undo database changes. _(source: https://vercel.com/docs/instant-rollback)_
- Next.js `onRequestError` in `instrumentation.ts` (Next.js 15+) reports server errors. _(source: https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation)_
- Watch latency as percentiles; every page should be actionable; alert on symptoms rather than causes, and too many alerts get ignored. _(source: https://sre.google/sre-book/monitoring-distributed-systems/)_
- Blue-green deployments need database changes that both versions can live with. _(source: https://martinfowler.com/bliki/BlueGreenDeployment.html)_
- HTTP is stateless; cookies let a site keep a session across requests. _(source: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview)_
