# The Orca language, in one page

## Values

`Int`, `Float`, `Bool`, `String`, `List<T>`, `Map<K, V>`, `Set<T>`, structs,
enums, `Result<T, E>` and `Option` (`T?`). `let` binds a name; `const` fixes it.

```orca
let name = "Sara"
const limit = 10
```

**Copying.** `let b = a` copies: structs and lists are deep-copied, so changing
`b` leaves `a` alone. Passing a value to a function does **not** copy: the
function gets the same map, list, set, queue or stack, and a change it makes is
visible to the caller.

**Raw strings.** `r"\d+"` keeps every character as written: no escapes and no
`${...}`, so a regular expression stays the pattern you meant.

```orca
say r"\d+"                    # \d+
say regex.find("a1b22", r"\d+")
```

## Control flow

```orca
if n > 10
    say "big"
else
    say "small"

for i in 1..5
    say i

while n > 0
    n -= 1

match n
    0 then "zero"
    1..9 then "digit"
    x if x % 2 == 0 then "even"
    _ then "other"
```

`match` patterns: literals, ranges, `_`, bindings, `x if cond`, enum variants,
struct fields (`User(name = n)`), lists (`[a, b]`, `[first, ...rest]`), and `|`
alternatives.

## Functions

```orca
fn area(w: Int, h: Int) -> Int
    w * h

fn greet(name: String, greeting: String = "hello") -> String
    "${greeting}, ${name}"
```

## Structs, traits, generics

```orca
trait Shape
    fn area(self) -> Int
    fn label(self) -> String = "shape"      # a default method

struct Square
    side: Int
    private id: Int

impl Shape for Square
    fn area(self) -> Int = self.side * self.side

impl Square
    fn new(side: Int) -> Square
        Square(side = side, id = 0)

    fn grow(mut self, by: Int)
        self.side += by

fn total<T: Shape>(items: List<T>) -> Int
    let sum = 0
    for x in items
        sum += x.area()
    sum
```

`mut self` may change the receiver; plain `self` may not (`E1505`), and a
`mut self` call on a temporary is `E1510`. `dyn Shape` holds any implementor.

## Errors

```orca
fn open(path: String) -> Result<Int, String>
    if path == ""
        return err("empty path")
    ok(1)

let n = open("a.txt") catch |e| 0
say n

fn load(path: String) -> Result<Int, String>
    let n = open(path)?
    ok(n + 1)
```

`?` passes an `err` outward; `catch` handles it; `try` blocks are `E1406`
without a catch.

## Modules

```orca
use ./math { double }
use std.str

say double(21)
say str.upper("sara")
```

A `private fn` cannot be imported (`E5102`).

## Tests

```orca
test "adds"
    assert_eq(1 + 1, 2)
```

`orca test file.orca` runs them and prints one summary line.

## Tools

```sh
node cli/orca.mjs run  examples/hello.orca     # run a program
node cli/orca.mjs test examples/library.orca   # run its test blocks
node cli/orca.mjs check examples/hello.orca    # parse only
node cli/orca.mjs fmt  examples/hello.orca     # rewrite it in the house style
node cli/orca.mjs lint examples/library.orca   # look for the usual mistakes
node cli/orca.mjs steps examples/hello.orca    # every line as it runs, and what each name held
node cli/orca.mjs repl                         # a line at a time
node cli/orca.mjs new my-app                   # a folder ready to run and test
node cli/orca.mjs doc examples/ports.orca      # its comments as a page
node cli/orca.mjs explain E1301                # what an error code means
node tools/bench.mjs --against eb3087e         # the numbers behind a change
```

`lint` reports four things, each with the same line, column and caret an error has:
a name that is declared and never read (`L1001`), a `Result` that nobody handles
(`L1002`), a comparison with `none` on something that is not an Option (`L1003`), and
a `let` that never changes, where `const` says it better (`L1004`). It exits 1 when it
finds something, so it fits in a commit hook. `fmt -` and `lint -` read standard input.

`repl` keeps every name you define, so a function written on one line is callable on
the next, and an expression prints its value without `say`. A line that opens a block
keeps reading until you leave an empty line. `:help` lists the commands, `:vars` shows
the names you defined, `:reset` forgets them, `:quit` leaves. `createSession()` gives a
tool the same session without the terminal.

`tools/bench.mjs` runs six workloads (the project program, parsing, a million-step
loop, recursion, a long list) and prints medians; `--against <commit>` reads the older
engine out of git and prints both numbers with the change between them.

`fmt` puts the file in the layout the book uses: four spaces per level, one blank
line between top-level declarations, no trailing spaces, one space where the grammar
needs a separator, comments where they were. It never touches the inside of a string,
it refuses a file that does not parse, and it is idempotent: a second run changes
nothing. `fmt --check` exits 1 when the file would change, which is what a commit hook
wants. `--lang ar|en` (or `ORCA_LANG`) chooses the language of error messages.

## Error messages

An error names the file, the line and the column, prints that line with a caret under
the place at fault, and says what happened and what to do next.

```
$ node cli/orca.mjs run hello.orca
hello.orca:2:5: error E1301: "coutn" is not defined
  2 | say coutn
    |     ^^^^^
  what happened: The name "coutn" is used here, and the program never declares it.
  what to do: Declare it first with let, or fix the spelling. Did you mean "count"?
```

`orca run --lang ar file.orca` (or `ORCA_LANG=ar`) writes the same block in Arabic.
`formatError(error, source, { file, lang })` returns it as a string, for a tool that
wants to show it somewhere else, and `explainError(error, lang)` returns just the two
sentences.

## New in 0.2

Every program in this section runs, and `tests/v02-tests.mjs` checks each line of it.

### Lists and maps written in one line

```orca
let squares = [x * x for x in 1..5]                   # [1, 4, 9, 16, 25]
let even = [x for x in squares if x.is_even()]        # [4, 16]
let sizes = {w: w.len() for w in ["to", "orca"]}      # {to: 2, orca: 4}
let all = [0, ...squares, 99]                         # spread a list into a list
let config = {...defaults, "port": 8080}              # and a map into a map
```

Several `for` parts may follow each other, and a later one may use the names of the
earlier ones. The names stay inside the brackets. In a map, `{name: 1}` is the key
`"name"`; a key that has to be worked out goes in brackets: `{[name]: 1}`.

### Taking values apart, and swapping them

```orca
let [first, second, ...rest] = [1, 2, 3, 4]
a, b = b, a                   # the right side is worked out before anything changes
xs[0], xs[-1] = xs[-1], xs[0]
```

A list with a different number of items is `E1211`, never a silent `none`.

### Counting

```orca
repeat 3
    say "again"

for i in 10..0 by -5          # 10, 5, 0
    say i
say 0..1 by 0.25              # [0.0, 0.25, 0.5, 0.75, 1.0]

let xs = [1, 2, 3, 4, 5]
say xs[-1]                    # 5
say xs[2..], xs[..1]          # [3, 4, 5][1, 2]
say xs[0..4 by 2]             # [1, 3, 5]
```

### A copy with a change

```orca
let moved = point with {x = 5}      # point is as it was
```

`with` works on a struct and on a map. A field the struct does not have is `E1507`, and a
private field is `E1206`.

### Operators for your own types

A method with the right name gives a struct its operator:

| operator | method | | operator | method |
|---|---|---|---|---|
| `+` | `add` | | `**` | `pow` |
| `-` | `sub` | | `-x` | `neg` |
| `*` | `mul` | | `==` `!=` | `eq` |
| `/` | `div` | | `<` `<=` `>` `>=` | `cmp`, below 0, 0 or above 0 |
| `//` | `floor_div` | | `say`, `"${x}"` | `to_string` |
| `%` | `rem` | | | |

```orca
impl Vec
    fn add(self, other: Vec) -> Vec = Vec(self.x + other.x, self.y + other.y)
    fn to_string(self) -> String = "<${self.x}, ${self.y}>"

say Vec(1, 2) + Vec(3, 4)     # <4, 6>
```

Two structs of one type are equal when their fields are, with no method at all. An
operator the type does not have is `E1304`, and the message names the method to write.

### Functions that meet

```orca
let clean = trim_it >> lower_it                 # first one, then the other
say names |> .sorted() |> .join(", ")           # the value is the receiver
say scores |> filter(|s| s >= 60) |> take(3)    # no function take: the list's own runs
say 1 |> subtract(10, _)                        # _ says where the value goes
```

### Text

`"""` opens a text block. The first empty line, the closing line and the spaces that every
line shares are dropped, so the block can sit at the depth of the code around it. Quotes
need no escape, and `${...}` works.

A value takes a format after a colon:

| written | 1234.5 or 7 | meaning |
|---|---|---|
| `${x:.2f}` | `1234.50` | two decimals |
| `${x:,.0f}` | `1,235` | commas |
| `${n:03}` | `007` | zeros up to a width |
| `${n:>5}` `${n:<5}` `${n:^5}` | | right, left, middle |
| `${s:*^9}` | | filled with a character |
| `${n:+}` | `+7` | always a sign |
| `${n:x}` `${n:X}` `${n:b}` `${n:o}` | | base 16, 2 and 8 |
| `${r:.1%}` | | a percentage |

### Whole numbers of any size

`2 ** 100` is `1267650600228229401496703205376`. An `Int` never rounds: past 2^53 it keeps
every digit, and it goes back to the fast form when it fits.

### `match` and `catch`

```orca
let n = text.to_int() catch |e| return err("not a number")
match read(line)
    ok(row) then
        rows.push(row)
        count += 1
    err(why) then warn "skipped: ", why
```

An arm may be a block. `ok(x)` and `err(e)` are patterns. After `catch |e|` a statement may
leave the function or the loop: `return`, `break`, `continue`, `say`.

### `json.decode<T>`

```orca
let user = json.decode<User>(text)?
```

The value is checked against the struct, however deep it goes. A field with a default may
be missing. Anything else is an `err` that names the place:
`field "team[0].age" should be Int, found Str`.

### `std.random`

`random.seed(n)`, `random.int(lo, hi)`, `random.float()`, `random.bool()`,
`random.pick(list)`, `random.shuffle(list)`, `random.sample(list, n)`. One seed always gives
the same numbers, so a program that uses chance can be tested. It is not for keys or
passwords: those come from `std.crypto`.

### `std.stats`

`mean`, `median`, `mode`, `variance`, `stdev` (of the whole group), `sample_stdev`,
`percentile(list, p)`, `range`, `histogram(list, bins)`. An empty list is `E9003`.

### `std.table`

`table.show(rows, header)` returns a text table with its columns lined up. Rows are lists,
or maps and structs whose names become the header.

### New methods

- **Text:** `words`, `title`, `capitalize`, `trim_start`, `trim_end`, `center`, `count`,
  `truncate`, `slug`, `distance`, `tally`, `is_digit`, `is_alpha`, `is_upper`, `is_lower`,
  `is_empty`, `remove_prefix`, `remove_suffix`.
- **List:** `window`, `pairs`, `group_by`, `tally`, `partition`, `take_while`, `drop_while`,
  `scan`, `flat_map`, `each`, `min_by`, `max_by`, `average`, `product`, `none_of`, `to_map`,
  `zip_with`, `without`, `rotate`, `transpose`.
- **Map:** `map_values`, `filter`, `update(key, first, fn)`, `invert`, `sort_by_value`,
  `sort_by_key`, `find_key`, `items`.
- **Number:** `to_hex`, `to_bin`, `digits`, `is_prime`, `is_between`.
- **Result:** `map`, `and_then`, `map_err`, `or_else`.

A function of your own with the same name still comes first.

### New commands

`orca new <name>` starts a project, `orca doc <file>` turns the comments above your
declarations into a Markdown page, `orca explain <code>` says what an error means, and
`orca version` prints the version.

### Mistakes put right in 0.2

- `xs[0] += 5` and `m["k"] += 5` wrote `5`. They add now.
- `a = f()` ran `f` twice when `a` already had a type.
- `[1] + [2]` gave the text `12`. It is `[1, 2]`.
- An enum value such as `Rgb(3, 4)` declared as `Rgb(Int, Int)` lost its numbers.
- `for i, x in xs` gave the wrong place when an item appeared twice.
- `sort_by` did not sort text, and `not in` did not look at a map's keys.
- `1 == "1"` was true. Text and numbers are never equal.
- Arithmetic with `none`, text or `Bool` gave `NaN` or a wrong number. It is `E1304`.
- A name that began as `none` could not take a value later.
- `x ?? y` was refused when `x` came from a lookup that had found something.

## Standard library

`List`, `Map`, `Set`, `Stack`, `Queue`, `Deque`, `MinHeap`, `MaxHeap`, `Tree`,
`Graph`, plus `str`, `math`, `json`, `fs`, `crypto`, `http`, `log`, `time`,
`db` and `bridge`.

**Results.** A standard library call that takes a value opens the `Result` it is given:
`ok(x)` is read as `x`, and `err(e)` raises `E9003` naming the call. So
`json.get(json.parse(text), "a.b")` reads the parsed value, and a parse error is never
swallowed into a `none` or a `NaN`. The rule is the same in every module.

### `std.json`

`json.parse(text) -> Result<Any, String>`, `json.parse_or(text, fallback) -> Any`,
`json.stringify(value) -> String`, `json.pretty(value, indent = 2) -> String`,
`json.is_valid(text) -> Bool`, `json.type_of(value) -> String` (`"object"`,
`"array"`, `"string"`, `"number"`, `"bool"`, `"none"`), `json.get(value, path) -> Any?`
(a dotted path such as `"user.name"` or `"items.0.id"`, `none` when it is missing),
`json.merge(base, extra) -> Map` (deep, `extra` wins) and `json.clone(value) -> Any`
(a deep copy of the maps and lists).
A path in `json.get` walks maps, lists (by index) and struct fields.

### `std.time`

`time.now() -> DateTime`, `time.instant() -> Instant` (`instant.ms()`),
`time.unix_ms() -> Int`, `time.unix() -> Int`, `time.from_unix_ms(ms) -> DateTime`,
`time.from_unix(sec) -> DateTime`, `time.parse(text, format = "%Y-%m-%d") -> Result<DateTime, String>`,
`time.format(dt, format = "%Y-%m-%d %H:%M:%S") -> String`, `time.parts(dt) -> Map`
(`year`, `month`, `day`, `hour`, `minute`, `second`, `weekday` with Sunday as 0, `ms`),
`time.add_ms(dt, ms) -> DateTime`, `time.add_days(dt, days) -> DateTime`,
`time.diff_ms(a, b) -> Int`, `time.is_leap_year(year) -> Bool`,
`time.days_in_month(year, month) -> Int`, `time.to_zone(dt, zone) -> DateTime`,
`time.utc(dt) -> DateTime` and `time.sleep(ms)`.

A `DateTime` is a moment with an optional zone. `dt.format(pattern)` and
`dt.in_zone(zone).format(pattern)` work on it directly, and a `DateTime` prints as
`%Y-%m-%d %H:%M:%S`. Patterns: `%Y %y %m %d %H %M %S %F %T %A %a %B %b %z %%`.
`time.to_zone` takes an IANA name such as `"Africa/Cairo"`; an unknown name is
`E9003`.

### `std.math`

`math.PI` and `math.E`; `math.abs`, `math.min`, `math.max`, `math.sqrt`, `math.pow`,
`math.floor`, `math.ceil`, `math.round`; and `math.trunc(n) -> Int`,
`math.sign(n) -> Int`, `math.fract(n) -> Float`, `math.clamp(n, lo, hi) -> Int`,
`math.mod(a, b) -> Int` (the remainder with the divisor's sign, so `math.mod(-1, 3)`
is `2`), `math.gcd(a, b) -> Int`, `math.lcm(a, b) -> Int`,
`math.factorial(n) -> Int`, `math.is_prime(n) -> Bool`, `math.log`, `math.log2`,
`math.log10`, `math.exp`, `math.sin`, `math.cos`, `math.tan`, `math.asin`,
`math.acos`, `math.atan`, `math.atan2(y, x)` (radians), `math.to_radians(deg)`,
`math.to_degrees(rad)`, `math.hypot(a, b)` and `math.round_to(n, digits) -> Float`.

### `std.regex`

`regex.is_valid(pattern, flags = "") -> Bool`, `regex.escape(text) -> String`,
`regex.is_match(text, pattern, flags = "") -> Bool`,
`regex.count(text, pattern, flags = "") -> Int`,
`regex.find(text, pattern, flags = "") -> String?`,
`regex.find_all(text, pattern, flags = "") -> List<String>`,
`regex.find_index(text, pattern, flags = "") -> Int` (`-1` when there is no match),
`regex.groups(text, pattern, flags = "") -> List<String>?` (the whole match, then each
group, `none` for a group that did not take part),
`regex.split(text, pattern, flags = "") -> List<String>`,
`regex.replace(text, pattern, replacement, flags = "") -> String` (the first match) and
`regex.replace_all(text, pattern, replacement, flags = "") -> String`. Flags are
`g i m s u y`; a pattern or a flag that does not compile is `E9003`. A replacement
reads `$1` and `$&`. A pattern is an ordinary Orca string, so a backslash that is not
one of the string's own escapes has to be doubled: write `"\\d+"` to mean `\d+`.

### `std.crypto`

`crypto.sha256(bytes) -> List<Int>`, `crypto.sha256_hex(text) -> String`,
`crypto.hmac_sha256(key, msg) -> List<Int>`, `crypto.hmac_sha256_hex(key, msg) -> String`,
`crypto.hex_encode(bytes) -> String`, `crypto.hex_decode(text) -> Result<List<Int>, String>`,
`crypto.bytes(text) -> List<Int>` (the UTF-8 bytes), `crypto.text(bytes) -> String`,
`crypto.random_bytes(n) -> List<Int>`, `crypto.random_hex(bytes = 16) -> String`,
`crypto.random_int(lo, hi) -> Int` (both ends included), and `crypto.equal(a, b) -> Bool`,
which compares every byte so a wrong token does not show where it differs.
`crypto.sha256` and `crypto.hmac_sha256` take bytes; the `_hex` helpers take text and
encode it as UTF-8 first.

### `std.base64`

`base64.encode(text) -> String`, `base64.decode(text) -> Result<String, String>`,
`base64.encode_bytes(bytes) -> String`,
`base64.decode_bytes(text) -> Result<List<Int>, String>`, `base64.url_encode(text) -> String`
and `base64.url_decode(text) -> Result<String, String>` (the url alphabet, without
padding). Text that is not base64 is `err("invalid base64")`.

### `std.uuid`

`uuid.v4() -> String` (random), `uuid.v7() -> String` (time-ordered: the first 48 bits
are the millisecond, so v7 values sort by when they were made), `uuid.nil() -> String`,
`uuid.is_valid(text) -> Bool` and `uuid.version(text) -> Int` (the version digit, `0` for
the nil uuid, `-1` when the text is not a uuid).

### `std.csv`

`csv.parse(text) -> List<List<String>>`, `csv.records(text) -> List<Map>` (the first row
is the header), `csv.stringify(rows) -> String`, `csv.stringify_records(rows) -> String`,
`csv.parse_line(text) -> List<String>` and `csv.stringify_line(fields) -> String`.
Fields follow RFC 4180: a field may be quoted, a quoted field keeps commas and newlines,
`""` inside quotes is one quote, and rows may end in `\n` or `\r\n`. `csv.stringify`
ends every row with `\n`.

### `std.env`

`env.get(name) -> String?`, `env.get_or(name, fallback) -> String`, `env.has(name) -> Bool`,
`env.var(name) -> String?` (the same as `env.get`) and `env.args() -> List<String>`.
It is read only: no call writes a variable, and no call lists them. In the browser there
is no environment, so every read is `none` and `env.has` is `false`.

### `std.path`

`path.join(parts) -> String`, `path.normalize(p) -> String` (resolves `.`, `..` and
repeated slashes), `path.basename(p)`, `path.dirname(p)`, `path.extname(p) -> String`
(`".txt"`, or `""`; `.gitignore` has no extension), `path.stem(p) -> String`,
`path.is_absolute(p) -> Bool` and `path.split(p) -> List<String>`.

### Changed in 0.1

- `env.var(name)` always answered `none` and `env.args()` always answered `[]`. They read
  the host now: a variable that is set comes back, and a program's arguments are its own.
  In the browser both still answer `none` and `[]`, because there is nothing to read.
- `crypto.aes_gcm_encrypt` and `crypto.aes_gcm_decrypt` used to hand back the plaintext
  with a fixed 13-byte tail, which looked like encryption and was not. Both raise
  `E9002` now: a program that needs encryption should use a real crypto library.
- `time.now()` returned a fixed string's worth of data (`2026-12-30 19:02`) and
  `time.instant().ms()` returned `0`. Both read the real clock now, so a program
  that asks the time gets the time.

- `crypto.hmac_sha256(key, msg)` was hashing `msg` alone and ignoring `key`. It is a
  real HMAC-SHA256 now, so the key changes the digest and it no longer equals
  `crypto.sha256(msg)`.
- `crypto.random_bytes(n)` was returning a fixed pattern of bytes. It now fills them
  from the platform's secure random source, and it fails loudly (`E9002`) in a host
  that has no such source instead of handing back predictable bytes for a key.

- `and` and `or` used to evaluate both sides, so `false and X` still ran `X`, and any side
  effect inside `X` happened. They stop as soon as the answer is known now: `false and X`
  and `true or X` never evaluate `X`.
- `const` did not hold: assigning to a name declared with `const` quietly changed it. That
  is `E1302` now, with the name and the line, and the value stays as it was.
