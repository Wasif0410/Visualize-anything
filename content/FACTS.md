# Facts

Lessons may only state what is written here. Compile it from the real sources first (code, docs, READMEs, architecture notes), **one fact per line, each with its source**. Mark anything uncertain `(unclear)` and leave it out of lessons until it's confirmed. Mark future work `(planned)`.

The example lessons describe a fictional bookstore, so the facts below are made up. Replace them with your own.

## System
- The public website and the app run as separate services on separate addresses. _(source: example)_
- The app is one server with modules: Auth, Catalog, Orders, Messages. _(source: example)_
- Only the server connects to the database. _(source: example)_

## Partners
- A card payment partner charges cards; the shop never stores card numbers. _(source: example)_

## Shipping
- Every change runs the automated tests before it is built into a container and deployed. _(source: example)_
- The server sends logs and errors to a monitor, which alerts the team. _(source: example)_

## Planned
- (planned) _Add future work here; lessons must tag it `planned`._
