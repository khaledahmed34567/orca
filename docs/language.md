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

## Standard library

`List`, `Map`, `Set`, `Stack`, `Queue`, `Deque`, `MinHeap`, `MaxHeap`, `Tree`,
`Graph`, plus `str`, `math`, `json`, `fs`, `crypto`, `http`, `log`, `time`,
`db` and `bridge`.
