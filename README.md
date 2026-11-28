# Maison Bogo

> *Every order, eventually.*

A luxury landing page, a small API and three benchmark suites, all built around the world's most patient sorting algorithm. Bogosort shuffles a list at random until it happens to be sorted. Nothing about it is efficient, which is exactly why it makes a good stage for a demo.

## The cast

| Part | Language | Job |
| --- | --- | --- |
| `public/index.html` | HTML, CSS, JavaScript (one file) | The storefront and the live shuffling demo |
| `src/` | TypeScript on Node | Static hosting, waitlist API and bogosort API, no runtime dependencies |
| `python/` | Python 3 | Seeded benchmark that compares real shuffle counts with theory |
| `java/` | Java 11+ | The same benchmark, as a cross-check |

## Product structure

```
maison-bogo/
├── package.json
├── tsconfig.json
├── README.md
├── public/
│   └── index.html         landing page, styles and scripts together
├── src/
│   ├── server.ts          HTTP server, routing, validation, rate limit
│   ├── bogosort.ts        seeded bogosort with a shuffle budget
│   ├── bogosort.test.ts   unit tests (node:test)
│   └── store.ts           waitlist persistence (JSON file, atomic writes)
├── python/
│   ├── bogo.py            benchmark CLI
│   └── test_bogo.py       unit tests (unittest)
├── java/
│   └── BogoSort.java      benchmark CLI
└── data/
    └── waitlist.json      created on first signup
```

## Quick start

You need Node 18 or newer.

```bash
npm install
npm run build
npm test
npm start            # http://localhost:3000
```

Set `PORT` to change the port and `DATA_FILE` to move the waitlist file.

Python benchmark:

```bash
cd python
python3 test_bogo.py
python3 bogo.py --max-size 7 --trials 200 --seed 2026
```

Java benchmark (JDK 11 or newer):

```bash
cd java
java BogoSort.java 7 200 2026
```

## API

| Method and path | Body | Result |
| --- | --- | --- |
| `GET /api/health` | none | `{ status, uptime, waitlist }` |
| `POST /api/waitlist` | `{ "email": "you@company.com" }` | `201 added`, `200 exists`, `422` on a bad address |
| `POST /api/bogosort` | `{ "values": number[], "seed"?: number, "maxShuffles"?: number }` | `200` with `sorted`, `shuffles`, `seed`, `ms`; `408` if the budget runs out |

Limits: 1 to 9 values per request, a budget of at most 5,000,000 shuffles, 10 KB request bodies and 30 POSTs per minute per address.

```bash
curl -s -X POST localhost:3000/api/bogosort \
  -H 'content-type: application/json' \
  -d '{"values":[25,32,12,7,20],"seed":42}'
```

A seed makes a run repeatable: the same input and seed always produce the same shuffle count.

## What the numbers should look like

For `n` distinct items the odds that one shuffle sorts the list are 1 in `n!`. Starting from a random order, the expected number of shuffles is `n! − 1`. Averages from the Python and Java tools should drift toward that column as the trial count grows.

| n | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| expected shuffles | 5 | 23 | 119 | 719 | 5,039 | 40,319 | 362,879 |

Best case is linear: one pass over an already sorted list. Worst case is unbounded, which is why every entry point here takes a shuffle budget.

## Design notes

- The shuffle is Fisher-Yates. Sorting with `() => Math.random() - 0.5` looks similar but does not give every permutation equal odds.
- The server serves only files inside `public/` and answers path tricks with 404 or 403.
- Waitlist writes go to a temporary file and are renamed into place, so a crash cannot leave half a file.
- The server keeps no secrets and sends no email. The waitlist is a file you read yourself.

## Reference

Gruber, H., Holzer, M., & Ruepp, O. (2007). Sorting the slow way: An analysis of perversely awful randomized sorting algorithms. In P. Crescenzi, G. Prencipe, & G. Pucci (Eds.), *Fun with algorithms* (pp. 183–197). Springer.
