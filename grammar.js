// The grammar of snacc for editors: `docs/language/syntax.md` has the one that counts. This one takes a little more, since it also has to live with half a line.
// `snacc run tests` holds both together.

const level = { or: 1, not: 2, compare: 3, range: 4, sum: 5, product: 6, prefix: 7, postfix: 8 }
const words = ['mut', 'if', 'else', 'for', 'while', 'break', 'continue', 'return', 'is', 'in', 'and', 'or', 'not', 'use', 'interface', 'any', 'test', 'pub', 'priv']

// Items between lines or commas.
const between = $ => choice(',', seq($._line, optional(',')))
const many = ($, item) => optional(seq(item, repeat(seq(between($), item)), optional(between($))))
const binary = ($, at, sign, of = $._value) => prec.left(at, seq(field('left', of), field('operator', sign), field('right', of)))

module.exports = grammar({
  name: 'snacc',
  externals: $ => [$._line],
  extras: $ => [/\s/, $.comment],
  word: $ => $._small,
  supertypes: $ => [$._value, $._pattern, $._type],
  conflicts: $ => [
    [$.parameter, $.part],
    [$._value, $.literal_pattern],
    [$.tuple_pattern, $.tuple_type],
    [$.tuple_pattern, $._type],
    [$._path, $.binding],
    [$.literal_pattern, $._type],
    [$._pattern, $.tuple_type],
    [$._path, $.shape],
    [$._path],
    [$.parameters, $.tuple_type],
    [$.tuple, $.tuple_type],
    [$._value, $.parameter, $._type],
    [$.binding, $.shape],
    [$._value, $._type],
    [$._path, $._value, $.variant],
    [$._path, $.variant],
    [$.definition, $.type_definition, $._path],
    [$.type_definition, $._path],
    // `Ok(a) | ...` is a type with variants, and `Ok(a)` alone a value.
    [$._value, $._path],
    // `()` begins a function, or is the empty tuple.
    [$.tuple, $.parameters],
    [$._value, $.parameter],
    [$._value, $.parameter, $.tuple_type],
    [$._path, $._value, $.parameter],
    [$.parameter],
    [$._value, $.binding],
    [$._value, $._pattern],
    [$.tuple, $.tuple_pattern, $.tuple_type],
    [$._path, $._value, $.parameter, $.binding],
    [$._value, $.literal_pattern, $._type],
    [$._value, $.parameter, $._pattern, $.tuple_type],
    [$.parameter, $._pattern],
    [$._value, $.parameter, $.binding],
    [$.tuple, $.tuple_pattern],
    [$._value, $.parameter, $._pattern],
    [$._path, $._value, $.shape],
    [$._value, $.shape],
  ],
  rules: {
    file: $ => many($, $._item),
    comment: _ => token(/\/\/[^\n]*/),

    // Names.
    _small: _ => /_*[a-z][a-z0-9_]*/,
    name: $ => $._small,
    capital: _ => /_*[A-Z][A-Za-z0-9]*/,
    blank: _ => '_',
    self: _ => 'self',
    // A word of the language is a name behind a dot, and where a function of a type is defined.
    _word_name: $ => alias(choice(...words), $.name),

    // Files.
    _item: $ => choice($.attributed, $._shown, $.audience, $.use, $.test, $.type_definition, $.addition, $.definition),
    attribute: $ => seq('@', $._value),
    attributed: $ => seq(repeat1(seq($.attribute, optional($._line))), choice($.use, $.test, $.type_definition, $.addition, $.definition, $._shown)),
    // What other files see.
    _shown: $ => seq($._pub, choice($.type_definition, $.definition)),
    // For everyone, or for some modules and what is below them.
    _pub: $ => choice('pub', $.audience),
    audience: $ => prec(1, seq('pub', '(', many($, $.viewer), ')')),
    viewer: $ => seq($.name, repeat(seq('.', $.name))),
    use: $ => prec.left(seq(optional(seq(field('name', $.name), ':=')), 'use', field('path', $.path))),
    path: $ => prec.left(seq($.name, repeat(seq('.', $.name)), optional(seq('.', choice($.capital, $.paths))))),
    paths: $ => seq('(', many($, choice($.path, $.capital)), ')'),
    test: $ => seq('test', field('name', $.string), field('body', $.block)),
    definition: $ => seq(field('name', choice($.name, $._word_name)), optional($.type_parameters), choice($._sets, seq(':', field('type', $._type)))),
    // An operator of a type is defined by its sign.
    sign: _ => choice('+', '-', '*', '/', '%', '+%', '-%', '*%', '<', '=='),
    _signed: $ => seq(field('name', $.sign), $._sets),
    _sets: $ => choice(seq(':=', field('value', $._value)), seq(':', field('type', $._type), '=', field('value', $._value))),
    type_definition: $ => prec.right(seq(
      field('name', choice($.name, $.capital)), optional($.type_parameters), ':=', optional('priv'),
      field('type', choice($.interface, $._type, $.variants)), optional($.claims), optional($.members),
    )),
    addition: $ => prec.right(seq(field('type', $._path), optional($.type_parameters), choice($.members, seq($.claims, optional($.members))))),
    claims: $ => prec.right(seq('is', $.named_type, repeat(seq('+', $.named_type)))),
    _path: $ => seq(repeat(seq(alias($.name, $.module), '.')), choice($.name, seq($.capital, optional(seq('.', $.capital))))),
    type_parameters: $ => seq('(', many($, choice($.type_parameter, $.value_parameter)), ')'),
    type_parameter: $ => seq(field('name', $.capital), optional(seq(':', $.named_type, repeat(seq('+', $.named_type)))), optional(seq('=', field('default', $._type)))),
    value_parameter: $ => seq(field('name', $.name), ':', field('type', $._type), optional(seq('=', field('default', $._type)))),
    _own: $ => seq($._pub, choice($.definition, alias($._signed, $.definition))),
    members: $ => seq('{', many($, choice($._own, $.definition, alias($._signed, $.definition), alias($._marked, $.attributed))), '}'),
    _marked: $ => seq(repeat1(seq($.attribute, optional($._line))), choice($._own, $.definition, alias($._signed, $.definition))),
    interface: $ => seq('interface', '{', many($, $.requirement), '}'),
    requirement: $ => seq(field('name', choice($.name, $._word_name, $.sign)), ':', field('type', $._type)),

    // Lines.
    block: $ => seq('{', many($, $._line_of_block), '}'),
    _line_of_block: $ => choice($.variable, $.let, $.change, $.arm, $.if, $.for, $.while, $._value),
    variable: $ => seq('mut', field('name', $.name), $._sets),
    // What stands on the left is read as a value, as the compiler does it: what it is shows only behind it.
    let: $ => seq(field('left', $._value), $._sets, optional(seq('else', '=>', field('else', $._value)))),
    change: $ => seq(field('place', $._value), choice('=', '+=', '-=', '*=', '/=', '%=', '+%=', '-%=', '*%='), field('value', $._value)),
    arm: $ => seq(field('test', $._value), '=>', field('value', $._result)),
    _result: $ => choice($._value, $.change, $.if, $.for, $.while),
    if: $ => seq('if', field('test', $._value), field('body', $.block), optional(seq('else', field('else', choice($.if, $.block))))),
    for: $ => seq('for', field('left', $._value), 'in', field('over', $._value), field('body', $.block)),
    while: $ => seq('while', optional(field('test', $._value)), field('body', $.block)),

    // Values, loosest first.
    _value: $ => choice(
      $.return, $.break, $.continue, $.binary, $.not, $.fits, $.match, $.negative, $.early, $.borrow,
      $.field, $.picked, $.index, $.call, $.try,
      $.number, $.character, $.string, $.content, $.name, $.self, $.capital, $.blank, $.tuple, $.block, $.list, $.function,
    ),
    return: $ => prec.right(seq('return', optional($._value))),
    break: _ => 'break',
    continue: _ => 'continue',
    binary: $ => choice(
      binary($, level.or, choice('or', 'and')),
      binary($, level.compare, choice('==', '!=', '<', '<=', '>', '>=')),
      binary($, level.range, '..'),
      binary($, level.range, '..='),
      binary($, level.sum, choice('+', '-', '+%', '-%')),
      binary($, level.product, choice('*', '/', '%', '*%')),
    ),
    not: $ => prec(level.not, seq('not', $._value)),
    fits: $ => prec.left(level.compare, seq(field('value', $._value), 'is', field('pattern', $._tested))),
    match: $ => prec.left(level.compare, seq(field('value', $._value), 'is', '{', many($, $.match_arm), '}')),
    match_arm: $ => seq(field('pattern', $._tested), optional(seq('and', field('test', $._value))), '=>', field('value', $._result)),
    // A type with a name looks like a pattern, and so does a tuple without names, so only the others
    // are read as types.
    _tested: $ => choice($._pattern, $.ways, $.reference_type, $.any_type, $.arrow_type, prec.dynamic(-1, $.tuple_type)),
    negative: $ => prec(level.prefix, seq('-', $._value)),
    early: $ => prec(level.prefix, seq('@', $._value)),
    borrow: $ => prec(level.prefix, seq('&', optional('mut'), $._value)),
    field: $ => prec(level.postfix, seq(optional(field('of', $._value)), '.', field('name', choice($.name, $.capital, $._word_name)))),
    picked: $ => prec(level.postfix, seq(field('of', $._value), '.', '@', field('by', $.name))),
    index: $ => prec(level.postfix, seq(field('of', $._value), '[', field('at', $._value), optional($._line), ']')),
    call: $ => prec(level.postfix, seq(field('function', $._value), field('arguments', $.tuple))),
    try: $ => prec(level.postfix, seq($._value, '?')),
    tuple: $ => seq('(', many($, choice($._value, $.item, $.for, $.others)), ')'),
    item: $ => seq(field('name', $.name), '=', field('value', $._value)),
    list: $ => seq('[', many($, $._value), ']'),
    function: $ => prec.dynamic(1, seq(field('parameters', $.parameters), optional(seq('->', field('gives', $._type))), field('body', $.block))),
    parameters: $ => seq('(', many($, $.parameter), ')'),
    parameter: $ => choice(
      seq(optional(seq('&', optional('mut'))), $.self),
      seq(field('name', choice($.name, $.self, $.blank)), optional(seq(':', field('type', $._type), optional(seq('=', field('default', $._value)))))),
      // A closure can take apart what it is given.
      $.tuple_pattern, $.shape,
    ),
    content: $ => seq('use', $.string),

    // What stands in the source as it is.
    number: _ => /0x[0-9a-fA-F_]+|0b[01_]+|[0-9][0-9_]*(\.[0-9][0-9_]*)?(e[+-]?[0-9][0-9_]*)?/,
    character: _ => /'(\\x[0-9a-fA-F]{2}|\\[^x]|[^'\\\n])'/,
    string: $ => seq('"', repeat(choice($.text, $.escape, $.inside)), token.immediate('"')),
    text: _ => token.immediate(prec(1, /[^"\\{}\n]+/)),
    escape: _ => token.immediate(prec(1, /\\(x[0-9a-fA-F]{2}|[^x\n])/)),
    inside: $ => seq(token.immediate('{'), many($, $._line_of_block), '}'),

    // Patterns.
    _pattern: $ => choice($.binding, $.blank, $.literal_pattern, $.range_pattern, $.shape, $.tuple_pattern),
    ways: $ => prec.left(seq($._pattern, repeat1(seq('|', $._pattern)))),
    binding: $ => $.name,
    literal_pattern: $ => choice(seq(optional('-'), $.number), $.character, $.string),
    range_pattern: $ => prec(level.range, seq($.literal_pattern, choice('..', '..='), $.literal_pattern)),
    others: _ => '..',
    shape: $ => prec.right(seq(repeat(seq(alias($.name, $.module), '.')), optional(seq(field('type', $.capital), '.')), $.capital, optional($.tuple_pattern))),
    tuple_pattern: $ => seq('(', many($, choice($._pattern, $.ways, $.item_pattern, $.others, alias($._worked, $.binary))), ')'),
    item_pattern: $ => seq(field('name', $.name), '=', choice($._pattern, $.ways)),

    // Types.
    _type: $ => choice($.named_type, $.reference_type, $.any_type, $.tuple_type, $.arrow_type, $.number, $.negative, $.self, alias($._worked, $.binary)),
    // A value that is worked out between types, `Array(int, w * h)`.
    _worked: $ => choice(
      binary($, level.sum, choice('+', '-', '+%', '-%'), $._type),
      binary($, level.product, choice('*', '/', '%', '*%'), $._type),
    ),
    named_type: $ => prec.right(seq($._path, optional($.tuple_type))),
    reference_type: $ => prec(level.prefix, seq('&', optional('mut'), $._type)),
    any_type: $ => prec(level.prefix, seq('any', $._type)),
    arrow_type: $ => prec.right(seq(field('parameters', $.tuple_type), '->', field('gives', $._type))),
    tuple_type: $ => seq('(', many($, choice($.part, $.blank)), ')'),
    part: $ => seq(repeat(seq($.attribute, optional($._line))), optional('priv'), choice($._type, seq(field('name', $.name), ':', field('type', $._type), optional(seq('=', field('default', $._value)))))),
    variants: $ => prec.right(seq($.variant, repeat1(seq('|', $.variant)))),
    variant: $ => prec.right(seq(repeat(seq($.attribute, optional($._line))), field('name', $.capital), optional($.tuple_type))),
  },
})
