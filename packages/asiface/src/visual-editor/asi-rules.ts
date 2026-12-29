// Generated automatically by nearley, version 2.20.1
// http://github.com/Hardmath123/nearley
// Bypasses TS6133. Allow declared but unused functions.
// @ts-ignore
function id(d: any[]): any { return d[0]; }


function booleancondition(d: any[]) {
  return {op: d[1], leftCond: d[0], rightCond: d[2]};
}

function residue(d: any[]) {
  return {op: 'RESIDUE_MATCH', ref: d[0], pos: d[1], aas: d[2].join('')};
}

function residuenot(d: any[]) {
  return {op: 'RESIDUE_NOT', ref: d[1], pos: d[2], aas: d[3].join('')};
}

function residueinvert(d: any[]) {
  return {op: 'RESIDUE_INVERT', ref: d[0], pos: d[1], aas: d[3].join('')};
}


interface NearleyToken {
  value: any;
  [key: string]: any;
};

interface NearleyLexer {
  reset: (chunk: string, info: any) => void;
  next: () => NearleyToken | undefined;
  save: () => any;
  formatError: (token: never) => string;
  has: (tokenType: string) => boolean;
};

interface NearleyRule {
  name: string;
  symbols: NearleySymbol[];
  postprocess?: (d: any[], loc?: number, reject?: {}) => any;
};

type NearleySymbol = string | { literal: any } | { test: (token: any) => boolean };

interface Grammar {
  Lexer: NearleyLexer | undefined;
  ParserRules: NearleyRule[];
  ParserStart: string;
};

const grammar: Grammar = {
  Lexer: undefined,
  ParserRules: [
    {"name": "asi$subexpression$1", "symbols": ["booleancondition"], "postprocess": id},
    {"name": "asi$subexpression$1", "symbols": ["scorecondition"], "postprocess": id},
    {"name": "asi", "symbols": ["asi$subexpression$1"], "postprocess": id},
    {"name": "booleancondition$subexpression$1", "symbols": ["condition"], "postprocess": id},
    {"name": "booleancondition$subexpression$1", "symbols": ["booleancondition", "logicsymbol", "condition"], "postprocess": booleancondition},
    {"name": "booleancondition", "symbols": ["booleancondition$subexpression$1"], "postprocess": id},
    {"name": "condition", "symbols": ["l_par", "booleancondition", "r_par"], "postprocess": d => d[1]},
    {"name": "condition", "symbols": ["residue"], "postprocess": id},
    {"name": "condition", "symbols": ["excludestatement"], "postprocess": id},
    {"name": "condition", "symbols": ["selectstatement"], "postprocess": id},
    {"name": "logicsymbol", "symbols": ["and"], "postprocess": id},
    {"name": "logicsymbol", "symbols": ["or"], "postprocess": id},
    {"name": "residue$ebnf$1", "symbols": ["amino_acid"], "postprocess": id},
    {"name": "residue$ebnf$1", "symbols": [], "postprocess": () => null},
    {"name": "residue$ebnf$2", "symbols": ["amino_acid"]},
    {"name": "residue$ebnf$2", "symbols": ["residue$ebnf$2", "amino_acid"], "postprocess": (d) => d[0].concat([d[1]])},
    {"name": "residue", "symbols": ["residue$ebnf$1", "integer", "residue$ebnf$2"], "postprocess": residue},
    {"name": "residue$ebnf$3", "symbols": ["amino_acid"], "postprocess": id},
    {"name": "residue$ebnf$3", "symbols": [], "postprocess": () => null},
    {"name": "residue$ebnf$4", "symbols": ["amino_acid"]},
    {"name": "residue$ebnf$4", "symbols": ["residue$ebnf$4", "amino_acid"], "postprocess": (d) => d[0].concat([d[1]])},
    {"name": "residue", "symbols": ["not", "residue$ebnf$3", "integer", "residue$ebnf$4"], "postprocess": residuenot},
    {"name": "residue$ebnf$5", "symbols": ["amino_acid"], "postprocess": id},
    {"name": "residue$ebnf$5", "symbols": [], "postprocess": () => null},
    {"name": "residue$ebnf$6", "symbols": ["amino_acid"]},
    {"name": "residue$ebnf$6", "symbols": ["residue$ebnf$6", "amino_acid"], "postprocess": (d) => d[0].concat([d[1]])},
    {"name": "residue", "symbols": ["residue$ebnf$5", "integer", "l_par", "not", "residue$ebnf$6", "r_par"], "postprocess": residueinvert},
    {"name": "excludestatement", "symbols": ["exclude", "residue"], "postprocess": d => ({op: d[0], cond: d[1]})},
    {"name": "selectstatement", "symbols": ["select", "selectstatement2"], "postprocess": d => ({op: d[0], ...d[1]})},
    {"name": "selectstatement2", "symbols": ["exactly", "integer", "from", "l_par", "selectlist", "r_par"], "postprocess": d => ({cond: {op: d[0], num: d[1]}, from: d[4]})},
    {"name": "selectstatement2", "symbols": ["atleast", "integer", "from", "l_par", "selectlist", "r_par"], "postprocess": d => ({cond: {op: d[0], num: d[1]}, from: d[4]})},
    {"name": "selectstatement2", "symbols": ["notmorethan", "integer", "from", "l_par", "selectlist", "r_par"], "postprocess": d => ({cond: {op: d[0], num: d[1]}, from: d[4]})},
    {"name": "selectstatement2", "symbols": ["atleast", "integer", "logicsymbol", "notmorethan", "integer", "from", "l_par", "selectlist", "r_par"], "postprocess":  d => ({
          cond: {
            op: d[2],
            conds: [
              {op: d[0], num: d[1]},
              {op: d[3], num: d[4]}
            ]
          },
          from: d[7]
        }) },
    {"name": "selectlist$ebnf$1", "symbols": []},
    {"name": "selectlist$ebnf$1", "symbols": ["selectlist$ebnf$1", "listitems"], "postprocess": (d) => d[0].concat([d[1]])},
    {"name": "selectlist", "symbols": ["residue", "selectlist$ebnf$1"], "postprocess": d => [d[0], ...d[1]]},
    {"name": "listitems", "symbols": ["comma", "residue"], "postprocess": d => d[1]},
    {"name": "scorecondition", "symbols": ["score", "from", "l_par", "scorelist", "r_par"], "postprocess": d => ({op: d[0], scores: d[3]})},
    {"name": "scorelist$ebnf$1", "symbols": []},
    {"name": "scorelist$ebnf$1", "symbols": ["scorelist$ebnf$1", "scoreitems"], "postprocess": (d) => d[0].concat([d[1]])},
    {"name": "scorelist", "symbols": ["scoreitem", "scorelist$ebnf$1"], "postprocess": d => [d[0], ...d[1]]},
    {"name": "scoreitem", "symbols": ["booleancondition", "mapper", "number"], "postprocess": d => ({op: 'MAP', cond: d[0], score: d[2]})},
    {"name": "scoreitem", "symbols": ["max", "l_par", "scorelist", "r_par"], "postprocess": d => ({op: 'MAX_MAP', scores: d[2]})},
    {"name": "scoreitems", "symbols": ["comma", "scoreitem"], "postprocess": d => d[1]},
    {"name": "number$ebnf$1", "symbols": ["minus"], "postprocess": id},
    {"name": "number$ebnf$1", "symbols": [], "postprocess": () => null},
    {"name": "number", "symbols": ["number$ebnf$1", "posnumber"], "postprocess": d => d[0] ? -d[1] : d[1]},
    {"name": "posnumber", "symbols": ["integer"], "postprocess": id},
    {"name": "posnumber", "symbols": ["float"], "postprocess": id},
    {"name": "digit", "symbols": [/[0-9]/], "postprocess": id},
    {"name": "minus", "symbols": ["_", {"literal":"-"}], "postprocess": d => d[1]},
    {"name": "and$string$1", "symbols": [{"literal":"A"}, {"literal":"N"}, {"literal":"D"}], "postprocess": (d) => d.join('')},
    {"name": "and", "symbols": ["_", "and$string$1"], "postprocess": d => d[1]},
    {"name": "or$string$1", "symbols": [{"literal":"O"}, {"literal":"R"}], "postprocess": (d) => d.join('')},
    {"name": "or", "symbols": ["_", "or$string$1"], "postprocess": d => d[1]},
    {"name": "not$string$1", "symbols": [{"literal":"N"}, {"literal":"O"}, {"literal":"T"}], "postprocess": (d) => d.join('')},
    {"name": "not", "symbols": ["_", "not$string$1"], "postprocess": d => d[1]},
    {"name": "exclude$string$1", "symbols": [{"literal":"E"}, {"literal":"X"}, {"literal":"C"}, {"literal":"L"}, {"literal":"U"}, {"literal":"D"}, {"literal":"E"}], "postprocess": (d) => d.join('')},
    {"name": "exclude", "symbols": ["_", "exclude$string$1"], "postprocess": d => d[1]},
    {"name": "select$string$1", "symbols": [{"literal":"S"}, {"literal":"E"}, {"literal":"L"}, {"literal":"E"}, {"literal":"C"}, {"literal":"T"}], "postprocess": (d) => d.join('')},
    {"name": "select", "symbols": ["_", "select$string$1"], "postprocess": d => d[1]},
    {"name": "from$string$1", "symbols": [{"literal":"F"}, {"literal":"R"}, {"literal":"O"}, {"literal":"M"}], "postprocess": (d) => d.join('')},
    {"name": "from", "symbols": ["_", "from$string$1"], "postprocess": d => d[1]},
    {"name": "atleast$string$1", "symbols": [{"literal":"A"}, {"literal":"T"}, {"literal":"L"}, {"literal":"E"}, {"literal":"A"}, {"literal":"S"}, {"literal":"T"}], "postprocess": (d) => d.join('')},
    {"name": "atleast", "symbols": ["_", "atleast$string$1"], "postprocess": d => d[1]},
    {"name": "exactly$string$1", "symbols": [{"literal":"E"}, {"literal":"X"}, {"literal":"A"}, {"literal":"C"}, {"literal":"T"}, {"literal":"L"}, {"literal":"Y"}], "postprocess": (d) => d.join('')},
    {"name": "exactly", "symbols": ["_", "exactly$string$1"], "postprocess": d => d[1]},
    {"name": "notmorethan$string$1", "symbols": [{"literal":"N"}, {"literal":"O"}, {"literal":"T"}, {"literal":"M"}, {"literal":"O"}, {"literal":"R"}, {"literal":"E"}, {"literal":"T"}, {"literal":"H"}, {"literal":"A"}, {"literal":"N"}], "postprocess": (d) => d.join('')},
    {"name": "notmorethan", "symbols": ["_", "notmorethan$string$1"], "postprocess": d => d[1]},
    {"name": "score$string$1", "symbols": [{"literal":"S"}, {"literal":"C"}, {"literal":"O"}, {"literal":"R"}, {"literal":"E"}], "postprocess": (d) => d.join('')},
    {"name": "score", "symbols": ["_", "score$string$1"], "postprocess": d => d[1]},
    {"name": "max$string$1", "symbols": [{"literal":"M"}, {"literal":"A"}, {"literal":"X"}], "postprocess": (d) => d.join('')},
    {"name": "max", "symbols": ["_", "max$string$1"], "postprocess": d => d[1]},
    {"name": "l_par", "symbols": ["_", {"literal":"("}], "postprocess": d => d[1]},
    {"name": "r_par", "symbols": ["_", {"literal":")"}], "postprocess": d => d[1]},
    {"name": "mapper$string$1", "symbols": [{"literal":"="}, {"literal":">"}], "postprocess": (d) => d.join('')},
    {"name": "mapper", "symbols": ["_", "mapper$string$1"], "postprocess": d => d[1]},
    {"name": "comma", "symbols": ["_", {"literal":","}], "postprocess": d => d[1]},
    {"name": "integer$ebnf$1", "symbols": ["digit"]},
    {"name": "integer$ebnf$1", "symbols": ["integer$ebnf$1", "digit"], "postprocess": (d) => d[0].concat([d[1]])},
    {"name": "integer", "symbols": ["_", "integer$ebnf$1"], "postprocess": d => Number.parseInt(d[1].join(''))},
    {"name": "float$ebnf$1", "symbols": ["digit"]},
    {"name": "float$ebnf$1", "symbols": ["float$ebnf$1", "digit"], "postprocess": (d) => d[0].concat([d[1]])},
    {"name": "float$ebnf$2", "symbols": ["digit"]},
    {"name": "float$ebnf$2", "symbols": ["float$ebnf$2", "digit"], "postprocess": (d) => d[0].concat([d[1]])},
    {"name": "float", "symbols": ["_", "float$ebnf$1", {"literal":"."}, "float$ebnf$2"], "postprocess": d => Number.parseFloat(d[1].join('') + '.' + d[3].join(''))},
    {"name": "amino_acid", "symbols": ["_", /[ACDEFGHIKLMNPQRSTVWYZdi]/], "postprocess": d => d[1]},
    {"name": "_$ebnf$1", "symbols": []},
    {"name": "_$ebnf$1", "symbols": ["_$ebnf$1", /[ \t\n\r]/], "postprocess": (d) => d[0].concat([d[1]])},
    {"name": "_", "symbols": ["_$ebnf$1"], "postprocess": id},
    {"name": "wschar", "symbols": [/[ \t\n\r]/], "postprocess": id}
  ],
  ParserStart: "asi",
};

export default grammar;
