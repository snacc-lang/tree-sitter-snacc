#include "tree_sitter/parser.h"
#include <string.h>

// The end of a line, as the lexer of the compiler finds it: only where one can stand, and never when the next line begins with something that goes on
// with this one.

enum { LINE };

void *tree_sitter_snacc_external_scanner_create(void) { return NULL; }
void tree_sitter_snacc_external_scanner_destroy(void *payload) {}
unsigned tree_sitter_snacc_external_scanner_serialize(void *payload, char *buffer) { return 0; }
void tree_sitter_snacc_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {}

static bool is_space(int32_t c) { return c == ' ' || c == '\t' || c == '\r' || c == '\n'; }
static bool in_word(int32_t c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '_'; }

// Whether a name that was read is defined here: `and := ` and `+: ` are functions of a type.
static bool defines(TSLexer *lexer) {
    while (lexer->lookahead == ' ') lexer->advance(lexer, false);
    return lexer->lookahead == ':';
}

// Whether no line can begin with what stands here.
static bool continues(TSLexer *lexer) {
    int32_t c = lexer->lookahead;
    switch (c) {
        case '.':
            lexer->advance(lexer, false);
            if (lexer->lookahead != '.') return !(lexer->lookahead >= 'A' && lexer->lookahead <= 'Z');
            // `..` in front of a `)` stands for all other parts, and is no range.
            lexer->advance(lexer, false);
            while (is_space(lexer->lookahead)) lexer->advance(lexer, false);
            return lexer->lookahead != ')';
        case '|': case '?': case ':': case '>': return true;
        case '+': case '*': case '%': case '<': case '=':
            lexer->advance(lexer, false);
            if (c == '=' ? lexer->lookahead == '=' : (c == '+' || c == '*') && lexer->lookahead == '%') lexer->advance(lexer, false);
            else if (c == '=') return true;
            return !defines(lexer);
        case '!': case '-':
            lexer->advance(lexer, false);
            if (c == '!') return lexer->lookahead == '=';
            if (lexer->lookahead == '>') return true;
            if (lexer->lookahead != '%') return false;
            lexer->advance(lexer, false);
            return !defines(lexer);
    }
    if (c < 'a' || c > 'z') return false;
    char word[5];
    unsigned size = 0;
    while (in_word(lexer->lookahead)) {
        if (size == 4) return false;
        word[size++] = (char)lexer->lookahead;
        lexer->advance(lexer, false);
    }
    if (lexer->lookahead == '!') return false;
    word[size] = 0;
    if (!strcmp(word, "else")) return true;
    if (defines(lexer)) return false;
    return !strcmp(word, "and") || !strcmp(word, "or") || !strcmp(word, "is") || !strcmp(word, "in");
}

bool tree_sitter_snacc_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid) {
    if (!valid[LINE]) return false;
    while (lexer->lookahead == ' ' || lexer->lookahead == '\t' || lexer->lookahead == '\r') lexer->advance(lexer, true);
    if (lexer->lookahead != '\n') return false;
    lexer->advance(lexer, false);
    lexer->mark_end(lexer);
    lexer->result_symbol = LINE;
    // Past empty lines and comments, to what comes next.
    for (;;) {
        while (is_space(lexer->lookahead)) lexer->advance(lexer, false);
        if (lexer->lookahead != '/') break;
        lexer->advance(lexer, false);
        if (lexer->lookahead != '/') return defines(lexer);
        while (lexer->lookahead != '\n' && !lexer->eof(lexer)) lexer->advance(lexer, false);
    }
    return !continues(lexer);
}
