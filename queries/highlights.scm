; What a name is shows by where it stands. Where that is not enough, the server knows (`snacc lsp`). Of two that fit, the last one counts.

(comment) @comment
(string) @string
(escape) @string.escape
(inside ["{" "}"] @punctuation.special)
(number) @constant.numeric
(character) @constant.character

(name) @variable
(self) @variable.builtin
(blank) @variable
(capital) @constructor
(module) @namespace
(path (name) @namespace)
(path (capital) @type)
(paths (capital) @type)
(use name: (name) @namespace)

(field name: (name) @variable.member)
(picked by: (name) @variable.member)
(item name: (name) @variable.member)
(item_pattern name: (name) @variable.member)
(part name: (name) @variable.member)
(parameter name: (name) @variable.parameter)
(value_parameter name: (name) @variable.parameter)

(named_type [(name) (capital)] @type)
(type_definition name: (_) @type)
(type_parameter name: (capital) @type)
(addition type: (_) @type)
(variant name: (capital) @constructor)
; `T is List(I)` asks what a type is.
(fits value: (capital) @type pattern: (shape (capital) @type))

(definition name: (name) @function value: (function))
(sign) @operator
(let left: (name) @function value: (function))
(requirement name: (name) @function type: (arrow_type))
(call function: (name) @function)
(call function: (field name: (name) @function))

(attribute "@" @attribute)
(early "@" @attribute)
(picked "@" @attribute)

(binary operator: _ @operator)
["if" "else" "is"] @keyword.conditional
["for" "while" "in"] @keyword.repeat
[(break) (continue)] @keyword.repeat
"return" @keyword.return
"use" @keyword.import
["and" "or" "not"] @keyword.operator
["mut" "interface" "any" "test" "pub" "priv"] @keyword
(audience (viewer (name) @module))

(negative "-" @operator)
(borrow "&" @operator)
(reference_type "&" @operator)
(parameter "&" @operator)
(type_parameter "+" @operator)
(try "?" @operator)
[":=" "=" "=>" "->" "|"] @operator
["(" ")" "[" "]" "{" "}"] @punctuation.bracket
["," ":" "."] @punctuation.delimiter
