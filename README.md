<p align="center">
  <img src="poster.png" alt="Orca" width="100%">
</p>

# Orca

<p align="center"><a href="https://orca.tabshark.cv"><b>orca.tabshark.cv</b></a></p>

Orca is a programming language that starts easy and stays powerful. The first
program is one line; the same language carries structs, traits, generics,
`Result`-based errors, modules and a standard library with data structures.

```orca
struct Account
    owner: String
    private balance: Int

impl Account
    fn open(owner: String, first: Int) -> Result<Account, String>
        if first < 0
            return err("first deposit cannot be negative")
        ok(Account(owner = owner, balance = first))

    fn deposit(mut self, amount: Int)
        self.balance += amount

    fn balance_of(self) -> Int
        self.balance

let a = Account.open(owner = "Sara", first = 100) catch |e| panic(e)
a.deposit(50)
say a.balance_of()
```

```
$ node cli/orca.mjs run examples/hello.orca
150
```

Read the language at **https://orca.tabshark.cv** — lessons, a book in
Arabic and English, a playground that runs in the browser, and a project.

## New in 0.2

```orca
let [host, port] = "10.0.0.5 443".words()
let sizes = [n * 100 for n in 1..5 if n != 3]
say "${host:>12} ${sizes.sum():,} bytes, ${2 ** 100}"
```

Comprehensions, spread, `let [a, ...rest]`, swaps, `repeat`, ranges with `by`, indexes from
the end, `with` updates, operators on your own structs, `>>`, text blocks, number formats,
whole numbers of any size, blocks under `then`, `json.decode<T>`, `std.random`,
`std.stats`, `std.table`, and `orca new`, `doc` and `explain`. The list with examples, and
the mistakes that were put right, is in [docs/language.md](docs/language.md#new-in-02).

## Run it

```sh
node cli/orca.mjs run examples/library.orca    # run a program
node cli/orca.mjs test examples/library.orca   # run its test blocks
node cli/orca.mjs check examples/library.orca  # parse only
```

Node 20 or newer. No dependencies, no build step: the engine is one ES module.

## Project layout

```
engine/orca-lang.js   the language: tokenizer, parser, interpreter
cli/orca.mjs          run, test and check a file
tests/                language tests, conformance cases, standard library tests
examples/             runnable programs, starting with a full library system
docs/                 the language reference in one file
```

## Tests

```sh
npm test
```

- `tests/lang-tests.mjs` — the language surface: structs, traits, generics,
  `Result`, `?`, `catch`, `mut self`, modules, `match` patterns, test blocks.
- `tests/conformance-tests.mjs` — the error codes the spec promises
  (`E1401`–`E1509`), each case a complete program with its expected result.
- `tests/v02-tests.mjs`: everything that arrived with 0.2.
- `tests/stdlib-tests.mjs` — lists, maps, sets, stacks, queues, deques, heaps,
  trees, graphs, text, math, JSON and `db`.

## What works today

Values and types, `let`/`const`, `if`, `for`, `while`, `match` with ranges,
guards, struct, enum and list patterns, functions and closures, structs with
methods, `private` fields, traits with default methods, generics with bounds,
`dyn` dispatch, `Result` with `?`, `catch`, `try`, `Option`, modules with
`use ./file { name }`, `test` blocks, and the standard library: `List`, `Map`,
`Set`, `Stack`, `Queue`, `Deque`, `MinHeap`, `MaxHeap`, `Tree`, `Graph`,
`str`, `math`, `json`, `fs`, `crypto`, `http`, `log`, `time`, `db`.

Beta: the surface is settled, the details are still moving.

## Licence

Apache License 2.0. See `LICENSE` and `NOTICE`.
