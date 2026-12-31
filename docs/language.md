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
node cli/orca.mjs repl                         # a line at a time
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

## Standard library

`List`, `Map`, `Set`, `Stack`, `Queue`, `Deque`, `MinHeap`, `MaxHeap`, `Tree`,
`Graph`, plus `str`, `math`, `json`, `fs`, `crypto`, `hash`, `rand`, `url`,
`case`, `duration`, `diff`, `semver`, `glob`, `toml`, `term`, `number`, `escape`,
`template`, `http`, `log`, `time`, `apex` and `bridge`.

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
`time.utc(dt) -> DateTime`, `time.today() -> DateTime` (midnight today, local time) and
`time.sleep(ms)`.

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

### `std.hash`

`hash.md5(text)`, `hash.sha1(text)`, `hash.sha256(text)` and
`hash.hmac_sha256(key, msg)` all answer the digest as lower-case hex, over the UTF-8
bytes of the text. `hash.sha256` is the same digest as `crypto.sha256_hex`, and
`hash.hmac_sha256` takes the key first, exactly like `crypto.hmac_sha256_hex`. MD5 and
SHA-1 are here for checksums and old formats, not for anything that has to resist an
attacker.

### `std.rand`

`rand.seed(n)` fixes the sequence, so a run can be repeated exactly;
`rand.int(lo, hi) -> Int` (both ends included), `rand.float() -> Float` (0 up to 1),
`rand.bool() -> Bool`, `rand.pick(list) -> Any?` (`none` on an empty list),
`rand.shuffle(list) -> List` (a new list) and `rand.sample(list, n) -> List`. This is a
seeded generator for games and simulations; a key or a token belongs in `crypto`.

### `std.url`

`url.encode(text)`, `url.decode(text) -> Result<String, String>`,
`url.parse(text) -> Result<Map, String>` (`scheme`, `host`, `port`, `path`, `query`,
`fragment`), `url.query(text) -> Map` (a URL or a bare query string) and
`url.build_query(params) -> String`.

### `std.apex`

The database module is Apex: `apex.open(name)` gives a project, and a project has
`insert(table, row)`, `get(table, id)`, `all(table, limit = ..., offset = ...)`,
`where(table, match)`, `update(table, id, patch)`, `delete(table, id)`,
`count(table)` and `tables()`. Every call answers a `Result`. `db` is the same
module under its older name, so a program written before the rename still runs;
write `apex` in anything new.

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

### `std.case`

`case.words(text) -> List<String>` cuts any spelling into lower-case words: runs of
characters that are not letters or digits separate words, and so does the step from
`helloWorld` to `HTTPServer`. `case.snake`, `case.kebab` and `case.constant` join those
words with `_`, `-`, and `_` in capitals; `case.camel`, `case.pascal` and `case.title`
join them as `helloWorld`, `HelloWorld` and `Hello World`. Letters with no case, Arabic
among them, come back as they went in.

### `std.duration`

`duration.parse(text) -> Result<Int, String>` reads `1h30m`, `1.5s`, `250ms` or
`2 days` and answers milliseconds. Units are `ms`, `s`, `m`, `h`, `d` and `w`, with
their longer names; a number with no unit is an error, and so is anything left over
after the last unit. `duration.format(ms) -> String` writes milliseconds back short
(`1h 30m`, `0ms`, `-1s 500ms`), and `duration.parse_iso` / `duration.format_iso` do the
same in ISO 8601 (`PT1H30M`, `P1DT1H1M1.001S`, `PT0S`).

### `std.diff`

`diff.lines(a, b) -> List<Map>` is the change list between two texts: each row is
`{kind, text, a_line, b_line}`, `kind` is `same`, `add` or `del`, and a line number the
row does not have is `none`. `diff.unified(a, b, context = 3) -> String` is the same
change as a unified diff (`--- a`, `+++ b`, `@@ -1,3 +1,3 @@`), with `context` unchanged
lines around each change; changes further apart than that get their own hunk, and two
equal texts answer `""`. `diff.equal(a, b) -> Bool` says whether the texts are the same.
Lines are split on `\n` alone, so a text ending in a newline has an empty last line.

### `std.semver`

`semver.parse(text) -> Result<Map, String>` reads a semantic version into `major`,
`minor`, `patch`, `prerelease` and `build`, and `semver.is_valid(text) -> Bool` says
whether the text is one. `semver.compare(a, b) -> Int` answers `-1`, `0` or `1` in
semver order, so `1.0.0-alpha` comes before `1.0.0` and `beta.2` before `beta.11`.
`semver.satisfies(version, range) -> Bool` takes `1.2.3`, `=1.2.3`, `>`, `>=`, `<`, `<=`,
`^1.2.3`, `~1.2.3`, `1.2.x`, `1.x` and `*`, several of them separated by spaces to mean
"and", and `||` to mean "or". `semver.bump(version, part) -> Result<String, String>`
moves `major`, `minor` or `patch` up one and drops what sat below it. `compare` and
`satisfies` stop with an error when the text is not a version or the range cannot be
read, so a version that came from a file goes through `semver.parse` or `semver.is_valid`
first.

### `std.glob`

`glob.match(pattern, text) -> Bool` matches a path against a shell pattern: `*` is any run
of characters inside one path segment, `**` crosses segments, `**/` may match nothing at
all, `?` is one character that is not `/`, `[abc]` and `[a-z]` are sets, `[!abc]` is the
opposite of a set, and every other character stands for itself. `glob.is_glob(text) -> Bool`
says whether the text holds a wildcard, and `glob.filter(pattern, list) -> List` keeps the
items that match.

### `std.toml`

`toml.parse(text) -> Result<Map, String>` reads TOML into maps and lists: keys and dotted
keys, `[table]` and `[[array of tables]]`, basic and literal strings in their one-line and
multi-line forms, integers (with `_`, `0x`, `0o` and `0b`), floats, booleans, arrays,
inline tables and comments. A date or a time stays a `String`, exactly as it was written.
A file that does not read answers the line it went wrong on, such as
`expected a value at line 3`. `toml.is_valid(text) -> Bool` says whether the text reads,
and `toml.stringify(table) -> String` writes a table back: its plain values first, then one
section per table and one `[[section]]` per row, ending in a newline.

### `std.term`

`term.style(text, styles) -> String` puts ANSI codes around the text and closes them after
it; `styles` is one name or a list of names, from `bold`, `dim`, `italic`, `underline`,
`blink`, `reverse`, `hidden`, `strike`, the colours `black` through `white` and `default`,
the `bg_` backgrounds, and the `bright_` versions of both. `term.strip(text)` takes the
codes back out, `term.width(text)` counts the characters that are left, and
`term.is_styled(text)` says whether there were any. `term.enable(false)` makes
`term.style` answer the text untouched, which is what a program writing to a file wants,
and `term.enabled()` says where it stands. A name that is not a style stops with an error
instead of going quiet.

### `std.number`

`number.format(value, decimals = 0, separator = ",") -> String` writes a number the way
people read it: `1,234,567.89`, or `1 234 567` with a space as the separator.
`number.parse(text) -> Result<Float, String>` reads one back, allowing `_`, spaces and
separators, and says what it could not read. `number.round(value, decimals = 0)` rounds
half away from zero. `number.base(value, base) -> String` and
`number.from_base(text, base) -> Result<Int, String>` work in bases 2 to 36, and a base
outside that stops with an error rather than answering nonsense.
`number.clamp(value, lo, hi)` keeps a value inside a range, and
`number.ordinal(n) -> String` writes `1st`, `2nd`, `3rd`, `11th` and `21st`.

### `std.escape`

`escape.html(text)` makes text safe to put in a page (`&`, `<`, `>`, `"` and `'`), and
`escape.html_unescape(text)` turns it back, named entities and `&#65;` and `&#x41;` alike.
`escape.json(text)` is the inside of a JSON string: quotes, backslashes and control
characters escaped, and no quotes around the result. `escape.shell(text)` puts the text in
single quotes with every `'` written as `'\''`, which is what a POSIX shell needs.

### `std.template`

`template.render(text, values) -> String` fills `{{name}}` and `{{a.b}}` from a map.
`{{name?}}` is empty when the name is missing, and a name that is missing without the `?`
stops with an error rather than leaving a hole in the page.
`{{#each path}}...{{/each}}` repeats its body for every item of a list; inside it `{{.}}`
is the item, and a plain `{{field}}` reads the item first and the outer values after that.
`template.render_html(text, values)` is the same, with every value escaped the way
`escape.html` escapes it.

### Changed in 1.0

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
