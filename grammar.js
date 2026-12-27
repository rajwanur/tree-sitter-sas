// Tree-sitter SAS grammar definition
// Architecture:
//   - word: $ => $.identifier enables longest-match reserved-word boundaries so
//     normal identifiers (dow, running_total, src, dbms, LBCAT) are NEVER
//     prefix-split.
//   - Tree-sitter's parse-state-sensitive lexer automatically lexes inactive
//     keywords as plain $.identifier; _assign_lhs_id only aliases DATA-step
//     statement keywords when used as assignment targets.
//   - PROC header options parse structurally via proc_option_key: $.identifier
//     (removing ~550 redundant keyword regexes, shrinking parser.c and WASM).
//   - External scanner (src/scanner.c) handles CARDS/DATALINES, nested /* ... */
//     block comments, atomic format_specifier, and boundary-checked missing_value.

const KEYWORDS = [
  // DATA step & base SAS statements
  'data', 'proc', 'run', 'quit', 'cancel',
  'set', 'merge', 'update', 'modify', 'where', 'also',
  'to', 'by', 'while', 'until',
  'output', 'delete', 'input', 'put', 'infile', 'file',
  'keep', 'drop', 'retain', 'length', 'format', 'informat',
  'label', 'attrib', 'array', 'call', 'return', 'goto',
  'select', 'when', 'otherwise',
  'cards', 'datalines', 'cards4', 'datalines4', 'lines', 'lines4',
  'rename', 'leave', 'continue', 'stop', 'abort', 'link',
  'of', 'descending', 'notsorted', 'over', 'transcode',
  'declare', 'hash', 'hiter', 'javaobj', '_new_',
  // Global statements
  'libname', 'filename', 'options', 'option', 'ods', 'dm',
  'cas', 'caslib', 'signon', 'signoff', 'rsubmit', 'endrsubmit',
  // Embedded / DS2 / IML blocks
  'submit', 'endsubmit',
  'ds2', 'enddata', 'package', 'endpackage', 'thread', 'endthread', 'method', 'dcl',
  'iml', 'start', 'finish',
  // PROC SQL
  'distinct', 'as', 'from', 'join', 'inner', 'left', 'right', 'full',
  'cross', 'outer', 'natural', 'on', 'into', 'separated', 'trimmed',
  'group', 'having', 'order', 'calculated', 'asc', 'desc',
  'create', 'table', 'view', 'index', 'unique', 'insert', 'values',
  'alter', 'describe', 'connect', 'disconnect', 'reset', 'validate',
  'union', 'intersect', 'except', 'all', 'corr',
  'case', 'exists', 'missing', 'null',
  // Structured PROC statement & block keywords
  'tables',
  'column', 'columns', 'define', 'compute', 'endcomp', 'break', 'rbreak',
  'style', 'before', 'after', 'line', 'display', 'analysis', 'across', 'computed',
  'copy', 'out',
  'function', 'subroutine', 'endsub', 'outargs',
  'datasets', 'model', 'statgraph',
  'begingraph', 'endgraph', 'layout', 'endlayout',
  'tagset', 'event', 'header', 'footer', 'crosstabs',
  'value', 'invalue', 'picture',
  // Operators & control flow
  'if', 'then', 'else', 'do', 'end',
  'and', 'or', 'not',
  'in', 'between', 'is',
];

const PROC_STATEMENT_KEYWORDS = [
  // Statistical & summary PROCs (MEANS/UNIVARIATE/FREQ/PRINT/TRANSPOSE/TTEST/LIFETEST/REG/etc.)
  'var', 'class', 'freq', 'weight', 'id', 'types', 'ways', 'nway',
  'exact', 'test', 'classlev', 'keylabel', 'sum', 'pageby', 'idlabel',
  'base', 'compare', 'with',
  'datarow', 'getnames', 'guessingrows', 'sheet', 'range', 'putnames',
  'lib', 'kill', 'nolist', 'change', 'repair', 'save', 'contents',
  'force', 'getsort', 'exclude',
  'histogram', 'probplot', 'qqplot', 'cdfplot', 'inset',
  'paired', 'time', 'strata', 'add', 'restrict',
  // Graphics & GTL (GPLOT/SGPLOT/SGPANEL/TEMPLATE)
  'plot', 'plot2',
  'bubble', 'bubble2', 'vbar3d', 'hbar3d', 'block', 'pie', 'pie3d', 'donut', 'star',
  'choro', 'prism', 'surface', 'area', 'grid',
  'dial', 'speedometer', 'hbullet', 'vbullet', 'hslider', 'vslider', 'htrafficlight', 'vtrafficlight',
  'replay', 'treplay', 'template', 'igout', 'gout', 'cc', 'tc', 'cdef', 'tdef',
  'cdelete', 'tdelete', 'ccopy', 'tcopy', 'preview', 'byline',
  'scatter', 'series', 'vbar', 'hbar', 'density', 'boxplot', 'reg',
  'band', 'needle', 'refline', 'xaxis', 'yaxis', 'keylegend',
  'step', 'hbox', 'vbox', 'dot', 'highlow', 'dropline', 'text', 'ellipse',
  'loess', 'pbspline', 'panelby', 'colaxis', 'rowaxis',
  'seriesplot', 'scatterplot', 'scatterplotmatrix', 'barchart', 'piechart',
  'referenceline', 'modelband', 'stepplot', 'steplet',
  'entry', 'entrytitle', 'entryfootnote',
  'discretelegend', 'continuouslegend', 'mergedlegend', 'dynamic', 'mvar', 'nmvar',
  'styleattrs', 'heatmap', 'heatmapparm', 'polygon', 'waterfall',
  'vbarbasic', 'hbarbasic', 'vbarparm', 'hbarparm', 'vline', 'hline',
  'xaxistable', 'yaxistable', 'axistable', 'gradlegend', 'textplot',
  'vector', 'spline', 'choromap', 'openstreetmap', 'esrimap',
  'scattermap', 'seriesmap', 'textmap', 'bubblemap', 'fringe', 'hexbins',
  'blockplot', 'barchartparm', 'boxplotparm', 'contourplotparm', 'surfaceplotparm',
  'linechart', 'lineparm', 'fringeplot', 'loessplot', 'pbsplineplot',
  'regressionplot', 'vectorplot', 'discreteattrvar', 'rangeattrvar', 'dattrvar',
  'compare', 'matrix', 'entryhalign', 'columnaxis', 'columnheaders',
  'rowheaders', 'x2axis', 'y2axis', 'col2axis', 'row2axis', 'splitchar',
  // Statistical & regression procedure sub-statements (GLM/MIXED/LOGISTIC/RANK/MCMC/OPTMODEL)
  'means', 'lsmeans', 'units', 'ranks', 'slice', 'contrast', 'estimate',
  'random', 'repeated', 'absorb', 'parms', 'prior', 'bayes', 'effect',
  'store', 'score', 'code',
  'maximize', 'minimize', 'solve', 'impvar', 'con',
  // Flag-only PROC statements
  'noprint', 'directory', 'details', 'short',
  'outnoequal', 'outbase', 'outcomp', 'outdif', 'outpercent', 'listall',
  // Stage 9: SAS/GRAPH, ODS Graphics, GTL, TEMPLATE, IML, CAS & Analytical PROC keywords
  'bar', 'chart', 'cmap', 'device', 'flow', 'fs', 'list', 'move', 'nobyline', 'tile', 'toggle',
  'ellipseparm', 'parent', 'symbolchar', 'symbolimage',
  'axislegend', 'bandplot', 'bihistogram3dparm', 'bubbleplot', 'dendrogram',
  'drawarrow', 'drawimage', 'drawline', 'drawoval', 'drawrectangle', 'drawtext',
  'highlowplot', 'histogramparm', 'legenditem', 'legendtextitems', 'needleplot',
  'polygonplot', 'waterfallchart', 'densityplot',
  'cellstyle', 'close', 'delstream', 'done', 'edit', 'eval', 'flush', 'import', 'iterate',
  'ndent', 'next', 'notes', 'open', 'path', 'putl', 'putq', 'putstream', 'putvars',
  'replace', 'source', 'text2', 'text3', 'translate', 'trigger', 'unblock', 'unset', 'xdent',
  'use', 'read', 'append', 'closefile', 'mattrib', 'print', 'sort', 'summary',
  'load', 'free', 'purge', 'setin', 'setout', 'show', 'find', 'remove', 'num', 'session',
  'baseline', 'bootstrap', 'bounds', 'covtest', 'domain', 'effectplot', 'exactoptions',
  'hazardratio', 'insetgroup', 'lsmestimate', 'manova', 'mcmc', 'nloptions', 'oddsratio',
  'parameters', 'partition', 'performance', 'power', 'predict', 'priors', 'roc',
  'roccontrast', 'samplesize', 'selection', 'simulate', 'transform', 'trend', 'zeromodel',
  'cluster', 'varnames', 'direct', 'pause', 'resume', 'endif', 'execute',
];

const MACRO_KEYWORDS = [
  ['macro', '%macro'],
  ['mend', '%mend'],
  ['macro_do', '%do'],
  ['macro_end', '%end'],
  ['macro_to', '%to'],
  ['macro_by', '%by'],
  ['macro_while', '%while'],
  ['macro_until', '%until'],
  ['macro_if', '%if'],
  ['macro_then', '%then'],
  ['macro_else', '%else'],
  ['macro_let', '%let'],
  ['macro_global', '%global'],
  ['macro_local', '%local'],
  ['macro_put', '%put'],
  ['macro_abort', '%abort'],
  ['macro_return', '%return'],
  ['macro_goto', '%goto'],
  ['macro_symdel', '%symdel'],
];

function ciPattern(text) {
  return text
    .split('')
    .map(c => (/[a-zA-Z]/.test(c) ? `[${c.toLowerCase()}${c.toUpperCase()}]` : c))
    .join('');
}

function ciAlternation(words) {
  return new RegExp(words.map(ciPattern).join('|'));
}

const KEYWORD_SET = new Set(KEYWORDS);
for (const w of PROC_STATEMENT_KEYWORDS) {
  if (KEYWORD_SET.has(w)) {
    throw new Error(`Keyword '${w}' appears in both KEYWORDS and PROC_STATEMENT_KEYWORDS`);
  }
}
const MACRO_MAP = new Map(MACRO_KEYWORDS.map(([id, lit]) => [lit, id]));

function kw($, word) {
  const lower = word.toLowerCase();
  if (lower === 'title') return alias($._kw_title, 'title');
  if (lower === 'footnote') return alias($._kw_footnote, 'footnote');
  if (lower === 'goptions') return alias($._kw_goptions, 'goptions');
  if (lower === 'axis') return alias($._kw_axis, 'axis');
  if (lower === 'legend') return alias($._kw_legend, 'legend');
  if (lower === 'pattern') return alias($._kw_pattern, 'pattern');
  if (lower === 'symbol') return alias($._kw_symbol, 'symbol');
  if (lower === 'note') return alias($._kw_note, 'note');
  if (lower === '%include' || lower === '%inc') return alias($._kw_macro_include, '%include');
  if (MACRO_MAP.has(lower)) {
    return alias($[`_kw_${MACRO_MAP.get(lower)}`], lower);
  }
  if (KEYWORD_SET.has(lower)) {
    return alias($[`_kw_${lower}`], lower);
  }
  throw new Error(`Undeclared keyword in grammar.js: ${word}`);
}

function sep1(sep, rule) {
  return seq(rule, repeat(seq(sep, rule)));
}

function dataBaseStatementRules($) {
  return [
    $.set_statement,
    $.merge_statement,
    $.update_statement,
    $.modify_statement,
    $.where_statement,
    $.if_statement,
    $.do_block,
    $.assignment_statement,
    $.output_statement,
    $.delete_statement,
    $.rename_statement,
    $.leave_statement,
    $.continue_statement,
    $.stop_statement,
    $.abort_statement,
    $.link_statement,
    $.dm_statement,
    $.input_statement,
    $.put_statement,
    $.infile_statement,
    $.file_statement,
    $.keep_statement,
    $.drop_statement,
    $.retain_statement,
    $.length_statement,
    $.format_statement,
    $.informat_statement,
    $.label_statement,
    $.attrib_statement,
    $.array_statement,
    $.hash_declaration_statement,
    $.by_statement,
    $.call_statement,
    $.return_statement,
    $.goto_statement,
    $.select_statement,
    $.ods_statement,
    $.options_statement,
    $.title_statement,
    $.footnote_statement,
    $.statement_label,
    $.line_comment,
    $.sum_statement,
    $.expression_statement,
    $.report_line_statement,
    $.bare_statement,
  ];
}

function buildKeywordRules() {
  const out = {};
  for (const w of KEYWORDS) {
    out[`_kw_${w}`] = () => new RegExp(ciPattern(w));
  }
  for (const [id, lit] of MACRO_KEYWORDS) {
    out[`_kw_${id}`] = () => new RegExp(ciPattern(lit));
  }
  out._kw_put = () => /[pP][uU][tT]([lL][oO][gG])?/;
  out._kw_title = () => /[tT][iI][tT][lL][eE][0-9]*/;
  out._kw_footnote = () => /[fF][oO][oO][tT][nN][oO][tT][eE][0-9]*/;
  out._kw_goptions = () => /[gG][oO][pP][tT][iI][oO][nN][sS]/;
  out._kw_axis = () => /[aA][xX][iI][sS][0-9]*/;
  out._kw_legend = () => /[lL][eE][gG][eE][nN][dD][0-9]*/;
  out._kw_pattern = () => /[pP][aA][tT][tT][eE][rR][nN][0-9]*/;
  out._kw_symbol = () => /[sS][yY][mM][bB][oO][lL][0-9]*/;
  out._kw_note = () => /[nN][oO][tT][eE]/;
  out._kw_macro_include = () => /%[iI][nN][cC]([lL][uU][dD][eE])?/;
  return out;
}

module.exports = grammar({
  name: 'sas',

  word: $ => $.identifier,

  extras: $ => [
    /\s/,
    $.block_comment,
    $.macro_comment,
    $.separator_comment,
  ],

  externals: $ => [
    $._cards_block,
    $._cards4_block,
    $.block_comment,
    $.format_specifier,
    $.missing_value,
    $.embedded_code,
    $._error_sentinel,
  ],

  conflicts: $ => [
    [$.if_statement, $.if_statement],
    [$.macro_if_statement, $.macro_if_statement],
    [$._data_macro_if_statement, $._data_macro_if_statement],
    [$._proc_macro_if_statement, $._proc_macro_if_statement],
    [$.assignment_statement, $.bare_statement],
    [$._assign_lhs_id, $.bare_statement, $.method_call],
    [$._assign_lhs_id, $.bare_statement, $.dotted_identifier, $.method_call],
    [$.assignment_statement, $._proc_bare_statement],
    [$._assign_lhs_id, $._proc_bare_statement, $.method_call],
    [$._assign_lhs_id, $.macro_expression],
    [$._put_item, $.expression],
    [$.proc_output_statement],
    [$.macro_binary_expression],
    [$.binary_expression],
    [$.data_set_option],
    [$._sql_col_defs],
    [$.macro_expression, $.expression],
    [$.macro_expression, $.assignment_statement],
    [$.in_list, $.parenthesized_expression],
    [$.proc_option, $.parenthesized_expression],
    [$.proc_option_args, $._func_parens],
    [$.proc_select_statement, $.expression],
    [$.model_option, $.expression],
    [$.var_range, $._proc_stmt_atom],
    [$.var_range, $.expression],
    [$._dso_val_atom, $.var_range],
    [$._sql_select_macro_elem],
    [$._sql_select_list_tail],
    [$._set_macro_if],
    [$._sql_select_query],
  ],

  supertypes: $ => [
    $.statement,
    $.expression,
  ],

  inline: $ => [
    $.sql_select_item,
  ],

  rules: {
    // ========================================================================
    // Top-level structure
    // ========================================================================

    source_file: $ => repeat($._top_level_item),

    _top_level_item: $ => choice(
      $.data_step,
      $.proc_step,
      $.macro_definition,
      $.global_statement,
      $.macro_let_statement,
      $.macro_global_statement,
      $.macro_local_statement,
      $.macro_symdel_statement,
      $.macro_call_statement,
      $.macro_put_statement,
      $.macro_abort_statement,
      $.run_statement,
      $.quit_statement,
      $.line_comment,
      $.null_statement,
    ),

    // ========================================================================
    // Case-insensitive keyword rules (declared BEFORE identifier & macro_call_name
    // at equal lexical precedence 0 so longest-match ALWAYS prevents prefix
    // splitting like end_var/endlayout/%do_analysis, while exact keywords win ties).
    // ========================================================================
    ...buildKeywordRules(),
    proc_statement_keyword: $ => ciAlternation(PROC_STATEMENT_KEYWORDS),
    _comp_word_op: $ => /[eE][qQ]|[nN][eE]|[gG][tT]|[lL][tT]|[gG][eE]|[lL][eE]|[cC][oO][nN][tT][aA][iI][nN][sS]/,
    _kw_like: () => /[lL][iI][kK][eE]/,
    _kw_connection: () => /[cC][oO][nN][nN][eE][cC][tT][iI][oO][nN]/,
    _macro_sysfunc_name: $ => /%[qQ]?[sS][yY][sS][fF][uU][nN][cC]/,
    _macro_eval_func_name: $ => /%([eE][vV][aA][lL]|[sS][yY][sS][eE][vV][aA][lL][fF])/,
    _macro_builtin_func_name: $ => /%([qQ]?([sS][cC][aA][nN]|[sS][uU][bB][sS][tT][rR]|[uU][pP][cC][aA][sS][eE]|[lL][oO][wW][cC][aA][sS][eE]|[cC][mM][pP][rR][eE][sS]|[lL][eE][fF][tT]|[tT][rR][iI][mM])|[lL][eE][nN][gG][tT][hH]|[iI][nN][dD][eE][xX]|[sS][yY][mM][gG][eE][tT]|[sS][yY][mM][eE][xX][iI][sS][tT]|[sS][yY][sS][mM][aA][cC][eE][xX][iI][sS][tT]|[sS][yY][sS][gG][eE][tT]|[sS][uU][pP][eE][rR][qQ]|[dD][aA][tT][aA][tT][yY][pP]|[vV][eE][rR][iI][fF][yY])/,
    _macro_quote_func_name: $ => /%(([nN][rR])?([sS][tT][rR]|[bB]?[qQ][uU][oO][tT][eE])|[uU][nN][qQ][uU][oO][tT][eE])/,

    _kw_interactive_proc: () => /([aA][rR][iI][mM][aA]|[aA][sS][tT][oO][rR][eE]|[cC][aA][sS]|[cC][aA][tT][aA][lL][oO][gG]|[dD][aA][tT][aA][sS][oO][uU][rR][cC][eE]|[dD][oO][cC][uU][mM][eE][nN][tT]|[dD][tT][rR][eE][eE]|[fF][aA][cC][tT][eE][xX]|[fF][eE][dD][sS][qQ][lL]|[gG][bB][aA][rR][lL][iI][nN][eE]|[gG][cC][hH][aA][rR][tT]|[gG][dD][eE][vV][iI][cC][eE]|[gG][kK][pP][iI]|[gG][lL][mM]|[gG][mM][aA][pP]|[gG][pP][lL][oO][tT]|[gG][rR][aA][dD][aA][rR]|[gG][rR][eE][pP][lL][aA][yY]|[gG][sS][lL][iI][dD][eE]|[gG][tT][iI][lL][eE]|[mM][oO][dD][eE][lL]|[oO][pP][tT][mM][oO][dD][eE][lL]|[pP][mM]|[rR][eE][gG]|[sS][cC][oO][rR][eE][aA][cC][cC][eE][lL]|[tT][mM][oO][dD][eE][lL]|[tT][rR][aA][nN][tT][aA][bB])/,
    _kw_misc_global: () => /([cC][aA][tT][nN][aA][mM][eE]|[sS][aA][sS][fF][iI][lL][eE]|[sS][yY][sS][eE][cC][hH][oO]|[pP][aA][gG][eE]|[sS][kK][iI][pP]|[rR][eE][sS][eE][tT][lL][iI][nN][eE]|[eE][nN][dD][sS][aA][sS]|[rR][gG][eE][tT]|[rR][dD][iI][sS][pP][lL][aA][yY]|[sS][yY][sS][tT][aA][sS][kK]|[wW][aA][iI][tT][fF][oO][rR]|[lL][iI][sS][tT][tT][aA][sS][kK]|[kK][iI][lL][lL][tT][aA][sS][kK]|[lL][oO][cC][kK])/,
    _kw_gtl_begin: () => /([bB][eE][gG][iI][nN]([pP][oO][lL][yY][gG][oO][nN]|[pP][oO][lL][yY][lL][iI][nN][eE]|[nN][oO][dD][aA][tT][aA])|[cC][eE][lL][lL]([hH][eE][aA][dD][eE][rR])?|[sS][iI][dD][eE][bB][aA][rR]|[cC][oO][lL][uU][mM][nN][aA][xX][eE][sS]|[rR][oO][wW][aA][xX][eE][sS]|[iI][nN][nN][eE][rR][mM][aA][rR][gG][iI][nN])/,
    _kw_gtl_end: () => /[eE][nN][dD]([pP][oO][lL][yY][gG][oO][nN]|[pP][oO][lL][yY][lL][iI][nN][eE]|[nN][oO][dD][aA][tT][aA]|[cC][eE][lL][lL]([hH][eE][aA][dD][eE][rR])?|[sS][iI][dD][eE][bB][aA][rR]|[cC][oO][lL][uU][mM][nN][aA][xX][eE][sS]|[rR][oO][wW][aA][xX][eE][sS]|[iI][nN][nN][eE][rR][mM][aA][rR][gG][iI][nN])/,
    _kw_gtl_attr_begin: () => /([dD][iI][sS][cC][rR][eE][tT][eE]|[rR][aA][nN][gG][eE])[aA][tT][tT][rR][mM][aA][pP]/,
    _kw_gtl_attr_end: () => /[eE][nN][dD]([dD][iI][sS][cC][rR][eE][tT][eE]|[rR][aA][nN][gG][eE])[aA][tT][tT][rR][mM][aA][pP]/,

    // Pure SAS identifier (no leading $ so length x $1 and input x $1-300 tokenize cleanly).
    identifier: $ => /[a-zA-Z_][a-zA-Z0-9_]*/,

    // Allow DATA-step statement keywords as assignment targets (e.g. `format = ...;`,
    // `length = 1;`, `title = 'x';`) without adding keyword shifts globally.
    _assign_lhs_id: $ => choice(
      $.identifier,
      alias(choice(
        $._kw_format, $._kw_informat, $._kw_label, $._kw_length,
        $._kw_input, $._kw_put, $._kw_output, $._kw_file,
        $._kw_return, $._kw_select, $._kw_where, $._kw_set,
        $._kw_update, $._kw_delete, $._kw_keep, $._kw_drop,
        $._kw_retain, $._kw_rename, $._kw_line, $._kw_title,
        $._kw_options, $._kw_option, $._kw_by, $._kw_stop,
      ), $.identifier),
    ),

    // ========================================================================
    // DATA step
    // ========================================================================

    data_step: $ => prec.right(seq(
      kw($, 'data'),
      repeat1(seq(
        field('name', $.data_name),
        repeat(field('option', $.data_set_option)),
      )),
      optional(seq('/', repeat1(choice(
        seq($.identifier, '=', $.expression),
        $.identifier,
      )))),
      ';',
      repeat(choice(
        $.statement,
        $.cards_statement,
        $.cards4_statement,
        $.null_statement,
      )),
      optional(prec(1, seq(
        kw($, 'run'),
        optional(choice(kw($, 'cancel'), kw($, 'quit'))),
        ';',
      ))),
    )),

    _data_atom: $ => choice(
      $.macro_compound_name,
      $.identifier,
      $.name_literal,
      $.macro_variable_reference,
    ),

    data_name: $ => choice(
      seq(field('library', $._data_atom), '.', field('dataset', $._data_atom)),
      $._data_atom,
    ),

    data_set_option_key: $ => $.identifier,

    _dso_val_atom: $ => choice(
      $.var_range,
      $.prefix_list,
      $.dotted_identifier,
      $.macro_compound_name,
      $.macro_variable_reference,
      $.identifier,
      $.name_literal,
      $.quoted_string,
      $.date_literal,
      $.time_literal,
      $.datetime_literal,
      $.hex_literal,
      $.number,
      seq('-', $.number),
      $.missing_value,
      $.format_specifier,
    ),

    _dso_macro_if_branch: $ => choice(
      seq(kw($, '%do'), ';', repeat($._dso_val_atom), kw($, '%end'), ';'),
      seq(repeat1($._dso_val_atom), ';'),
    ),

    _dso_macro_if: $ => prec.right(seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._dso_macro_if_branch,
      optional(seq(
        kw($, '%else'),
        choice(alias($._dso_macro_if, $.macro_if_statement), $._dso_macro_if_branch),
      )),
    )),

    data_set_option: $ => seq(
      '(',
      repeat1(choice(
        seq(
          $.data_set_option_key,
          optional(choice(
            seq('=', '(', repeat1(choice(
              $.var_range,
              $.prefix_list,
              $.expression,
            )), ')'),
            seq('=', repeat1(choice(
              alias($._dso_macro_if, $.macro_if_statement),
              $._dso_val_atom,
            ))),
          )),
        ),
        $.var_range,
        $.prefix_list,
      )),
      ')',
    ),

    // ========================================================================
    // PROC step
    // ========================================================================

    proc_step: $ => $.proc_generic_step,

    _interactive_proc_name: $ => alias($._kw_interactive_proc, $.identifier),

    _proc_datasets_tail: $ => prec.right(seq(
      ';',
      repeat(seq(
        optional(field('body', alias($._datasets_body, $.proc_body))),
        kw($, 'run'),
        optional(kw($, 'cancel')),
        ';',
      )),
      optional(field('body', alias($._datasets_body, $.proc_body))),
      optional(seq(kw($, 'quit'), optional(kw($, 'cancel')), ';')),
    )),

    _proc_interactive_tail: $ => prec.right(seq(
      ';',
      repeat(seq(
        optional(field('body', $.proc_body)),
        kw($, 'run'),
        optional(kw($, 'cancel')),
        ';',
      )),
      optional(field('body', $.proc_body)),
      optional(seq(kw($, 'quit'), optional(kw($, 'cancel')), ';')),
    )),

    _proc_std_tail: $ => prec.right(seq(
      ';',
      optional(field('body', $.proc_body)),
      optional(choice(
        seq(
          kw($, 'run'),
          optional(kw($, 'cancel')),
          ';',
          optional(seq(kw($, 'quit'), optional(kw($, 'cancel')), ';')),
        ),
        seq(kw($, 'quit'), optional(kw($, 'cancel')), ';'),
      )),
    )),

    proc_generic_step: $ => choice(
      // Interactive multi-RUN PROCs (PROC DATASETS): allow multiple RUN groups before QUIT
      prec.right(1, seq(
        kw($, 'proc'),
        field('name', alias($._kw_datasets, $.proc_name)),
        optional(field('options', $.proc_options)),
        $._proc_datasets_tail,
      )),
      // PROC DS2 (dedicated body with method/package/thread/data blocks)
      prec.right(1, seq(
        kw($, 'proc'),
        field('name', alias($._kw_ds2, $.proc_name)),
        optional(field('options', $.proc_options)),
        $._proc_ds2_tail,
      )),
      // PROC IML (dedicated body with start ... finish modules)
      prec.right(1, seq(
        kw($, 'proc'),
        field('name', alias($._kw_iml, $.proc_name)),
        optional(field('options', $.proc_options)),
        $._proc_iml_tail,
      )),
      // Interactive multi-RUN PROCs (GPLOT, GCHART, GLM, REG, CATALOG, etc.)
      prec.right(1, seq(
        kw($, 'proc'),
        field('name', alias($._interactive_proc_name, $.proc_name)),
        optional(field('options', $.proc_options)),
        $._proc_interactive_tail,
      )),
      // Standard PROC step: header ; [body] [run; [quit;] | quit;]
      prec.right(seq(
        kw($, 'proc'),
        field('name', $.proc_name),
        optional(field('options', $.proc_options)),
        $._proc_std_tail,
      )),
    ),

    proc_name: $ => choice($.identifier, $.macro_compound_name, $.macro_variable_reference),

    proc_options: $ => repeat1(choice(
      $.style_override_block,
      $.proc_option,
      $.proc_option_flag,
    )),

    style_override_block: $ => prec(2, seq(
      kw($, 'style'),
      optional(seq('(', repeat(choice(
        $.identifier,
        alias(choice(
          $._kw_column, $._kw_columns, $._kw_header, $._kw_footer, $._kw_line,
          $._kw_before, $._kw_after, $._kw_table, $._kw_data, $._kw_all,
        ), $.identifier),
        '=', ',',
      )), ')')),
      '=',
      choice(
        seq('[', repeat($._style_value_atom), ']'),
        seq('{', repeat($._style_value_atom), '}'),
        seq('(', repeat($._style_value_atom), ')'),
      ),
    )),

    _style_value_atom: $ => choice(
      $.identifier,
      alias(choice(
        $._kw_in, $._kw_left, $._kw_right, $._kw_all, $._kw_style,
        $._kw_as, $._kw_on, $._kw_of, $._kw_after, $._kw_before,
        $._kw_header, $._kw_footer, $._kw_column, $._kw_table,
      ), $.identifier),
      $.number,
      $.quoted_string,
      $.macro_variable_reference,
      $.macro_function_call,
      $.macro_quoting_function,
      $.format_specifier,
      $.dotted_identifier,
      $.missing_value,
      '=', ',', '-', '/', '%', ':',
      seq('(', repeat($._style_value_atom), ')'),
      seq('[', repeat($._style_value_atom), ']'),
      seq('{', repeat($._style_value_atom), '}'),
    ),

    proc_option: $ => prec(1, seq(
      $.proc_option_key,
      optional($.proc_option_args),
      '=',
      choice(
        $.catalog_path,
        $.format_specifier,
        prec(2, seq($.identifier, $.proc_option_args)),
        seq('(', repeat1($.expression), ')'),
        seq('[', repeat($._style_value_atom), ']'),
        seq('{', repeat($._style_value_atom), '}'),
        $.expression,
      ),
      optional($.data_set_option),
    )),

    proc_option_flag: $ => seq(
      $.proc_option_key,
      optional($.proc_option_args),
    ),

    proc_option_key: $ => $.identifier,

    catalog_path: $ => prec(2, seq(
      $.identifier, '.', $.identifier, '.', $.identifier,
    )),

    proc_option_args: $ => seq(
      '(',
      repeat1($.expression),
      ')',
    ),

    _datasets_body: $ => prec.right(repeat1(choice(
      $.proc_statement,
      $.proc_select_statement,
      $.copy_statement,
      $.delete_statement,
      $.datasets_modify_statement,
      $.format_statement,
      $.label_statement,
      $.attrib_statement,
      alias($._simple_macro_statement, $.macro_statement),
      $.line_comment,
      $.null_statement,
      $.bare_statement,
    ))),

    _proc_ds2_tail: $ => prec.right(seq(
      ';',
      repeat(seq(
        optional(field('body', alias($._ds2_body, $.proc_body))),
        kw($, 'run'),
        optional(kw($, 'cancel')),
        ';',
      )),
      optional(field('body', alias($._ds2_body, $.proc_body))),
      optional(seq(kw($, 'quit'), optional(kw($, 'cancel')), ';')),
    )),

    _ds2_macro_do: $ => seq(
      kw($, '%do'),
      $._macro_do_header,
      repeat($._ds2_item),
      kw($, '%end'),
      ';',
    ),

    _ds2_macro_if: $ => prec.right(seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._ds2_item,
      optional(seq(kw($, '%else'), $._ds2_item)),
    )),

    _ds2_macro_statement: $ => choice(
      $._simple_macro_statement,
      alias($._ds2_macro_do, $.macro_do_block),
      alias($._ds2_macro_if, $.macro_if_statement),
    ),

    _ds2_item: $ => choice(
      $.ds2_block,
      $.ds2_dcl_statement,
      $.assignment_statement,
      $.if_statement,
      $.do_block,
      $.select_statement,
      $.set_statement,
      $.merge_statement,
      $.by_statement,
      $.output_statement,
      $.put_statement,
      $.call_statement,
      alias($._ds2_return_statement, $.return_statement),
      $.leave_statement,
      $.continue_statement,
      $.drop_statement,
      $.keep_statement,
      $.retain_statement,
      $.ods_statement,
      $.expression_statement,
      alias($._ds2_macro_statement, $.macro_statement),
      $.line_comment,
      $.null_statement,
      alias($._proc_bare_statement, $.bare_statement),
    ),

    _ds2_body: $ => prec.right(repeat1($._ds2_item)),

    ds2_dcl_statement: $ => prec(1, seq(
      choice(kw($, 'dcl'), kw($, 'declare')),
      repeat1($._proc_stmt_atom),
      ';',
    )),

    _ds2_return_statement: $ => prec(2, seq(kw($, 'return'), optional($.expression), ';')),

    ds2_block: $ => choice(
      seq(
        kw($, 'data'),
        repeat1(seq(
          $.data_name,
          repeat($.data_set_option),
        )),
        optional(seq('/', repeat($._proc_stmt_atom))),
        ';',
        repeat($._ds2_item),
        kw($, 'enddata'),
        ';',
      ),
      seq(
        kw($, 'package'),
        repeat($._proc_stmt_atom),
        ';',
        repeat($._ds2_item),
        kw($, 'endpackage'),
        ';',
      ),
      seq(
        kw($, 'thread'),
        repeat($._proc_stmt_atom),
        ';',
        repeat($._ds2_item),
        kw($, 'endthread'),
        ';',
      ),
      seq(
        kw($, 'method'),
        field('name', choice(
          $.identifier,
          alias(choice($._kw_run, $._kw_update, $._kw_delete, $._kw_select), $.identifier),
        )),
        repeat($._proc_stmt_atom),
        ';',
        repeat($._ds2_item),
        kw($, 'end'),
        ';',
      ),
    ),

    _proc_iml_tail: $ => prec.right(seq(
      ';',
      repeat(seq(
        optional(field('body', alias($._iml_body, $.proc_body))),
        kw($, 'run'),
        optional(kw($, 'cancel')),
        ';',
      )),
      optional(field('body', alias($._iml_body, $.proc_body))),
      optional(seq(kw($, 'quit'), optional(kw($, 'cancel')), ';')),
    )),

    iml_expression: $ => repeat1($._proc_stmt_atom),

    _iml_assignment: $ => prec(1, seq(
      field('target', choice($.macro_compound_name, $._assign_lhs_id, $.name_literal, $.macro_variable_reference)),
      optional(choice(
        seq('.', $.identifier),
        $._assign_subscript,
      )),
      '=',
      field('value', $.iml_expression),
      ';',
    )),

    _iml_call_stmt: $ => prec(2, seq(
      kw($, 'call'),
      field('name', $.identifier),
      '(',
      repeat($._proc_stmt_atom),
      ')',
      ';',
    )),

    _iml_macro_do: $ => seq(
      kw($, '%do'),
      $._macro_do_header,
      repeat($._iml_item),
      kw($, '%end'),
      ';',
    ),

    _iml_macro_if: $ => prec.right(seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._iml_item,
      optional(seq(kw($, '%else'), $._iml_item)),
    )),

    _iml_macro_statement: $ => choice(
      $._simple_macro_statement,
      alias($._iml_macro_do, $.macro_do_block),
      alias($._iml_macro_if, $.macro_if_statement),
    ),

    _iml_proc_stmt: $ => seq(
      field('keyword', choice($.proc_statement_keyword, kw($, 'create'))),
      repeat($._proc_stmt_atom),
      ';',
    ),

    _iml_item: $ => choice(
      $.iml_module_block,
      $.submit_block,
      alias($._iml_assignment, $.assignment_statement),
      $.if_statement,
      $.do_block,
      $.select_statement,
      alias($._iml_call_stmt, $.call_statement),
      $.return_statement,
      $.leave_statement,
      $.continue_statement,
      $.goto_statement,
      $.expression_statement,
      $.ods_statement,
      $.title_statement,
      $.footnote_statement,
      alias($._iml_proc_stmt, $.proc_statement),
      alias($._iml_macro_statement, $.macro_statement),
      $.line_comment,
      $.null_statement,
      alias($._proc_bare_statement, $.bare_statement),
    ),

    _iml_body: $ => prec.right(repeat1($._iml_item)),

    iml_module_block: $ => seq(
      kw($, 'start'),
      repeat($._proc_stmt_atom),
      ';',
      repeat($._iml_item),
      kw($, 'finish'),
      optional($.identifier),
      ';',
    ),

    submit_block: $ => seq(
      kw($, 'submit'),
      repeat($._proc_stmt_atom),
      ';',
      optional(field('body', $.embedded_code)),
      kw($, 'endsubmit'),
      ';',
    ),

    proc_body: $ => prec.right(repeat1($._proc_body_item)),

    _proc_body_item: $ => choice(
      // PROC SQL statements
      $.sql_select_statement,
      $.sql_create_table,
      $.sql_create_view,
      $.sql_drop_statement,
      $.sql_insert_into,
      $.sql_delete_statement,
      $.sql_update_statement,
      $.sql_alter_table,
      $.sql_describe_statement,
      $.sql_connect_statement,
      $.sql_disconnect,
      $.sql_reset,
      $.sql_validate,
      // Structured PROC statements
      $.freq_tables_statement,
      $.model_statement,
      $.proc_output_statement,
      $.proc_select_statement,
      $.copy_statement,
      $.delete_statement,
      // PROC REPORT
      $.report_column_statement,
      $.report_define_statement,
      $.report_compute_statement,
      $.report_break_statement,
      $.report_rbreak_statement,
      $.report_line_statement,
      // PROC FCMP
      $.fcmp_function_block,
      $.fcmp_subroutine_block,
      // PROC TEMPLATE / GTL
      $.gtl_define_block,
      $.template_define_block,
      // PROC FORMAT
      $.format_value_statement,
      // Embedded code blocks (PROC PYTHON / LUA / R / GROOVY)
      $.submit_block,
      // Base SAS statements valid inside PROC bodies
      $.by_statement,
      $.where_statement,
      $.format_statement,
      $.informat_statement,
      $.label_statement,
      $.attrib_statement,
      $.ods_statement,
      alias(seq(kw($, 'options'), repeat(choice(seq($.identifier, '=', $._option_atom), $._option_atom)), ';'), $.options_statement),
      $.title_statement,
      $.footnote_statement,
      $.goptions_statement,
      $.axis_statement,
      $.legend_statement,
      $.pattern_statement,
      $.symbol_statement,
      $.note_statement,
      // Unified single-line PROC statements (MEANS/FREQ/TABULATE/PRINT/COMPARE/DATASETS/IMPORT/EXPORT/SGPLOT/GTL/etc.)
      $.proc_statement,
      // Macro statements & comments inside PROC bodies
      alias($._proc_macro_statement, $.macro_statement),
      $.line_comment,
      $.null_statement,
      // Generic fallback for unrecognized PROC sub-statements
      alias($._proc_bare_statement, $.bare_statement),
    ),

    // ========================================================================
    // Standalone step terminators & null statement
    // ========================================================================

    run_statement: $ => seq(kw($, 'run'), optional(kw($, 'cancel')), ';'),
    quit_statement: $ => seq(kw($, 'quit'), optional(kw($, 'cancel')), ';'),
    null_statement: $ => ';',

    // ========================================================================
    // Macro language (supports DATA/PROC/global steps inside macro bodies!)
    // ========================================================================

    macro_call_name: $ => /%[a-zA-Z_][a-zA-Z0-9_]*/,

    _base_statement: $ => choice(...dataBaseStatementRules($)),

    _macro_body_item: $ => choice(
      $.data_step,
      $.proc_step,
      $.libname_statement,
      $.filename_statement,
      $.cas_statement,
      $.caslib_statement,
      $.signon_statement,
      $.signoff_statement,
      $.rsubmit_block,
      $.goptions_statement,
      $.axis_statement,
      $.legend_statement,
      $.pattern_statement,
      $.symbol_statement,
      $.note_statement,
      $.misc_global_statement,
      $.x_statement,
      alias($._step_macro_statement, $.macro_statement),
      $._base_statement,
      $.run_statement,
      $.quit_statement,
      $.null_statement,
    ),

    _macro_def_options: $ => seq('/', repeat1(choice(
      seq($.identifier, '=', choice($.quoted_string, $.number, $.identifier)),
      $.identifier,
    ))),

    _macro_expr_gen_do: $ => seq(
      kw($, '%do'),
      $._macro_do_header,
      repeat($._macro_expr_gen_atom),
      kw($, '%end'),
      ';',
    ),

    _macro_expr_gen_if: $ => prec.right(seq(
      kw($, '%if'),
      $.macro_expression,
      kw($, '%then'),
      choice(alias($._macro_expr_gen_do, $.macro_do_block), $._macro_expr_gen_token),
      optional(seq(
        kw($, '%else'),
        choice(alias($._macro_expr_gen_do, $.macro_do_block), $._macro_expr_gen_token),
      )),
    )),

    _macro_expr_gen_token: $ => choice(
      $.macro_variable_reference,
      $.macro_compound_name,
      $.macro_function_call,
      $.macro_quoting_function,
      $.quoted_string,
      $.number,
      $.format_specifier,
      $.identifier,
      alias(choice($._kw_or, $._kw_and, $._kw_not, $._kw_in), $.identifier),
      seq('(', repeat($._macro_expr_gen_atom), ')'),
      token(prec(-2, /[=,.+\-*\/<>^~]+/)),
    ),

    _macro_expr_gen_atom: $ => choice(
      alias($._macro_expr_gen_do, $.macro_do_block),
      alias($._macro_expr_gen_if, $.macro_if_statement),
      $._macro_expr_gen_token,
    ),

    macro_definition: $ => seq(
      kw($, '%macro'),
      field('name', $.identifier),
      optional(field('params', $.macro_parameters)),
      optional($._macro_def_options),
      ';',
      repeat($._macro_body_item),
      optional(choice(
        seq('(', repeat1($._macro_expr_gen_atom), ')'),
        $.macro_variable_reference,
        $.macro_compound_name,
        $.number,
        $.quoted_string,
      )),
      kw($, '%mend'),
      optional(field('name', $.identifier)),
      ';',
    ),

    macro_parameters: $ => seq(
      '(',
      optional(sep1(',', $.macro_parameter)),
      ')',
    ),

    macro_parameter: $ => seq(
      field('name', $.identifier),
      optional(seq('=', optional(field('default', $.macro_parameter_default)))),
    ),

    macro_parameter_default: $ => $.macro_param_value,

    _macro_param_atom: $ => choice(
      $.macro_compound_name,
      $.macro_variable_reference,
      $.macro_function_call,
      $.macro_quoting_function,
      seq($.macro_call_name, '(', optional($._macro_func_arg_list), ')'),
      $.quoted_string,
      $.format_specifier,
      $.missing_value,
      $.number,
      $.identifier,
      seq('(', repeat(choice($._macro_param_atom, '=', ',')), ')'),
      '/',
      $.macro_param_punct,
    ),

    macro_param_punct: $ => token(prec(-2, /[^a-zA-Z0-9_\s;"'&%,()=\/]+/)),

    macro_param_text: $ => prec.right(repeat1($._macro_param_atom)),

    macro_param_value: $ => prec.right(repeat1(choice($._macro_param_atom, '='))),

    _macro_call_arg_pair: $ => seq(
      $.identifier,
      '=',
      optional($.macro_param_value),
    ),

    _macro_call_arg: $ => choice(
      $._macro_call_arg_pair,
      $.macro_param_text,
    ),

    _macro_call_arg_list: $ => choice(
      seq($._macro_call_arg, repeat(seq(',', optional($._macro_call_arg)))),
      repeat1(seq(',', optional($._macro_call_arg))),
    ),

    _macro_func_arg_list: $ => choice(
      seq($.macro_param_value, repeat(seq(',', optional($.macro_param_value)))),
      repeat1(seq(',', optional($.macro_param_value))),
    ),

    _macro_call_parens: $ => prec.right(seq(
      '(',
      optional($._macro_call_arg_list),
      ')',
      optional(';'),
    )),

    macro_call_statement: $ => seq(
      field('name', $.macro_call_name),
      choice(
        $._macro_call_parens,
        ';',
      ),
    ),

    macro_label_statement: $ => seq(
      field('name', $.macro_call_name),
      ':',
    ),

    _macro_put_tail: $ => seq(
      optional($.macro_text),
      ';',
    ),

    macro_put_statement: $ => seq(
      kw($, '%put'),
      $._macro_put_tail,
    ),

    _macro_abort_tail: $ => seq(
      repeat(choice($.identifier, $.number, $.macro_variable_reference, seq($.identifier, '=', $.macro_expression))),
      ';',
    ),

    macro_abort_statement: $ => seq(
      kw($, '%abort'),
      $._macro_abort_tail,
    ),

    macro_return_statement: $ => seq(kw($, '%return'), ';'),

    macro_goto_statement: $ => seq(kw($, '%goto'), $.identifier, ';'),

    _symdel_args: $ => seq(
      repeat1($.identifier),
      optional(seq('/', repeat1($.identifier))),
      ';',
    ),

    macro_symdel_statement: $ => seq(
      kw($, '%symdel'),
      $._symdel_args,
    ),

    _inline_macro_stmt: $ => choice(
      $.macro_let_statement,
      $.macro_local_statement,
      $.macro_call_statement,
      $.macro_put_statement,
    ),

    _simple_macro_statement: $ => choice(
      $.macro_let_statement,
      $.macro_global_statement,
      $.macro_local_statement,
      $.macro_symdel_statement,
      $.macro_call_statement,
      $.macro_put_statement,
      $.macro_abort_statement,
      $.macro_return_statement,
      $.macro_goto_statement,
      $.macro_label_statement,
      $.include_statement,
    ),

    _step_macro_statement: $ => choice(
      $.macro_definition,
      $.macro_do_block,
      $.macro_if_statement,
      $.macro_function_call,
      $.macro_quoting_function,
      $._simple_macro_statement,
    ),

    macro_statement: $ => choice(
      $._simple_macro_statement,
      alias($._data_macro_do_block, $.macro_do_block),
      alias($._data_macro_if_statement, $.macro_if_statement),
    ),

    _proc_macro_statement: $ => choice(
      $._simple_macro_statement,
      alias($._proc_macro_do_block, $.macro_do_block),
      alias($._proc_macro_if_statement, $.macro_if_statement),
    ),

    _macro_do_header: $ => choice(
      seq(kw($, '%while'), '(', $.macro_expression, ')', ';'),
      seq(kw($, '%until'), '(', $.macro_expression, ')', ';'),
      seq($.identifier, '=', $.macro_expression, kw($, '%to'), $.macro_expression, optional(seq(kw($, '%by'), $.macro_expression)), ';'),
      ';',
    ),

    macro_do_block: $ => seq(
      kw($, '%do'),
      $._macro_do_header,
      repeat($._macro_body_item),
      kw($, '%end'),
      ';',
    ),

    _data_macro_do_block: $ => seq(
      kw($, '%do'),
      $._macro_do_header,
      repeat(choice($.statement, $.null_statement)),
      kw($, '%end'),
      ';',
    ),

    _proc_macro_do_block: $ => seq(
      kw($, '%do'),
      $._macro_do_header,
      repeat($._proc_body_item),
      kw($, '%end'),
      ';',
    ),

    _macro_if_branch: $ => choice(
      $._macro_body_item,
      alias($._macro_value_statement, $.expression_statement),
    ),

    _data_macro_if_branch: $ => choice(
      $.statement,
      alias($._macro_value_statement, $.expression_statement),
    ),

    _proc_macro_if_branch: $ => $._proc_body_item,

    macro_if_statement: $ => seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._macro_if_branch,
      optional(seq(
        kw($, '%else'),
        $._macro_if_branch,
      )),
    ),

    _data_macro_if_statement: $ => seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._data_macro_if_branch,
      optional(seq(
        kw($, '%else'),
        $._data_macro_if_branch,
      )),
    ),

    _proc_macro_if_statement: $ => seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._proc_macro_if_branch,
      optional(seq(
        kw($, '%else'),
        $._proc_macro_if_branch,
      )),
    ),

    _macro_let_tail: $ => seq(
      '=',
      optional(field('value', $.macro_text)),
      ';',
    ),

    macro_let_statement: $ => seq(
      kw($, '%let'),
      field('name', choice($.macro_compound_name, $.macro_variable_reference, $.identifier)),
      $._macro_let_tail,
    ),

    macro_text: $ => prec.right(repeat1(choice(
      $.macro_variable_reference,
      $.macro_function_call,
      $.macro_quoting_function,
      seq($.macro_call_name, '(', optional($._macro_func_arg_list), ')'),
      $.quoted_string,
      '/',
      $.macro_text_token,
      token(prec(-2, /[&%]/)),
    ))),

    macro_text_token: $ => token(prec(-2, /[^;"'&%\/]+/)),

    macro_global_statement: $ => seq(
      kw($, '%global'),
      repeat1($.identifier),
      ';',
    ),

    macro_local_statement: $ => seq(
      kw($, '%local'),
      repeat1($.identifier),
      ';',
    ),

    macro_expression: $ => choice(
      $.macro_binary_expression,
      prec(5, seq(field('operator', choice('-', '+')), field('operand', $.macro_expression))),
      $.macro_function_call,
      $.macro_quoting_function,
      $.macro_compound_name,
      $.macro_variable_reference,
      seq($.macro_call_name, optional(seq('(', optional($._macro_call_arg_list), ')'))),
      $.dotted_identifier,
      seq('(', $.macro_expression, ')'),
      $.format_specifier,
      $.identifier,
      $.quoted_string,
      $.missing_value,
      $.number,
    ),

    _comp_sym_op: $ => /\^=:|~=:|<=:|>=:|<:|>:|=:|\^=|~=|<=|>=|<|>/,

    macro_binary_expression: $ => choice(
      prec.left(1, seq(field('left', $.macro_expression), field('operator', choice('=', alias($._comp_sym_op, $.comparison_operator), alias($._comp_word_op, $.comparison_operator), alias($._kw_like, $.comparison_operator))), field('right', $.macro_expression))),
      prec.left(1, seq(field('left', $.macro_expression), field('operator', choice('=', alias($._comp_sym_op, $.comparison_operator), alias($._comp_word_op, $.comparison_operator), alias($._kw_like, $.comparison_operator))))),
      prec.left(2, seq(field('left', $.macro_expression), field('operator', choice('||', '!!')), field('right', $.macro_expression))),
      prec.left(3, seq(field('left', $.macro_expression), field('operator', '+'), field('right', $.macro_expression))),
      prec.left(3, seq(field('left', $.macro_expression), field('operator', '-'), field('right', $.macro_expression))),
      prec.left(4, seq(field('left', $.macro_expression), field('operator', '*'), field('right', $.macro_expression))),
      prec.left(4, seq(field('left', $.macro_expression), field('operator', '/'), field('right', $.macro_expression))),
      prec.left(1, seq(field('left', $.macro_expression), field('operator', kw($, 'and')), field('right', $.macro_expression))),
      prec.left(1, seq(field('left', $.macro_expression), field('operator', kw($, 'or')), field('right', $.macro_expression))),
      prec.left(1, seq(field('left', $.macro_expression), field('operator', choice(kw($, 'in'), '#')), choice($.in_list, $.macro_expression))),
      prec.left(1, seq(field('left', $.macro_expression), field('operator', kw($, 'not')), field('right', $.macro_expression))),
      prec(2, seq(field('operator', kw($, 'not')), field('operand', $.macro_expression))),
    ),

    // %sysfunc / %qsysfunc inner SAS function call allowing unquoted macro text args
    // (e.g. %sysfunc(ifc(&&cat_&i = Obese, High Risk, Standard))).
    _macro_sysfunc_inner_call: $ => seq(
      field('name', choice($.identifier, $.macro_variable_reference)),
      '(',
      optional($._macro_func_arg_list),
      ')',
    ),

    _sysfunc_parens: $ => seq(
      '(',
      optional(seq(
        alias($._macro_sysfunc_inner_call, $.function_call),
        optional(seq(',', $.macro_expression)),
      )),
      ')',
    ),

    _eval_parens: $ => seq(
      '(',
      optional($.macro_expression),
      ')',
    ),

    _builtin_parens: $ => seq(
      '(',
      optional($._macro_func_arg_list),
      ')',
    ),

    _quote_parens: $ => seq(
      '(',
      optional($.macro_quoted_text),
      ')',
    ),

    macro_function_call: $ => choice(
      seq(
        field('name', alias($._macro_sysfunc_name, $.macro_function_name)),
        $._sysfunc_parens,
      ),
      seq(
        field('name', alias($._macro_eval_func_name, $.macro_function_name)),
        $._eval_parens,
      ),
      seq(
        field('name', alias($._macro_builtin_func_name, $.macro_function_name)),
        $._builtin_parens,
      ),
    ),

    macro_quoting_function: $ => seq(
      field('name', alias($._macro_quote_func_name, $.macro_function_name)),
      $._quote_parens,
    ),

    macro_quoted_text: $ => prec.right(repeat1(choice(
      $.macro_variable_reference,
      $.macro_function_call,
      $.macro_quoting_function,
      $.quoted_string,
      seq('(', optional($.macro_quoted_text), ')'),
      token(/%['"]/),
      $.macro_quoted_text_token,
      token(prec(-2, /%[a-zA-Z_][a-zA-Z0-9_]*/)),
      token(prec(-3, /[&%]/)),
    ))),

    macro_quoted_text_token: $ => /[^()'"&%]+/,

    // ========================================================================
    // Compound macro names, variable ranges, and prefix lists
    // ========================================================================

    _macro_immediate_var: $ => seq(
      token.immediate(prec(2, /&+/)),
      field('name', $.identifier),
      optional(token.immediate(prec(2, '.'))),
    ),

    macro_compound_name: $ => prec.left(2, seq(
      choice($.identifier, $.macro_variable_reference),
      repeat1(choice(
        alias($._macro_immediate_var, $.macro_variable_reference),
        token.immediate(prec(2, /[a-zA-Z0-9_]+/)),
      )),
    )),

    prefix_list: $ => prec(1, seq(
      $.identifier,
      token.immediate(':'),
    )),

    var_range: $ => prec.dynamic(2, seq(
      choice($.macro_compound_name, $.identifier),
      choice('-', '--'),
      choice($.macro_compound_name, $.identifier),
    )),

    statement_label: $ => prec(1, seq(
      field('name', $.identifier),
      ':',
    )),

    // ========================================================================
    // Statement supertype
    // ========================================================================

    statement: $ => choice(
      ...dataBaseStatementRules($),
      $.macro_statement,
    ),

    // ========================================================================
    // DATA step & shared SAS statements
    // ========================================================================

    _set_macro_if: $ => seq(
      kw($, '%if'),
      $.macro_expression,
      kw($, '%then'),
      choice(
        seq(kw($, '%do'), ';', optional($.data_set_option), repeat(choice($.data_reference, alias($._inline_macro_stmt, $.macro_statement))), kw($, '%end'), ';'),
        seq(choice($.data_set_option, $.data_reference), optional(';')),
      ),
      optional(seq(
        kw($, '%else'),
        choice(
          seq(kw($, '%do'), ';', optional($.data_set_option), repeat(choice($.data_reference, alias($._inline_macro_stmt, $.macro_statement))), kw($, '%end'), ';'),
          seq(choice($.data_set_option, $.data_reference), optional(';')),
        ),
      )),
    ),

    _set_macro_do: $ => seq(
      kw($, '%do'),
      $._macro_do_header,
      repeat(choice($.data_reference, alias($._inline_macro_stmt, $.macro_statement))),
      kw($, '%end'),
      ';',
    ),

    _set_body_tail: $ => seq(
      repeat1(choice($.data_reference, alias($._set_macro_do, $.macro_do_block), alias($._set_macro_if, $.macro_if_statement))),
      repeat($.set_statement_option),
      ';',
    ),

    set_statement: $ => seq(kw($, 'set'), $._set_body_tail),
    merge_statement: $ => seq(kw($, 'merge'), $._set_body_tail),
    update_statement: $ => seq(kw($, 'update'), repeat1($.data_reference), repeat($.set_statement_option), ';'),
    modify_statement: $ => seq(kw($, 'modify'), repeat1($.data_reference), repeat($.set_statement_option), ';'),

    set_statement_option: $ => seq($.identifier, '=', choice($.identifier, $.macro_variable_reference, $.number)),

    data_reference: $ => seq(
      $._data_atom,
      optional(seq('.', $._data_atom)),
      optional($.data_set_option),
    ),

    _where_tail: $ => seq(optional(kw($, 'also')), $.expression, ';'),

    where_statement: $ => prec(2, seq(kw($, 'where'), $._where_tail)),

    if_statement: $ => choice(
      seq(
        kw($, 'if'),
        field('condition', $.expression),
        kw($, 'then'),
        field('consequence', $.statement),
        optional(seq(
          repeat($.line_comment),
          kw($, 'else'),
          field('alternative', $.statement),
        )),
      ),
      // Subsetting IF: if <condition>;
      seq(
        kw($, 'if'),
        field('condition', $.expression),
        ';',
      ),
    ),

    _do_spec: $ => seq(
      $.expression,
      optional(seq(kw($, 'to'), $.expression, optional(seq(kw($, 'by'), $.expression)))),
      optional(choice(
        seq(kw($, 'while'), '(', $.expression, ')'),
        seq(kw($, 'until'), '(', $.expression, ')'),
      )),
    ),

    _do_header: $ => seq(
      optional(choice(
        seq(kw($, 'while'), '(', $.expression, ')'),
        seq(kw($, 'until'), '(', $.expression, ')'),
        seq(kw($, 'over'), $.identifier),
        seq($.identifier, '=', sep1(',', $._do_spec)),
      )),
      ';',
    ),

    do_block: $ => seq(
      kw($, 'do'),
      $._do_header,
      repeat(choice($.statement, $.null_statement)),
      kw($, 'end'),
      ';',
    ),

    _assign_subscript: $ => prec(1, seq(choice('[', '{'), sep1(',', $.expression), choice(']', '}'))),

    _assign_rhs: $ => prec(1, seq('=', field('value', $.expression), ';')),

    assignment_statement: $ => seq(
      field('target', choice($.macro_compound_name, $._assign_lhs_id, $.name_literal, $.macro_variable_reference)),
      optional(choice(
        seq('.', $.identifier),
        $._assign_subscript,
      )),
      '=',
      field('value', choice($.new_expression, $.expression)),
      ';',
    ),

    expression_statement: $ => seq(choice($.method_call, $.macro_variable_reference, $.macro_compound_name), ';'),

    _macro_value_expr: $ => prec(-1, choice(
      $.macro_binary_expression,
      $.macro_function_call,
      $.macro_quoting_function,
      $.macro_compound_name,
      $.macro_variable_reference,
      $.dotted_identifier,
      seq('(', $.macro_expression, ')'),
      $.format_specifier,
      $.identifier,
      $.quoted_string,
      $.missing_value,
      $.number,
    )),

    _macro_value_statement: $ => prec(-1, seq(
      alias($._macro_value_expr, $.macro_expression),
      ';',
    )),

    output_statement: $ => seq(kw($, 'output'), optional($.data_reference), ';'),

    _delete_tail: $ => seq(
      repeat(choice($.prefix_list, $.macro_compound_name, $.identifier, $.macro_variable_reference)),
      optional($._class_slash_options),
      ';',
    ),

    delete_statement: $ => prec(2, seq(
      kw($, 'delete'),
      $._delete_tail,
    )),

    rename_statement: $ => seq(
      kw($, 'rename'),
      repeat1(seq($.identifier, '=', $.identifier)),
      ';',
    ),

    leave_statement: $ => seq(kw($, 'leave'), ';'),
    continue_statement: $ => seq(kw($, 'continue'), ';'),
    stop_statement: $ => seq(kw($, 'stop'), ';'),
    abort_statement: $ => seq(
      kw($, 'abort'),
      repeat(choice($.identifier, $.number)),
      ';',
    ),
    link_statement: $ => seq(kw($, 'link'), $.identifier, ';'),
    dm_statement: $ => seq(
      kw($, 'dm'),
      repeat1(choice($.quoted_string, $.identifier, $.macro_variable_reference)),
      ';',
    ),

    _input_format_item: $ => choice(
      $.format_specifier,
      seq(optional('$'), $.number),
      seq('+', $.number),
      seq($.number, '*'),
      '/',
      ',',
    ),

    input_statement: $ => prec(2, seq(
      kw($, 'input'),
      repeat(choice(
        seq('@', choice($.number, $.identifier, $.macro_variable_reference)),
        seq('+', choice($.number, $.identifier, $.macro_variable_reference)),
        seq('#', $.number),
        '@@',
        '@',
        '/',
        // Grouped variable/format lists: (q1-q4) (3.1)
        seq(
          '(',
          repeat1(choice($.var_range, $.prefix_list, $.identifier, $.macro_variable_reference)),
          ')',
          '(',
          repeat1($._input_format_item),
          ')',
        ),
        // Variable with column range: name [$] start[-end]  (e.g. input var $1-300;)
        seq(choice($.identifier, $.name_literal, $.macro_variable_reference), optional('$'), $.number, '-', $.number),
        // Variable with bare $ [width]: name $ [width]
        seq(choice($.identifier, $.name_literal, $.macro_variable_reference), '$', optional($.number)),
        // Variable with format/informat: name [:] [$] format_specifier|number
        seq(choice($.identifier, $.name_literal, $.macro_variable_reference), optional(':'), optional('$'), choice($.format_specifier, $.number)),
        // Bare variable name
        choice($.identifier, $.name_literal, $.macro_variable_reference),
        // Standalone format specifier
        $.format_specifier,
      )),
      ';',
    )),

    _put_item: $ => choice(
      prec.right(3, seq('@', choice($.number, $.identifier, $.macro_variable_reference))),
      prec.right(3, seq('+', choice($.number, $.identifier, $.macro_variable_reference))),
      seq('#', $.number),
      '@@',
      '@',
      prec.right(5, '/'),
      prec(2, seq($.number, '*', $.quoted_string)),
      prec(5, seq($.quoted_string, '/')),
      prec(2, seq(
        '(',
        repeat1(choice($.var_range, $.prefix_list, $.identifier, $.macro_variable_reference)),
        ')',
        '(',
        repeat1(choice('=', $.format_specifier, $.number, $.quoted_string, '+', '/', ',', '*')),
        ')',
      )),
      prec.right(2, seq($.identifier, '=', optional(choice($.format_specifier, $.number)))),
      prec.right(2, seq($.array_element, '=', optional(choice($.format_specifier, $.number)))),
      seq(':', $.format_specifier),
      $.format_specifier,
      $.expression,
    ),

    put_statement: $ => prec(2, seq(
      kw($, 'put'),
      repeat($._put_item),
      ';',
    )),

    infile_statement: $ => seq(
      kw($, 'infile'),
      choice(
        $.identifier,
        $.quoted_string,
        $.macro_variable_reference,
      ),
      repeat(choice($.proc_option, $.proc_option_flag)),
      ';',
    ),

    file_statement: $ => seq(
      kw($, 'file'),
      choice($.identifier, $.quoted_string, $.macro_variable_reference),
      repeat(choice($.proc_option, $.proc_option_flag)),
      ';',
    ),

    sum_statement: $ => prec(1, seq(
      field('target', $.identifier),
      '+',
      field('value', $.expression),
      ';',
    )),

    keep_statement: $ => seq(
      kw($, 'keep'),
      repeat1(choice($.var_range, $.prefix_list, $.macro_compound_name, $.identifier, $.name_literal, $.macro_variable_reference)),
      ';',
    ),

    drop_statement: $ => seq(
      kw($, 'drop'),
      repeat1(choice($.var_range, $.prefix_list, $.macro_compound_name, $.identifier, $.name_literal, $.macro_variable_reference)),
      ';',
    ),

    retain_statement: $ => seq(
      kw($, 'retain'),
      repeat1(seq(choice($.var_range, $.identifier, $.name_literal, $.macro_variable_reference), optional($.expression))),
      ';',
    ),

    length_statement: $ => seq(
      kw($, 'length'),
      repeat1(seq(
        field('name', choice($.var_range, $.prefix_list, $.macro_compound_name, $.identifier, $.name_literal, $.macro_variable_reference)),
        optional(choice(
          $.format_specifier,
          seq(optional('$'), $.number),
        )),
      )),
      ';',
    ),

    format_statement: $ => seq(
      kw($, 'format'),
      repeat1(choice($.var_range, $.prefix_list, $.format_specifier, $.number, $.identifier, $.name_literal, $.macro_variable_reference)),
      ';',
    ),

    informat_statement: $ => seq(
      kw($, 'informat'),
      repeat1(choice($.var_range, $.prefix_list, $.format_specifier, $.number, $.identifier, $.name_literal, $.macro_variable_reference)),
      ';',
    ),

    label_statement: $ => seq(
      kw($, 'label'),
      repeat1(seq(choice($.macro_compound_name, $.identifier, $.name_literal, $.macro_variable_reference), '=', $.quoted_string)),
      ';',
    ),

    attrib_statement: $ => seq(
      kw($, 'attrib'),
      repeat1(seq(
        repeat1(choice($.var_range, $.prefix_list, $.identifier, $.name_literal, $.macro_variable_reference)),
        repeat1(choice(
          seq(kw($, 'format'), '=', choice($.format_specifier, $.number, $.identifier)),
          seq(kw($, 'informat'), '=', choice($.format_specifier, $.number, $.identifier)),
          seq(kw($, 'label'), '=', $.quoted_string),
          seq(kw($, 'length'), '=', choice($.format_specifier, seq(optional('$'), $.number), $.identifier)),
          seq(kw($, 'transcode'), '=', $.identifier),
        )),
      )),
      ';',
    ),

    array_statement: $ => seq(
      kw($, 'array'),
      $.identifier,
      optional($._array_dims),
      $._array_vars,
      optional($._array_init),
      ';',
    ),

    _array_dims: $ => seq(
      choice('[', '{'),
      optional('-'),
      repeat1(choice($.number, $.macro_variable_reference, '*', seq(':', $.number), ',')),
      choice(']', '}'),
    ),

    _array_vars: $ => seq(
      optional(seq('$', optional($.number))),
      repeat1(choice(
        $.var_range,
        $.prefix_list,
        $.identifier,
        $.macro_variable_reference,
      )),
    ),

    _array_init: $ => seq(
      '(',
      repeat(choice(
        $.number,
        $.quoted_string,
        $.date_literal,
        $.time_literal,
        $.datetime_literal,
        $.hex_literal,
        $.missing_value,
        $.identifier,
        $.macro_variable_reference,
        '+', '-', '*', ',',
      )),
      ')',
    ),

    _hash_decl_tail: $ => seq(
      '(',
      repeat(seq(choice(
        seq($.identifier, ':', $.expression),
        $.quoted_string,
        $.identifier,
      ), optional(','))),
      ')',
      ';',
    ),

    hash_declaration_statement: $ => seq(
      choice(kw($, 'declare'), kw($, 'dcl')),
      choice(kw($, 'hash'), kw($, 'hiter'), kw($, 'javaobj')),
      field('name', $.identifier),
      $._hash_decl_tail,
    ),

    by_statement: $ => seq(
      kw($, 'by'),
      repeat1(seq(optional(kw($, 'descending')), choice($.identifier, $.name_literal, $.macro_variable_reference))),
      optional(kw($, 'notsorted')),
      ';',
    ),

    _of_var_list: $ => seq(
      kw($, 'of'),
      repeat1(choice($.var_range, $.prefix_list, $.macro_compound_name, $.identifier, $.macro_variable_reference)),
    ),

    _call_parens: $ => seq(
      '(',
      optional(sep1(',', choice($._of_var_list, $.expression))),
      ')',
      ';',
    ),

    call_statement: $ => seq(
      kw($, 'call'),
      field('name', $.identifier),
      $._call_parens,
    ),

    _return_tail: $ => seq(
      optional(choice(
        seq('(', $.expression, ')'),
        $.identifier,
      )),
      ';',
    ),

    return_statement: $ => prec(2, seq(kw($, 'return'), $._return_tail)),

    goto_statement: $ => seq(kw($, 'goto'), $.identifier, ';'),

    _select_tail: $ => seq(
      optional(seq('(', $.expression, ')')),
      ';',
      repeat(choice($.when_clause, $.otherwise_clause)),
      kw($, 'end'),
      ';',
    ),

    select_statement: $ => prec(2, seq(kw($, 'select'), $._select_tail)),

    _select_body_stmt: $ => choice(
      $._subblock_statement,
      $.output_statement,
      $.delete_statement,
      $.goto_statement,
      $.link_statement,
      $.abort_statement,
      $.stop_statement,
      $.sum_statement,
      $.null_statement,
    ),

    when_clause: $ => seq(
      kw($, 'when'),
      '(',
      sep1(',', $.expression),
      ')',
      $._select_body_stmt,
    ),

    otherwise_clause: $ => seq(
      kw($, 'otherwise'),
      $._select_body_stmt,
    ),

    cards_statement: $ => seq(
      choice(kw($, 'cards'), kw($, 'datalines'), kw($, 'lines')),
      ';',
      $._cards_block,
    ),

    cards4_statement: $ => seq(
      choice(kw($, 'cards4'), kw($, 'datalines4'), kw($, 'lines4')),
      ';',
      $._cards4_block,
    ),

    ods_destination: $ => choice($.dotted_identifier, $.identifier),

    ods_option_key: $ => prec(1, $.identifier),

    _ods_option_val: $ => choice(
      $.dotted_identifier,
      $.identifier,
      $.quoted_string,
      $.macro_variable_reference,
      $.number,
      $.format_specifier,
      seq('(', repeat($._ods_item), ')'),
      seq('[', repeat($._ods_item), ']'),
      seq('{', repeat($._ods_item), '}'),
    ),

    ods_option: $ => prec(1, seq(
      field('key', $.ods_option_key),
      '=',
      $._ods_option_val,
    )),

    _ods_item: $ => choice(
      $.ods_option,
      $.dotted_identifier,
      $.identifier,
      $.quoted_string,
      $.macro_variable_reference,
      $.number,
      $.format_specifier,
      seq('(', repeat($._ods_item), ')'),
      seq('[', repeat($._ods_item), ']'),
      seq('{', repeat($._ods_item), '}'),
      '/', '=', ',', '.', '*', '-', '+',
    ),

    ods_statement: $ => seq(
      kw($, 'ods'),
      field('destination', $.ods_destination),
      repeat($._ods_item),
      ';',
    ),

    _format_endpoint: $ => choice(
      seq('-', $.number),
      $.number,
      $.quoted_string,
      $.identifier,
      $.macro_variable_reference,
    ),

    _format_value_entry: $ => seq(
      choice(
        seq(
          $._format_endpoint,
          choice('<-', '-'),
          optional('<'),
          $._format_endpoint,
        ),
        sep1(',', $._format_endpoint),
      ),
      '=',
      choice($.quoted_string, seq(optional('-'), $.number), $.missing_value, $.identifier, $.macro_variable_reference),
      optional(seq('(', repeat1(choice($.identifier, $.quoted_string, $.number, '=')), ')')),
    ),

    _format_macro_do: $ => seq(
      kw($, '%do'),
      $._macro_do_header,
      repeat(choice(
        alias($._inline_macro_stmt, $.macro_statement),
        $._format_value_entry,
      )),
      kw($, '%end'),
      ';',
    ),

    format_value_statement: $ => seq(
      choice(kw($, 'value'), kw($, 'invalue'), kw($, 'picture')),
      optional('$'),
      $.identifier,
      optional(seq('(', repeat1($.identifier), ')')),
      repeat1(choice(
        alias($._inline_macro_stmt, $.macro_statement),
        alias($._format_macro_do, $.macro_do_block),
        $._format_value_entry,
      )),
      ';',
    ),

    document_path: $ => /\\[a-zA-Z0-9_#\\.-]+/,

    // Generic fallback for unrecognized statements (never starts with step/block terminators).
    bare_statement: $ => prec.dynamic(-10, prec(-2, seq(
      choice($.identifier, $.name_literal),
      repeat(choice($.identifier, $.quoted_string, $.macro_variable_reference, $.number, $.format_specifier, $.document_path, '(', ')', '[', ']', '{', '}', '=', ',', '.', '/', ':')),
      ';',
    ))),

    _proc_bare_statement: $ => prec.dynamic(-10, prec(-2, seq(
      choice($.identifier, $.name_literal),
      repeat(choice($.dotted_identifier, $.identifier, $.name_literal, $.quoted_string, $.macro_variable_reference, $.number, $.format_specifier, $.document_path, '(', ')', '[', ']', '{', '}', '=', ',', '.', '/', ':', '+', '-', '*', '>=', '<=', '<>', '<', '>', '^=', '~=', '~')),
      ';',
    ))),

    // ========================================================================
    // PROC SQL sub-language rules
    // ========================================================================

    _sql_set_op: $ => seq(
      choice(
        kw($, 'union'),
        kw($, 'intersect'),
        kw($, 'except'),
        seq(kw($, 'outer'), kw($, 'union')),
      ),
      optional(kw($, 'all')),
      optional(kw($, 'corr')),
    ),

    _sql_query_expr: $ => seq(
      $._sql_select_query,
      repeat(seq($._sql_set_op, $._sql_select_query)),
    ),

    sql_select_statement: $ => seq(
      $._sql_query_expr,
      ';',
    ),

    _sql_clause_macro_body: $ => choice(
      repeat1($.sql_join_clause),
      $.sql_where_clause,
      $.sql_group_by_clause,
      $.sql_having_clause,
      $.sql_order_by_clause,
    ),

    _sql_clause_macro_if_branch: $ => choice(
      seq(kw($, '%do'), ';', $._sql_clause_macro_body, kw($, '%end'), ';'),
      seq($._sql_clause_macro_body, ';'),
    ),

    _sql_clause_macro_if: $ => prec.right(seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._sql_clause_macro_if_branch,
      optional(seq(
        kw($, '%else'),
        choice(alias($._sql_clause_macro_if, $.macro_if_statement), $._sql_clause_macro_if_branch),
      )),
    )),

    _sql_select_query: $ => seq(
      kw($, 'select'),
      optional(kw($, 'distinct')),
      $.sql_select_list,
      optional($.sql_into_clause),
      optional($.sql_from_clause),
      repeat(choice($.sql_join_clause, alias($._sql_clause_macro_if, $.macro_if_statement))),
      optional($.sql_where_clause),
      optional($.sql_group_by_clause),
      optional($.sql_having_clause),
      optional($.sql_order_by_clause),
    ),

    sql_into_clause: $ => seq(
      kw($, 'into'),
      sep1(',', seq(
        ':', choice($.macro_compound_name, $.macro_variable_reference, $.identifier),
        optional(seq('-', ':', choice($.macro_compound_name, $.macro_variable_reference, $.identifier))),
        optional(kw($, 'trimmed')),
        optional(seq(kw($, 'separated'), kw($, 'by'), $.quoted_string)),
      )),
    ),

    _sql_select_entry: $ => seq(
      $.sql_select_item,
      optional(seq(kw($, 'as'), $.identifier)),
      repeat(seq($.identifier, '=', choice($.format_specifier, $.expression))),
    ),

    _sql_select_macro_if_branch: $ => choice(
      seq(kw($, '%do'), ';', optional(','), sep1(',', $._sql_select_entry), optional(','), kw($, '%end'), ';'),
      seq(optional(','), sep1(',', $._sql_select_entry), optional(','), ';'),
    ),

    _sql_select_macro_if: $ => prec.right(seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._sql_select_macro_if_branch,
      optional(seq(
        kw($, '%else'),
        choice(alias($._sql_select_macro_if, $.macro_if_statement), $._sql_select_macro_if_branch),
      )),
    )),

    _sql_select_macro_elem: $ => seq(
      alias($._sql_select_macro_if, $.macro_if_statement),
      optional(seq(kw($, 'as'), $.identifier)),
      repeat(seq($.identifier, '=', choice($.format_specifier, $.expression))),
    ),

    _sql_select_list_tail: $ => choice(
      seq($._sql_select_entry, optional(seq(',', $._sql_select_list_tail))),
      seq($._sql_select_macro_elem, optional(seq(optional(','), $._sql_select_list_tail))),
    ),

    sql_select_list: $ => $._sql_select_list_tail,

    sql_select_item: $ => choice(
      $.sql_qualified_column,
      $.sql_expression,
    ),

    sql_from_clause: $ => seq(
      kw($, 'from'),
      sep1(',', $.sql_table_ref),
    ),

    sql_where_clause: $ => seq(
      kw($, 'where'),
      $.sql_expression,
      repeat($.macro_variable_reference),
    ),

    sql_group_by_clause: $ => seq(
      kw($, 'group'),
      kw($, 'by'),
      sep1(',', seq(optional(kw($, 'calculated')), $.expression)),
    ),

    sql_having_clause: $ => seq(
      kw($, 'having'),
      $.sql_expression,
    ),

    sql_order_by_clause: $ => seq(
      kw($, 'order'),
      kw($, 'by'),
      sep1(',', seq(optional(kw($, 'calculated')), $.expression, optional(choice(kw($, 'asc'), kw($, 'desc'))))),
    ),

    _sql_on_macro_if_branch: $ => choice(
      seq(kw($, '%do'), ';', choice(seq(choice(kw($, 'and'), kw($, 'or')), optional($.expression)), $.expression), kw($, '%end'), ';'),
      seq(choice(seq(choice(kw($, 'and'), kw($, 'or')), optional($.expression)), $.expression), ';'),
    ),

    _sql_on_macro_if: $ => prec.right(seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._sql_on_macro_if_branch,
      optional(seq(
        kw($, '%else'),
        choice(alias($._sql_on_macro_if, $.macro_if_statement), $._sql_on_macro_if_branch),
      )),
    )),

    _sql_on_macro_do: $ => seq(
      kw($, '%do'),
      $._macro_do_header,
      repeat1(choice(
        alias($._sql_on_macro_if, $.macro_if_statement),
        alias($._inline_macro_stmt, $.macro_statement),
        $.expression,
      )),
      kw($, '%end'),
      ';',
    ),

    sql_join_clause: $ => seq(
      choice(
        seq(optional(kw($, 'natural')), kw($, 'inner'), kw($, 'join')),
        seq(optional(kw($, 'natural')), kw($, 'left'), optional(kw($, 'outer')), kw($, 'join')),
        seq(optional(kw($, 'natural')), kw($, 'right'), optional(kw($, 'outer')), kw($, 'join')),
        seq(optional(kw($, 'natural')), kw($, 'full'), optional(kw($, 'outer')), kw($, 'join')),
        seq(kw($, 'cross'), kw($, 'join')),
        seq(optional(kw($, 'natural')), kw($, 'join')),
      ),
      $.sql_table_ref,
      optional(seq(kw($, 'on'), choice($.expression, alias($._sql_on_macro_do, $.macro_do_block)))),
    ),

    sql_table_ref: $ => choice(
      seq(
        alias($._kw_connection, 'connection'),
        kw($, 'to'),
        $.identifier,
        '(',
        repeat($._proc_stmt_atom),
        ')',
        optional(choice(
          seq(kw($, 'as'), $.identifier),
          $.identifier,
        )),
      ),
      seq(
        $._data_atom,
        optional(seq('.', $._data_atom)),
        repeat($.data_set_option),
        optional(choice(
          seq(kw($, 'as'), $.identifier),
          $.identifier,
        )),
      ),
      seq(
        '(',
        $._sql_query_expr,
        ')',
        optional(choice(
          seq(kw($, 'as'), $.identifier),
          $.identifier,
        )),
      ),
    ),

    _sql_create_macro_if_setop: $ => seq(
      kw($, '%if'),
      $.macro_expression,
      kw($, '%then'),
      $._sql_set_op,
      ';',
    ),

    _sql_create_macro_do: $ => seq(
      kw($, '%do'),
      choice(
        seq(kw($, '%while'), '(', $.macro_expression, ')', ';'),
        seq(kw($, '%until'), '(', $.macro_expression, ')', ';'),
        seq($.identifier, '=', $.macro_expression, kw($, '%to'), $.macro_expression, optional(seq(kw($, '%by'), $.macro_expression)), ';'),
        ';',
      ),
      repeat1(choice(
        $._sql_select_query,
        $.macro_let_statement,
        $.macro_local_statement,
        alias($._sql_create_macro_if_setop, $.macro_if_statement),
      )),
      kw($, '%end'),
      ';',
    ),

    _sql_table_name: $ => prec.right(seq($._data_atom, optional(seq('.', $._data_atom)))),

    _sql_set_list: $ => sep1(',', seq($.identifier, '=', $.expression)),

    _sql_values_clause: $ => seq(
      kw($, 'values'),
      repeat1(seq('(', optional(sep1(',', $.expression)), ')')),
    ),

    _sql_col_defs: $ => seq(
      '(',
      repeat(seq(
        $.identifier,
        optional($.identifier),
        optional(seq('(', repeat(choice($.identifier, $.number, ',')), ')')),
        repeat(seq($.identifier, '=', choice($.format_specifier, $.expression))),
        optional(','),
      )),
      ')',
    ),

    sql_create_table: $ => seq(
      kw($, 'create'),
      choice(
        seq(
          kw($, 'table'),
          $._sql_table_name,
          choice(
            seq(alias($._kw_like, 'like'), $._sql_table_name),
            seq(
              kw($, 'as'),
              choice(
                $._sql_query_expr,
                seq(
                  choice(alias($._sql_create_macro_do, $.macro_do_block), $.macro_let_statement),
                  repeat(choice(
                    $._sql_select_query,
                    alias($._sql_create_macro_do, $.macro_do_block),
                    $.macro_let_statement,
                  )),
                ),
              ),
            ),
            $._sql_col_defs,
          ),
        ),
        seq(
          choice(kw($, 'data'), seq(optional(kw($, 'unique')), kw($, 'index'))),
          repeat1(choice($.identifier, $.macro_variable_reference, $.quoted_string, $.number, '=', ',', '.', '[', ']', '{', '}', '(', ')', ':')),
        ),
      ),
      ';',
    ),

    sql_create_view: $ => seq(
      kw($, 'create'),
      kw($, 'view'),
      $._sql_table_name,
      kw($, 'as'),
      $._sql_query_expr,
      ';',
    ),

    sql_drop_statement: $ => seq(
      kw($, 'drop'),
      choice(kw($, 'table'), kw($, 'view'), kw($, 'index')),
      sep1(',', $._sql_table_name),
      optional(seq(kw($, 'from'), $._sql_table_name)),
      ';',
    ),

    sql_insert_into: $ => seq(
      kw($, 'insert'),
      kw($, 'into'),
      $._sql_table_name,
      optional(seq('(', sep1(',', $.identifier), ')')),
      choice(
        $._sql_values_clause,
        seq(kw($, 'set'), $._sql_set_list),
        $._sql_query_expr,
      ),
      ';',
    ),

    sql_delete_statement: $ => seq(
      kw($, 'delete'),
      kw($, 'from'),
      $._sql_table_name,
      optional(seq(kw($, 'as'), $.identifier)),
      optional($.sql_where_clause),
      ';',
    ),

    sql_update_statement: $ => seq(
      kw($, 'update'),
      $._sql_table_name,
      optional(seq(kw($, 'as'), $.identifier)),
      kw($, 'set'),
      $._sql_set_list,
      optional($.sql_where_clause),
      ';',
    ),

    sql_alter_table: $ => seq(
      kw($, 'alter'),
      kw($, 'table'),
      $._sql_table_name,
      repeat1(choice($.identifier, $.quoted_string, $.number, '(', ')', ',', '=', '.')),
      ';',
    ),

    sql_describe_statement: $ => seq(
      kw($, 'describe'),
      choice(
        seq(choice(kw($, 'table'), kw($, 'view')), sep1(',', $._sql_table_name)),
        repeat1(choice($.dotted_identifier, $.identifier)),
      ),
      ';',
    ),

    sql_connect_statement: $ => seq(
      kw($, 'connect'),
      kw($, 'to'),
      $.identifier,
      optional(seq(kw($, 'as'), $.identifier)),
      optional(seq('(', repeat(choice($.quoted_string, $.identifier, $.number, '=')), ')')),
      ';',
    ),

    sql_disconnect: $ => seq(
      kw($, 'disconnect'),
      optional(kw($, 'from')),
      $.identifier,
      ';',
    ),

    sql_reset: $ => seq(
      kw($, 'reset'),
      repeat(choice($.identifier, $.quoted_string, $.number, '=')),
      ';',
    ),

    sql_validate: $ => seq(
      kw($, 'validate'),
      $._sql_query_expr,
      ';',
    ),

    sql_qualified_star: $ => prec(1, seq(
      choice($.identifier, $.macro_variable_reference, $.dotted_identifier),
      token.immediate(/\.\*/),
    )),

    sql_qualified_column: $ => seq(
      field('base', choice($.identifier, $.macro_variable_reference, $.dotted_identifier)),
      field('member', token.immediate(seq('.', /[a-zA-Z_][a-zA-Z0-9_]*/))),
    ),

    sql_expression: $ => choice(
      $.sql_qualified_star,
      $.expression,
      '*',
    ),

    sql_exists_expression: $ => seq(kw($, 'exists'), '(', $._sql_query_expr, ')'),

    sql_case_expression: $ => seq(
      kw($, 'case'),
      optional($.expression),
      repeat1(seq(
        kw($, 'when'),
        $.sql_expression,
        kw($, 'then'),
        $.sql_expression,
      )),
      optional(seq(kw($, 'else'), $.sql_expression)),
      kw($, 'end'),
    ),

    // ========================================================================
    // Consolidated PROC statements
    // ========================================================================

    _subblock_statement: $ => choice(
      $.assignment_statement,
      $.if_statement,
      $.do_block,
      $.select_statement,
      $.call_statement,
      $.return_statement,
      $.leave_statement,
      $.continue_statement,
      $.length_statement,
      $.array_statement,
      $.format_statement,
      $.put_statement,
      $.hash_declaration_statement,
      $.report_line_statement,
      $.expression_statement,
      alias($._simple_macro_statement, $.macro_statement),
      $.line_comment,
      $.bare_statement,
    ),

    proc_select_statement: $ => seq(
      kw($, 'select'),
      $.identifier,
      repeat1($.identifier),
      ';',
    ),

    // Consolidated PROC statements (proc_statement_keyword declared before identifier)

    _proc_stmt_atom: $ => choice(
      $.var_range,
      $.prefix_list,
      $.format_specifier,
      $.catalog_path,
      $.dotted_identifier,
      $.macro_compound_name,
      $.macro_variable_reference,
      $.macro_function_call,
      $.macro_quoting_function,
      $.identifier,
      $.name_literal,
      $.document_path,
      $.quoted_string,
      $.date_literal,
      $.time_literal,
      $.datetime_literal,
      $.hex_literal,
      $.number,
      $.missing_value,
      alias(choice(
        $._kw_to, $._kw_by, $._kw_all, $._kw_in, $._kw_as, $._kw_on, $._kw_of,
        $._kw_not, $._kw_and, $._kw_or, $._kw_is, $._kw_descending, $._kw_notsorted,
        $._kw_missing, $._kw_null, $._kw_asc, $._kw_desc,
        $._kw_data, $._kw_out, $._kw_order, $._kw_group, $._kw_table,
        $._kw_label, $._kw_format, $._kw_informat, $._kw_length, $._kw_where,
        $._kw_keep, $._kw_drop, $._kw_rename, $._kw_select, $._kw_left, $._kw_right,
        $._kw_before, $._kw_after, $._kw_display, $._kw_analysis, $._kw_across,
        $._kw_computed, $._kw_style, $._kw_line, $._kw_index, $._kw_value,
        $._kw_file, $._kw_infile, $._kw_options, $._kw_option, $._kw_when,
        $._kw_case, $._kw_layout,
      ), $.identifier),
      seq('(', repeat($._proc_stmt_atom), ')'),
      seq('[', repeat($._proc_stmt_atom), ']'),
      seq('{', repeat($._proc_stmt_atom), '}'),
      '=', '*', ',', '/', '+', '-', ':', '@', '#', '.', '>=', '<=', '<>', '<', '>', '^=', '~=', '~', '?', '`', '##', '//', '||', '!!', '**', '|', '^', '><',
    ),

    _proc_stmt_macro_if_branch: $ => choice(
      seq(kw($, '%do'), ';', repeat($._proc_stmt_atom), kw($, '%end'), ';'),
      seq(repeat1($._proc_stmt_atom), ';'),
    ),

    _proc_stmt_macro_if: $ => prec.right(seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._proc_stmt_macro_if_branch,
      optional(seq(
        kw($, '%else'),
        choice(alias($._proc_stmt_macro_if, $.macro_if_statement), $._proc_stmt_macro_if_branch),
      )),
    )),

    proc_statement: $ => choice(
      seq(
        field('keyword', choice(
          $.proc_statement_keyword,
          alias(choice($._kw_table, $._kw_order, $._kw_group, $._kw_option, $._kw_data, $._kw_out), $.proc_statement_keyword),
        )),
        repeat(choice($._proc_stmt_atom, alias($._proc_stmt_macro_if, $.macro_if_statement))),
        ';',
      ),
      seq(
        field('keyword', alias($._kw_label, $.proc_statement_keyword)),
        '=',
        repeat1(choice($._proc_stmt_atom, alias($._proc_stmt_macro_if, $.macro_if_statement))),
        ';',
      ),
    ),

    _class_slash_options: $ => seq('/', repeat1(choice(
      seq($.identifier, '=', '(', repeat1(choice($.identifier, $.number, $.quoted_string, $.macro_variable_reference, ',')), ')'),
      seq($.identifier, '=', choice($.identifier, $.dotted_identifier, $.number, $.quoted_string, $.macro_variable_reference, $.format_specifier)),
      $.identifier,
      $.macro_variable_reference,
    ))),

    proc_output_statement: $ => seq(
      kw($, 'output'),
      optional(prec(1, seq(kw($, 'out'), '=', $.data_reference))),
      repeat(choice(
        seq(
          $.identifier,
          '(',
          repeat1(choice($.var_range, $.prefix_list, $.identifier, $.macro_variable_reference)),
          ')',
          '=',
          repeat(choice($.identifier, $.macro_variable_reference)),
        ),
        seq($.identifier, '='),
        $.var_range,
        $.macro_compound_name,
        $.identifier,
        $.macro_variable_reference,
        $.number,
      )),
      optional($._class_slash_options),
      ';',
    ),

    model_option: $ => prec(1, seq(
      $.identifier, '=',
      $.identifier,
      '(', repeat1(choice(
        seq($.identifier, '=', choice($.identifier, $.number, $.quoted_string)),
        $.identifier,
        $.number,
      )), ')',
    )),

    _model_lhs_term: $ => seq(
      choice($.identifier, $.macro_variable_reference),
      optional(seq('(', choice(
        seq($.identifier, '=', choice($.quoted_string, $.identifier, $.number)),
        repeat1(choice($.number, $.quoted_string, $.identifier)),
      ), ')')),
    ),

    model_statement: $ => seq(
      kw($, 'model'),
      choice(
        seq($._model_lhs_term, choice('*', '/'), $._model_lhs_term),
        repeat1($._model_lhs_term),
      ),
      '=',
      repeat(choice($.identifier, $.macro_variable_reference, '*')),
      optional(seq('/', repeat1(choice(
        $.model_option,
        seq($.identifier, '=', $.expression),
        $.identifier,
        $.macro_variable_reference,
      )))),
      ';',
    ),

    // ========================================================================
    // PROC FREQ
    // ========================================================================

    _freq_table_term: $ => choice(
      seq('(', repeat1(choice($.identifier, $.macro_variable_reference, '*')), ')'),
      $.identifier,
      $.macro_variable_reference,
    ),

    freq_tables_statement: $ => seq(
      kw($, 'tables'),
      repeat1(seq(
        $._freq_table_term,
        repeat(seq('*', $._freq_table_term)),
      )),
      optional(seq('/', repeat1(choice(
        $.data_set_option,
        $.identifier,
        $.quoted_string,
        $.number,
        $.macro_variable_reference,
        '=', ',', '.',
      )))),
      ';',
    ),

    // ========================================================================
    // PROC REPORT
    // ========================================================================

    _report_col_item: $ => choice(
      $.macro_compound_name,
      $.identifier,
      alias(choice($._kw_all, $._kw_display, $._kw_analysis, $._kw_across, $._kw_order, $._kw_computed), $.identifier),
      $.quoted_string,
      $.macro_variable_reference,
      $.var_range,
      $.prefix_list,
      seq('(', repeat1($._report_col_item), ')'),
      ',',
      '*',
      '=',
    ),

    report_column_statement: $ => seq(
      choice(kw($, 'column'), kw($, 'columns')),
      repeat1($._report_col_item),
      ';',
    ),

    report_define_statement: $ => seq(
      kw($, 'define'),
      choice($.macro_compound_name, $.identifier, $.macro_variable_reference),
      '/',
      repeat1(choice(
        alias($._report_usage_keyword, $.report_usage_keyword),
        $._report_style_attr,
        seq(choice(alias($._report_usage_keyword, $.identifier), $.identifier), '=', choice($.format_specifier, $.expression)),
        $.identifier,
        $.quoted_string,
        $.number,
        seq('(', repeat(choice($.identifier, $.number, '=', ',', $.quoted_string)), ')'),
        seq('[', repeat(choice($.identifier, $.number, '=', ',', $.quoted_string)), ']'),
        seq('{', repeat(choice($.identifier, $.number, '=', ',', $.quoted_string)), '}'),
      )),
      ';',
    ),

    report_compute_statement: $ => seq(
      kw($, 'compute'),
      choice(
        seq(choice(kw($, 'before'), kw($, 'after')), optional($.identifier)),
        seq($.identifier, optional(choice(kw($, 'before'), kw($, 'after')))),
      ),
      optional(seq('/', repeat1(choice($.identifier, seq($.identifier, '=', $.number))))),
      ';',
      repeat(choice($._subblock_statement, $.null_statement)),
      kw($, 'endcomp'),
      ';',
    ),

    report_break_statement: $ => seq(
      kw($, 'break'),
      choice(kw($, 'before'), kw($, 'after')),
      $.identifier,
      '/',
      repeat1(choice($.identifier, $._report_style_attr)),
      ';',
    ),

    report_rbreak_statement: $ => seq(
      kw($, 'rbreak'),
      choice(kw($, 'before'), kw($, 'after')),
      '/',
      repeat1(choice($.identifier, $._report_style_attr)),
      ';',
    ),

    _style_attr_body: $ => repeat1(choice(
      $.identifier,
      alias($._kw_in, $.identifier),
      $.number,
      $.quoted_string,
      $.macro_variable_reference,
      '=', ',', '-', '/', '%',
    )),

    _report_style_attr: $ => prec(1, seq(
      kw($, 'style'),
      optional(seq('(', repeat(choice($.identifier, '=')), ')')),
      '=',
      choice(
        seq('{', optional($._style_attr_body), '}'),
        seq('[', optional($._style_attr_body), ']'),
        seq('(', optional($._style_attr_body), ')'),
      ),
    )),

    _report_usage_keyword: $ => prec(1, choice(
      kw($, 'display'),
      kw($, 'group'),
      kw($, 'analysis'),
      kw($, 'across'),
      kw($, 'order'),
      kw($, 'computed'),
    )),

    report_line_statement: $ => seq(
      kw($, 'line'),
      repeat1(choice(
        seq('@', $.number),
        $.quoted_string,
        $.format_specifier,
        $.identifier,
        $.number,
        $.macro_variable_reference,
      )),
      ';',
    ),

    // ========================================================================
    // PROC COPY / DATASETS / FCMP / GTL
    // ========================================================================

    copy_statement: $ => choice(
      prec.right(1, seq(kw($, 'copy'), kw($, 'out'), '=', $.identifier, ';', repeat(choice(
        seq(kw($, 'select'), repeat1($.identifier), ';'),
        seq(/[eE][xX][cC][lL][uU][dD][eE]/, repeat1($.identifier), ';'),
      )))),
      prec(-1, seq(kw($, 'copy'), repeat(choice(
        seq($.identifier, '=', choice($.dotted_identifier, $.identifier, $.macro_variable_reference, $.number)),
        $.dotted_identifier,
        $.identifier,
        $.macro_variable_reference,
      )), ';')),
    ),

    _datasets_modify_substmt: $ => choice(
      seq(kw($, 'label'), $.identifier, '=', $.quoted_string, ';'),
      seq(kw($, 'rename'), $.identifier, '=', $.identifier, ';'),
      seq(kw($, 'format'), repeat1(choice($.format_specifier, $.identifier)), ';'),
      seq(kw($, 'index'), repeat1(choice($.identifier, seq($.identifier, '=', $.identifier))), ';'),
    ),

    datasets_modify_statement: $ => prec.right(seq(
      kw($, 'modify'),
      $.identifier,
      ';',
      repeat($._datasets_modify_substmt),
    )),

    _fcmp_body: $ => repeat1(choice(
      $.fcmp_outargs_statement,
      $._subblock_statement,
      $.null_statement,
    )),

    _fcmp_params: $ => seq('(', repeat(choice(
      seq($.identifier, optional(seq('[', repeat(choice('*', $.number, ',')), ']'))),
      ',',
      $.macro_variable_reference,
    )), ')'),

    _fcmp_rest: $ => seq(
      optional(seq('$', $.number)),
      ';',
      optional($._fcmp_body),
      kw($, 'endsub'),
      ';',
    ),

    fcmp_function_block: $ => seq(
      kw($, 'function'),
      field('name', $.identifier),
      field('params', optional($._fcmp_params)),
      $._fcmp_rest,
    ),

    fcmp_subroutine_block: $ => seq(
      kw($, 'subroutine'),
      field('name', $.identifier),
      field('params', optional($._fcmp_params)),
      $._fcmp_rest,
    ),

    fcmp_outargs_statement: $ => seq(kw($, 'outargs'), sep1(',', $.identifier), ';'),

    gtl_begingraph_block: $ => seq(
      kw($, 'begingraph'),
      repeat($._proc_stmt_atom),
      ';',
      repeat($._gtl_item),
      kw($, 'endgraph'),
      ';',
    ),

    gtl_layout_block: $ => seq(
      kw($, 'layout'),
      repeat($._proc_stmt_atom),
      ';',
      repeat($._gtl_item),
      kw($, 'endlayout'),
      ';',
    ),

    gtl_attrmap_block: $ => seq(
      alias($._kw_gtl_attr_begin, $.gtl_block_keyword),
      repeat($._proc_stmt_atom),
      ';',
      repeat($._gtl_item),
      alias($._kw_gtl_attr_end, $.gtl_end_keyword),
      ';',
    ),

    gtl_container_block: $ => seq(
      alias($._kw_gtl_begin, $.gtl_block_keyword),
      repeat($._proc_stmt_atom),
      ';',
      repeat($._gtl_item),
      alias($._kw_gtl_end, $.gtl_end_keyword),
      ';',
    ),

    _gtl_item: $ => choice(
      $.gtl_begingraph_block,
      $.gtl_layout_block,
      $.gtl_attrmap_block,
      $.gtl_container_block,
      $.proc_statement,
      alias($._inline_macro_stmt, $.macro_statement),
      $.line_comment,
      alias($._proc_bare_statement, $.bare_statement),
    ),

    gtl_define_block: $ => prec(1, seq(
      kw($, 'define'),
      kw($, 'statgraph'),
      field('name', choice($.dotted_identifier, $.identifier)),
      ';',
      repeat($._gtl_item),
      kw($, 'end'),
      ';',
    )),

    _template_nested_define: $ => prec(1, seq(
      kw($, 'define'),
      field('name', $.identifier),
      ';',
      repeat(choice(
        $.proc_statement,
        $.line_comment,
        alias($._proc_bare_statement, $.bare_statement),
      )),
      kw($, 'end'),
      ';',
    )),

    template_define_block: $ => prec(1, seq(
      kw($, 'define'),
      field('kind', choice(
        kw($, 'style'),
        kw($, 'tagset'),
        kw($, 'event'),
        kw($, 'table'),
        kw($, 'column'),
        kw($, 'header'),
        kw($, 'footer'),
        kw($, 'crosstabs'),
      )),
      field('name', choice($.dotted_identifier, $.identifier)),
      optional(seq('/', repeat($._proc_stmt_atom))),
      ';',
      repeat(choice(
        $.template_define_block,
        $.gtl_define_block,
        alias($._template_nested_define, $.template_define_block),
        alias(seq(kw($, 'style'), repeat($._proc_stmt_atom), ';'), $.proc_statement),
        alias(seq(kw($, 'column'), repeat($._proc_stmt_atom), ';'), $.proc_statement),
        $.proc_statement,
        $.format_statement,
        $.label_statement,
        alias($._inline_macro_stmt, $.macro_statement),
        $.line_comment,
        alias($._proc_bare_statement, $.bare_statement),
      )),
      kw($, 'end'),
      ';',
    )),

    // ========================================================================
    // Expressions & literals
    // ========================================================================

    new_expression: $ => prec(2, seq(
      kw($, '_new_'),
      choice(kw($, 'hash'), kw($, 'hiter'), kw($, 'javaobj'), $.dotted_identifier, $.identifier),
      '(',
      optional(sep1(',', $._method_arg)),
      ')',
    )),

    _macro_user_func_call: $ => prec(-1, seq(
      field('name', alias($.macro_call_name, $.macro_function_name)),
      '(',
      optional($._macro_call_arg_list),
      ')',
    )),

    calculated_expression: $ => prec(7, seq(kw($, 'calculated'), $.identifier)),

    expression: $ => choice(
      $.binary_expression,
      $.unary_expression,
      $.parenthesized_expression,
      $.sql_case_expression,
      $.sql_exists_expression,
      $.function_call,
      $.method_call,
      $.macro_function_call,
      alias($._macro_user_func_call, $.macro_function_call),
      $.calculated_expression,
      $.macro_compound_name,
      $.macro_variable_reference,
      $.macro_quoting_function,
      $.array_element,
      $.dotted_identifier,
      $.identifier,
      $.date_literal,
      $.time_literal,
      $.datetime_literal,
      $.hex_literal,
      $.name_literal,
      $.quoted_string,
      $.missing_value,
      $.number,
    ),

    _in_list_items: $ => repeat1(seq(
      $.expression,
      optional(seq(':', $.expression)),
      optional(','),
    )),

    _in_list_macro_if_branch: $ => choice(
      seq(kw($, '%do'), ';', optional($._in_list_items), kw($, '%end'), ';'),
      seq($._in_list_items, ';'),
    ),

    _in_list_macro_if: $ => prec.right(seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._in_list_macro_if_branch,
      optional(seq(
        kw($, '%else'),
        choice(alias($._in_list_macro_if, $.macro_if_statement), $._in_list_macro_if_branch),
      )),
    )),

    in_list: $ => seq(
      '(',
      choice(
        $._sql_query_expr,
        repeat1(choice(
          alias($._in_list_macro_if, $.macro_if_statement),
          seq(
            $.expression,
            optional(seq(':', $.expression)),
            optional(','),
          ),
        )),
      ),
      ')',
    ),

    iml_matrix_literal: $ => prec(-1, seq(
      '{',
      repeat(choice($.expression, ',')),
      '}',
    )),

    array_element: $ => prec(1, seq(
      field('array', $.identifier),
      choice('[', '{'),
      field('index', $.expression),
      repeat(seq(',', $.expression)),
      choice(']', '}'),
    )),

    dotted_identifier: $ => prec(3, seq(
      field('base', choice($.macro_compound_name, $.identifier, $.macro_variable_reference)),
      '.',
      field('member', choice($.macro_compound_name, $.macro_function_call, $.macro_quoting_function, $.identifier, $.name_literal, $.macro_variable_reference)),
    )),

    _expr_logic_cont: $ => seq(
      choice(kw($, 'and'), kw($, 'or')),
      $.expression,
    ),

    _expr_macro_if_branch: $ => choice(
      seq(kw($, '%do'), ';', $._expr_logic_cont, kw($, '%end'), ';'),
      seq($._expr_logic_cont, ';'),
    ),

    _expr_macro_if_cont: $ => prec.right(seq(
      kw($, '%if'),
      field('condition', $.macro_expression),
      kw($, '%then'),
      $._expr_macro_if_branch,
      optional(seq(
        kw($, '%else'),
        choice(alias($._expr_macro_if_cont, $.macro_if_statement), $._expr_macro_if_branch),
      )),
    )),

    binary_expression: $ => choice(
      // Concatenation and bar OR
      prec.left(2, seq(field('left', $.expression), field('operator', choice('||', '!!', '|')), field('right', $.expression))),
      // Addition, subtraction, and min/max operators (><, <>)
      prec.left(3, seq(field('left', $.expression), field('operator', choice('+', '-', '><', '<>')), field('right', $.expression))),
      // Multiplication / division
      prec.left(4, seq(field('left', $.expression), field('operator', choice('*', '/')), field('right', $.expression))),
      // Exponentiation
      prec.left(5, seq(field('left', $.expression), field('operator', '**'), field('right', $.expression))),
      // Comparison operators (symbolic, colon-prefix, and word forms)
      prec.left(1, seq(field('left', $.expression), field('operator', choice(
        '=',
        alias(choice($._comp_sym_op, '?', '=*'), $.comparison_operator),
        alias($._comp_word_op, $.comparison_operator),
        alias($._kw_like, $.comparison_operator),
      )), field('right', $.expression))),
      // IN / NOT IN with value list or expression
      prec.left(1, seq(
        field('left', $.expression),
        optional(kw($, 'not')),
        field('operator', kw($, 'in')),
        optional(':'),
        choice($.in_list, field('right', $.expression)),
      )),
      // BETWEEN x AND y
      prec.left(1, seq(field('left', $.expression), optional(kw($, 'not')), kw($, 'between'), field('right', $.expression), kw($, 'and'), field('right', $.expression))),
      // IS [NOT] MISSING / NULL
      prec.left(1, seq(field('left', $.expression), kw($, 'is'), optional(kw($, 'not')), choice(kw($, 'missing'), kw($, 'null')))),
      // Logical AND / OR
      prec.left(1, seq(field('left', $.expression), field('operator', choice(kw($, 'and'), kw($, 'or'))), field('right', $.expression))),
      // Inline conditional logical continuation (%if ... %then and/or ...;)
      prec.left(1, seq(field('left', $.expression), alias($._expr_macro_if_cont, $.macro_if_statement))),
    ),

    unary_expression: $ => prec(6, seq(
      field('operator', choice('-', '+', kw($, 'not'), '^', '~')),
      field('operand', $.expression),
    )),

    parenthesized_expression: $ => seq('(', choice($.expression, $._sql_query_expr), ')'),

    _func_parens: $ => seq(
      '(',
      optional(sep1(',', seq(
        optional(kw($, 'distinct')),
        choice(
          $._of_var_list,
          $.expression,
          seq(optional(choice('??', '?')), $.format_specifier),
          seq(choice('??', '?'), choice($.macro_variable_reference, $.macro_compound_name, $.identifier)),
          '*',
        ),
      ))),
      ')',
    ),

    function_call: $ => prec(1, seq(
      field('name', $.identifier),
      $._func_parens,
    )),

    _method_arg: $ => choice(
      seq(choice($.identifier, alias($._kw_all, $.identifier)), ':', $.expression),
      $.expression,
      '*',
    ),

    _method_parens: $ => seq(
      '(',
      optional(sep1(',', $._method_arg)),
      ')',
    ),

    method_call: $ => prec(2, seq(
      field('object', $.identifier),
      '.',
      field('method', $.identifier),
      $._method_parens,
    )),

    macro_variable_reference: $ => seq(
      repeat1('&'),
      field('name', $.identifier),
      optional(token.immediate('.')),
    ),

    number: $ => /(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?/,

    // ========================================================================
    // Global statements
    // ========================================================================

    global_statement: $ => choice(
      $.libname_statement,
      $.filename_statement,
      $.include_statement,
      $.options_statement,
      $.title_statement,
      $.footnote_statement,
      $.ods_statement,
      $.dm_statement,
      $.cas_statement,
      $.caslib_statement,
      $.signon_statement,
      $.signoff_statement,
      $.rsubmit_block,
      $.goptions_statement,
      $.axis_statement,
      $.legend_statement,
      $.pattern_statement,
      $.symbol_statement,
      $.note_statement,
      $.misc_global_statement,
      $.x_statement,
    ),

    misc_global_statement: $ => prec(2, seq(
      field('keyword', alias($._kw_misc_global, $.global_statement_keyword)),
      repeat($._proc_stmt_atom),
      ';',
    )),

    cas_statement: $ => prec(2, seq(kw($, 'cas'), repeat($._proc_stmt_atom), ';')),
    caslib_statement: $ => prec(2, seq(kw($, 'caslib'), repeat($._proc_stmt_atom), ';')),
    signon_statement: $ => prec(2, seq(kw($, 'signon'), repeat($._proc_stmt_atom), ';')),
    signoff_statement: $ => prec(2, seq(kw($, 'signoff'), repeat($._proc_stmt_atom), ';')),

    rsubmit_block: $ => prec(2, seq(
      kw($, 'rsubmit'),
      repeat($._proc_stmt_atom),
      ';',
      repeat($._top_level_item),
      kw($, 'endrsubmit'),
      ';',
    )),

    libname_statement: $ => seq(
      kw($, 'libname'),
      field('name', $.identifier),
      repeat(choice(
        seq($.identifier, '=', choice($.identifier, $.number, $.quoted_string, $.macro_variable_reference)),
        $.identifier,
        $.quoted_string,
        $.macro_variable_reference,
      )),
      ';',
    ),

    filename_statement: $ => seq(
      kw($, 'filename'),
      field('name', $.identifier),
      repeat(choice(
        seq($.identifier, '=', choice($.identifier, $.number, $.quoted_string, $.macro_variable_reference)),
        $.identifier,
        $.quoted_string,
        $.macro_variable_reference,
      )),
      ';',
    ),

    _include_opts: $ => seq('/', repeat1(choice(seq($.identifier, '=', choice($.identifier, $.quoted_string, $.number)), $.identifier))),

    include_statement: $ => seq(
      kw($, '%include'),
      repeat1(choice(
        seq($.identifier, '(', sep1(',', choice($.identifier, $.macro_variable_reference)), ')'),
        $.quoted_string,
        $.identifier,
        $.macro_variable_reference,
      )),
      optional($._include_opts),
      ';',
    ),

    _option_atom: $ => choice(
      $.quoted_string,
      $.macro_variable_reference,
      $.macro_function_call,
      $.macro_quoting_function,
      $.format_specifier,
      $.dotted_identifier,
      $.identifier,
      $.number,
      $.missing_value,
      seq('(', repeat($._option_atom), ')'),
    ),

    options_statement: $ => seq(
      choice(kw($, 'options'), kw($, 'option')),
      repeat(choice(
        seq($.identifier, '=', $._option_atom),
        $._option_atom,
      )),
      ';',
    ),

    _title_body: $ => seq(
      repeat(choice(
        seq($.identifier, '=', $._option_atom),
        $._option_atom,
        '/',
        '#',
      )),
      ';',
    ),

    title_statement: $ => prec(2, seq(
      kw($, 'title'),
      $._title_body,
    )),

    footnote_statement: $ => prec(2, seq(
      kw($, 'footnote'),
      $._title_body,
    )),

    graph_option_key: $ => prec(1, $.identifier),

    _graph_option: $ => prec.right(1, seq(
      field('key', $.graph_option_key),
      '=',
      choice(
        seq(optional($.identifier), '(', repeat(choice($._option_atom, alias(choice($._kw_to, $._kw_by), $.identifier), '=', ',', '/', '-')), ')'),
        $.quoted_string,
        $.macro_variable_reference,
        $.macro_function_call,
        $.macro_quoting_function,
        $.format_specifier,
        $.dotted_identifier,
        $.identifier,
        $.number,
        $.missing_value,
      ),
    )),

    _graph_stmt_body: $ => seq(
      repeat(choice(
        $._graph_option,
        $._option_atom,
        '/',
        ',',
        '-',
      )),
      ';',
    ),

    goptions_statement: $ => prec(2, seq(kw($, 'goptions'), $._graph_stmt_body)),
    axis_statement: $ => prec(2, seq(kw($, 'axis'), $._graph_stmt_body)),
    legend_statement: $ => prec(2, seq(kw($, 'legend'), $._graph_stmt_body)),
    pattern_statement: $ => prec(2, seq(kw($, 'pattern'), $._graph_stmt_body)),
    symbol_statement: $ => prec(2, seq(kw($, 'symbol'), $._graph_stmt_body)),
    note_statement: $ => prec(2, seq(kw($, 'note'), $._graph_stmt_body)),

    x_statement: $ => token(prec(1, /[xX][ \t]+('([^']|'')*'|"([^"]|"")*")\s*;/)),

    // ========================================================================
    // Comments & Strings / Typed Literals
    // ========================================================================

    line_comment: $ => token(seq('*', /[^;]*/, ';')),
    macro_comment: $ => token(seq('%*', /[^;]*/, ';')),
    separator_comment: $ => token(/#+/),

    quoted_string: $ => choice(
      $.single_quoted_string,
      $.double_quoted_string,
    ),

    single_quoted_string: $ => token(seq("'", /([^']|'')*/, "'")),
    double_quoted_string: $ => token(seq('"', /([^"]|"")*/, '"')),

    name_literal: $ => token(prec(2, seq(
      choice(
        seq("'", /([^']|'')*/, "'"),
        seq('"', /([^"]|"")*/, '"'),
      ),
      /[nN]/,
    ))),

    date_literal: $ => token(prec(2, seq(
      choice(
        seq("'", /([^']|'')*/, "'"),
        seq('"', /([^"]|"")*/, '"'),
      ),
      /[dD]/,
    ))),

    time_literal: $ => token(prec(2, seq(
      choice(
        seq("'", /([^']|'')*/, "'"),
        seq('"', /([^"]|"")*/, '"'),
      ),
      /[tT]/,
    ))),

    datetime_literal: $ => token(prec(3, seq(
      choice(
        seq("'", /([^']|'')*/, "'"),
        seq('"', /([^"]|"")*/, '"'),
      ),
      /[dD][tT]/,
    ))),

    hex_literal: $ => token(prec(2, seq(
      choice(
        seq("'", /([^']|'')*/, "'"),
        seq('"', /([^"]|"")*/, '"'),
      ),
      /[xX]/,
    ))),

  },
});
