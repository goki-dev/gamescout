# Test fixtures

Trimmed responses used by the client parsing tests.

- `Steam/`: real responses from the Steam store (region `ph`, December 2026), with fields the clients don't read removed. `storesearch.json` has one made-up entry (`"type":"sub"`) to check that non-app results are skipped.
- `Itad/`: hand-written from the IsThereAnyDeal v2 docs (https://docs.isthereanydeal.com), because real responses need an API key. `history.json` includes an entry without `regular` and one with `"deal": null` as edge cases.

When Steam or ITAD changes a response shape, save a fresh trimmed sample here and update the tests.
