import nearley from 'nearley';
import formatXML from 'xml-formatter';

import asiRules from './asi-rules';
import type {AlgorithmComment, AlgorithmRule, DrugClassRules} from './types';

/** A set of mutations, such as "184V" or "41L AND (210W OR 215FY)" */
type ConditionNode = {
  op: 'RESIDUE_MATCH' | 'RESIDUE_NOT' | 'RESIDUE_INVERT';
  ref: string | null;
  pos: number;
  aas: string;
} | {
  op: 'AND' | 'OR';
  leftCond: ConditionNode;
  rightCond: ConditionNode;
} | {
  op: 'EXCLUDE';
  cond: ConditionNode;
} | {
  op: 'SELECT';
  cond: SelectNode;
  from: ConditionNode[];
};

/** How many mutations a SELECT needs, such as "ATLEAST 2" */
type SelectNode = {
  op: 'EXACTLY' | 'ATLEAST' | 'NOTMORETHAN';
  num: number;
} | {
  op: 'AND' | 'OR';
  conds: SelectNode[];
};

/**
 * What a mutation or a set of them adds to the score. Only the largest score of
 * a MAX_MAP counts.
 */
type ScoreNode = {
  op: 'MAP';
  cond: ConditionNode;
  score: number;
} | {
  op: 'MAX_MAP';
  scores: ScoreNode[];
};

/** A rule: either scores to add up, or a condition for a level */
type RuleNode = ConditionNode | {op: 'SCORE', scores: ScoreNode[]};

/** Where a drug belongs */
interface DrugDefinition {
  drug: string;
  drugClass: string;
  gene: string;
}

/** XML elements for the comparisons in the condition of a comment */
const LEVEL_TAGS: Record<string, string> = {
  '<=': 'LTE',
  '>=': 'GTE',
  '<': 'LT',
  '>': 'GT',
  '=': 'EQ',
  '!=': 'NEQ'
};

const XPATH_EVALUATOR = new XPathEvaluator();


/** Parse XML. An error does not throw, but gives a document about it. */
function parseXML(xmlText: string) {
  const parser = new DOMParser();
  return parser.parseFromString(xmlText, 'application/xml');
}


/** Write a document with indentation. */
function serializeXML(doc: Document) {
  const serializer = new XMLSerializer();
  return formatXML(
    serializer.serializeToString(doc),
    {
      indentation: '  ',
      collapseContent: true
    }
  );
}


/**
 * Create an XML comment holding a single metadata element, such as
 * `<!--<DATE>2022-01-31</DATE>-->`.
 *
 * Neither createComment() nor XMLSerializer escapes the comment data, so the
 * value must be escaped here. Otherwise a value containing the comment
 * terminator could add arbitrary markup to the saved XML. Consecutive hyphens
 * are escaped too since XML doesn't allow them inside a comment. The entities
 * are decoded by commentsFromASI(), which parses the comment data as XML.
 */
function createMetadataComment(
  doc: Document,
  tagName: string,
  value: string
) {
  const escaped = String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/--/g, '-&#45;');
  return doc.createComment(`<${tagName}>${escaped}</${tagName}>`);
}


/** Find elements. An attribute ("@ref") only has the members of a Node. */
function queryNodes(parent: Node, xpath: string): Element[] {
  const result = XPATH_EVALUATOR.evaluate(xpath, parent, null, 0, null);
  const nodes: Element[] = [];
  let child;
  while ((child = result.iterateNext())) {
    nodes.push(child as Element);
  }

  return nodes;
}


/** Follow a path of elements below `parent` and create the missing ones. */
function getOrCreateNode(
  parent: Document | Element,
  tagNames: string[],
  doc: Document
): Element {
  let curNode = parent;
  for (const tagName of tagNames) {
    const nodes = queryNodes(curNode, tagName);
    if (nodes.length > 0) {
      curNode = nodes[0];
    }
    else {
      const childNode = doc.createElement(tagName);
      curNode.appendChild(childNode);
      curNode = childNode;
    }
  }
  return curNode as Element;
}


/** Create a path of new elements below `parent` and return the last one. */
function createNode(
  parent: Element,
  tagNames: string[],
  doc: Document
): Element {
  let curNode = parent;
  for (const tagName of tagNames) {
    const childNode = doc.createElement(tagName);
    curNode.appendChild(childNode);
    curNode = childNode;
  }
  return curNode;
}


/** Get the text of the first element, undefined if there is none. */
function querySingleNodeText(
  parent: Node,
  xpath: string
): string | undefined {
  return queryNodes(parent, xpath)[0]?.textContent?.trim();
}


/** Like querySingleNodeText(), for elements that every algorithm has */
function requireNodeText(parent: Node, xpath: string): string {
  const text = querySingleNodeText(parent, xpath);
  if (text === undefined) {
    throw new Error(`Element ${xpath} is missing in ${parent.nodeName}`);
  }
  return text;
}


/** Read the definitions of all drugs, by their names. */
function makeDrugLookup(doc: Document): Record<string, DrugDefinition> {
  const geneNodes = queryNodes(doc, 'ALGORITHM/DEFINITIONS/GENE_DEFINITION');
  const dcNodes = queryNodes(doc, 'ALGORITHM/DEFINITIONS/DRUGCLASS');
  const dcGeneLookup: Record<string, string> = {};
  for (const geneNode of geneNodes) {
    const gene = requireNodeText(geneNode, 'NAME');
    const dcList = requireNodeText(
      geneNode,
      'DRUGCLASSLIST'
    ).split(/\s*,+\s*/g);
    for (const dc of dcList) {
      if (dc) {
        dcGeneLookup[dc] = gene;
      }
    }
  }
  const drugLookup: Record<string, DrugDefinition> = {};
  for (const dcNode of dcNodes) {
    const dc = requireNodeText(dcNode, 'NAME');
    const drugList = requireNodeText(dcNode, 'DRUGLIST').split(/\s*,+\s*/g);
    for (const drug of drugList) {
      if (drug) {
        drugLookup[drug] = {
          drug,
          drugClass: dc,
          gene: dcGeneLookup[dc]
        };
      }
    }
  }
  return drugLookup;
}


/** @throws If the rule is invalid or incomplete */
export function parseRule(ruleText: string): RuleNode {
  const parser = new nearley.Parser(nearley.Grammar.fromCompiled(asiRules));
  parser.feed(ruleText);
  const [rule] = parser.results as RuleNode[];
  if (!rule) {
    throw new Error(`Incomplete rule: "${ruleText}"`);
  }
  return rule;
}


/** Write what comes between SELECT and FROM. */
function stringifySelect(select: SelectNode): string {
  if ('conds' in select) {
    return select.conds.map(stringifySelect).join(` ${select.op} `);
  }
  return `${select.op} ${select.num}`;
}


/**
 * Write a rule in the syntax that {@link parseRule} reads. A condition is
 * evaluated from left to right, without precedence, so only a compound
 * condition on the right needs parentheses.
 */
function stringifyRule(rule: RuleNode | ScoreNode, depth = 0): string {
  const indent = '  '.repeat(depth);
  switch (rule.op) {
    case 'RESIDUE_MATCH':
      return `${rule.ref ? rule.ref : ''}${rule.pos}${rule.aas}`;
    case 'RESIDUE_NOT':
      return `NOT ${rule.ref ? rule.ref : ''}${rule.pos}${rule.aas}`;
    case 'RESIDUE_INVERT':
      return `${rule.ref ? rule.ref : ''}${rule.pos} (NOT ${rule.aas})`;
    case 'AND':
    case 'OR': {
      const leftText = stringifyRule(rule.leftCond, depth + 1);
      let rightText = stringifyRule(rule.rightCond, depth + 1);
      const rightOp = rule.rightCond.op;
      if (rightOp === 'AND' || rightOp === 'OR') {
        rightText = `(${rightText})`;
      }
      return `${leftText} ${rule.op} ${rightText}`;
    }
    case 'EXCLUDE':
      return `EXCLUDE ${stringifyRule(rule.cond, depth + 1)}`;
    case 'SELECT':
      return `SELECT ${
        stringifySelect(rule.cond)
      } FROM (${rule.from.map(r => stringifyRule(r, depth + 1)).join(', ')})`;
    case 'SCORE':
      return `SCORE FROM (\n${
        rule.scores.map(r => stringifyRule(r, depth + 1)).join(',\n')
      }\n)`;
    case 'MAP':
      return `${indent}${
        stringifyRule(rule.cond, depth + 1)
      } => ${rule.score}`;
    case 'MAX_MAP':
      return `${indent}MAX(${
        rule.scores.map(r => stringifyRule(r, 0)).join(', ')
      })`;
  }
}


/** List the scores one by one, also those inside of a MAX(). */
function getScoreMap(
  scores: ScoreNode[]
): {ruleText: string, score: number}[] {
  const map = [];
  for (const score of scores) {
    if (score.op === 'MAP') {
      map.push({
        ruleText: stringifyRule(score.cond),
        score: score.score
      });
    }
    else { // score.op === 'MAX_MAP'
      map.push(...getScoreMap(score.scores));
    }
  }
  return map;
}


/**
 * Get the rules of all drug classes. Drugs which share a condition share a row.
 */
export function rulesFromASI(asiXml: string): DrugClassRules[] {
  const doc = parseXML(asiXml);
  const drugLookup = makeDrugLookup(doc);
  const drugs = queryNodes(doc, 'ALGORITHM/DRUG');
  const allRows: Record<string, Record<string, AlgorithmRule>> = {};
  for (const drugNode of drugs) {
    const drugName = requireNodeText(drugNode, 'NAME');
    const drugClass = drugLookup[drugName]?.drugClass;
    if (!drugClass) {
      continue;
    }
    if (!(drugClass in allRows)) {
      allRows[drugClass] = {};
    }
    const rows = allRows[drugClass];
    const rules = queryNodes(drugNode, 'RULE');
    for (const ruleNode of rules) {
      const ruleText = requireNodeText(ruleNode, 'CONDITION');
      const rule = parseRule(ruleText);

      if (rule.op === 'SCORE') {
        for (const {ruleText, score} of getScoreMap(rule.scores)) {
          if (!(ruleText in rows)) {
            rows[ruleText] = {rule: ruleText};
          }
          rows[ruleText][`${drugName} Score`] = score;
        }
      }
      else {
        const level = querySingleNodeText(ruleNode, 'ACTIONS/LEVEL');
        if (!(ruleText in rows)) {
          rows[ruleText] = {rule: ruleText};
        }
        rows[ruleText][`${drugName} Level`] = level;
      }
    }
  }
  return Object.entries(allRows).map(([drugClass, rows]) => ({
    drugClass,
    rules: Object.values(rows)
  }));
}


/** Get all comments, with the conditions which trigger them. */
export function commentsFromASI(asiXml: string): AlgorithmComment[] {
  const doc = parseXML(asiXml);
  const drugLookup = makeDrugLookup(doc);

  const commentDefs = queryNodes(
    doc,
    'ALGORITHM/DEFINITIONS/COMMENT_DEFINITIONS/COMMENT_STRING'
  );
  const geneMutComments = queryNodes(
    doc,
    'ALGORITHM/MUTATION_COMMENTS/GENE'
  );
  const resultComments = queryNodes(
    doc,
    'ALGORITHM/RESULT_COMMENTS/RESULT_COMMENT_RULE'
  );

  const comments: Record<string, AlgorithmComment> = {};
  for (const cmtNode of commentDefs) {
    const cmtId = cmtNode.id;
    const comment: AlgorithmComment = {
      id: cmtId,
      text: querySingleNodeText(cmtNode, 'TEXT'),
      sortTag: querySingleNodeText(cmtNode, 'SORT_TAG')
    };
    for (const childNode of cmtNode.childNodes) {
      if (childNode.nodeType === Node.COMMENT_NODE) {
        const extraNodes = parseXML(childNode.textContent ?? '');
        const date = querySingleNodeText(extraNodes, 'DATE');
        if (date) {
          comment.date = date;
        }
        const drugClass = querySingleNodeText(extraNodes, 'DRUGCLASS');
        if (drugClass) {
          comment.drugClass = drugClass;
        }
      }
    }
    comments[cmtId] = comment;

  }

  for (const geneCmtsNode of geneMutComments) {
    const gene = querySingleNodeText(geneCmtsNode, 'NAME');

    for (const ruleNode of queryNodes(geneCmtsNode, 'RULE')) {
      const condition = querySingleNodeText(ruleNode, 'CONDITION');
      const cmtId = requireNodeText(ruleNode, 'ACTIONS/COMMENT/@ref');
      if (cmtId in comments) {
        comments[cmtId].gene = gene;
        comments[cmtId].condition = condition;
        comments[cmtId].conditionType = 'MUTATION';
      }
    }
  }

  for (const resultCmtNode of resultComments) {
    const cmtId = requireNodeText(
      resultCmtNode,
      'LEVEL_ACTION/COMMENT/@ref'
    );
    const levelConds = queryNodes(
      resultCmtNode,
      'DRUG_LEVEL_CONDITIONS/DRUG_LEVEL_CONDITION'
    );
    const genes: Record<string, number> = {};
    const drugClasses: Record<string, number> = {};
    const conditions: string[] = [];
    for (const levelCond of levelConds) {
      const drug = requireNodeText(levelCond, 'DRUG_NAME');
      const drugDef = drugLookup[drug];
      if (drugDef) {
        genes[drugDef.gene] = 1;
        drugClasses[drugDef.drugClass] = 1;
      }
      let level;
      for (const [tagName, op] of [
        ['LTE', '<='],
        ['GTE', '>='],
        ['LT', '<'],
        ['GT', '>'],
        ['EQ', '='],
        ['NEQ', '!=']
      ]) {
        level = querySingleNodeText(levelCond, tagName);
        if (level !== undefined) {
          conditions.push(`${drug}${op}${level}`);
          break;
        }
      }
    }
    if (cmtId in comments) {
      comments[cmtId].condition = conditions.join(' AND ');
      comments[cmtId].gene = Object.keys(genes).join(',');
      comments[cmtId].drugClass = Object.keys(drugClasses).join(',');
      comments[cmtId].conditionType = 'DRUGLEVEL';
    }
  }

  return Object.values(comments);
}


/**
 * What a condition is about, regardless of the amino acids. Only the largest
 * score of conditions with the same key counts.
 */
function getPosKey(cond: ConditionNode): string {
  switch (cond.op) {
    case 'RESIDUE_MATCH':
    case 'RESIDUE_NOT':
    case 'RESIDUE_INVERT':
      return `${cond.op} ${cond.pos}`;
    case 'AND':
    case 'OR': {
      const children = [
        getPosKey(cond.leftCond),
        getPosKey(cond.rightCond)
      ].sort();
      return `${cond.op} ${children.join(',')}`;
    }
    case 'EXCLUDE':
      return `EXCLUDE ${getPosKey(cond.cond)}`;
    case 'SELECT': {
      const children = cond.from.map(getPosKey).sort();
      return `SELECT ${stringifySelect(cond.cond)} ${children.join(',')}`;
    }
  }
}


/** Replace the rules of a drug, those with scores or those with levels. */
function updateDrugRules(
  drugName: string,
  drugNode: Element,
  rules: AlgorithmRule[],
  doc: Document
) {
  if (`${drugName} Score` in rules[0]) {
    const scoreMap: Record<string, ScoreNode> = {};
    for (const rule of rules) {
      const ruleText = rule.rule;
      const score = Number.parseFloat(`${rule[`${drugName} Score`]}`);
      const ruleCond = parseRule(ruleText) as ConditionNode;
      if (isNaN(score)) {
        continue;
      }
      const mapCond: ScoreNode = {op: 'MAP', cond: ruleCond, score};
      const posKey = getPosKey(ruleCond);
      if (posKey in scoreMap) {
        const last = scoreMap[posKey];
        scoreMap[posKey] = {
          op: 'MAX_MAP',
          scores: [...(last.op === 'MAP' ? [last] : last.scores), mapCond]
        };
      }
      else {
        scoreMap[posKey] = mapCond;
      }
    }
    const ruleText = stringifyRule({
      op: 'SCORE',
      scores: Object.values(scoreMap)
    });
    const ruleNodes = queryNodes(drugNode, 'RULE');
    let [ruleNode] = ruleNodes;
    if (ruleNodes.length !== 1) {
      ruleNodes.forEach(child => drugNode.removeChild(child));
      ruleNode = createNode(drugNode, ['RULE'], doc);
    }
    const condNode = getOrCreateNode(ruleNode, ['CONDITION'], doc);
    condNode.replaceChildren();
    condNode.appendChild(doc.createCDATASection(ruleText));
    if (queryNodes(ruleNode, 'ACTIONS').length === 0) {
      createNode(ruleNode, ['ACTIONS', 'SCORERANGE', 'USE_GLOBALRANGE'], doc);
    }
  }
  else if (`${drugName} Level` in rules[0]) {
    queryNodes(drugNode, 'RULE').forEach(child => drugNode.removeChild(child));
    for (const rule of rules) {
      const level = Number.parseInt(`${rule[`${drugName} Level`]}`);
      if (isNaN(level)) {
        continue;
      }
      const ruleNode = createNode(drugNode, ['RULE'], doc);
      const condNode = createNode(ruleNode, ['CONDITION'], doc);
      condNode.appendChild(doc.createCDATASection(rule.rule));
      const levelNode = createNode(ruleNode, ['ACTIONS', 'LEVEL'], doc);
      levelNode.textContent = `${level}`;
    }
  }

}


/**
 * Replace the rules of the drugs in one drug class, and remove those of its
 * drugs that are not in `rules`.
 *
 * @throws If there are no rules or one is invalid
 * @returns The new ASI XML
 */
export function updateASIRules(
  asiXmlRef: string,
  drugClass: string,
  rules: AlgorithmRule[]
): string {
  if (rules.length === 0) {
    throw new Error('There are no rules');
  }
  const doc = parseXML(asiXmlRef);
  const drugLookup = makeDrugLookup(doc);
  const pendingDrugs: Record<string, boolean> = {};
  for (const drugCol of Object.keys(rules[0])) {
    if (/ (Score|Level)$/.test(drugCol)) {
      pendingDrugs[drugCol.replace(/ (Score|Level)$/, '')] = true;
    }
  }

  const algNode = getOrCreateNode(doc, ['ALGORITHM'], doc);
  const drugs = queryNodes(algNode, 'DRUG');

  for (const drugNode of drugs) {
    const drugName = requireNodeText(drugNode, 'NAME');
    if (drugName in pendingDrugs) {
      updateDrugRules(drugName, drugNode, rules, doc);
      pendingDrugs[drugName] = false;
    }
    else if (drugLookup[drugName]?.drugClass === drugClass) {
      drugNode.remove();
    }
  }

  for (const drugName in pendingDrugs) {
    if (pendingDrugs[drugName]) {
      const drugNode = createNode(algNode, ['DRUG'], doc);
      const nameNode = createNode(drugNode, ['NAME'], doc);
      nameNode.textContent = drugName;
      updateDrugRules(drugName, drugNode, rules, doc);
      pendingDrugs[drugName] = false;
    }
  }

  return serializeXML(doc);
}


/**
 * Replace all comments.
 *
 * @throws If the condition of a comment is invalid
 * @returns The new ASI XML
 */
export function updateASIComments(
  asiXmlRef: string,
  comments: AlgorithmComment[]
): string {
  const doc = parseXML(asiXmlRef);

  const commentDefsNode = getOrCreateNode(
    doc,
    ['ALGORITHM', 'DEFINITIONS', 'COMMENT_DEFINITIONS'],
    doc
  );
  const mutCommentsNode = getOrCreateNode(
    doc,
    ['ALGORITHM', 'MUTATION_COMMENTS'],
    doc
  );
  const resultCommentsNode = getOrCreateNode(
    doc,
    ['ALGORITHM', 'RESULT_COMMENTS'],
    doc
  );

  // clear children
  commentDefsNode.replaceChildren();
  mutCommentsNode.replaceChildren();
  resultCommentsNode.replaceChildren();

  const geneNodeLookup: Record<string, Element> = {};

  for (const comment of comments) {
    const cmtDefNode = doc.createElement('COMMENT_STRING');
    cmtDefNode.setAttribute('id', comment.id);
    if (comment.date) {
      cmtDefNode.appendChild(
        createMetadataComment(doc, 'DATE', comment.date)
      );
    }
    if (comment.drugClass) {
      cmtDefNode.appendChild(
        createMetadataComment(doc, 'DRUGCLASS', comment.drugClass)
      );
    }
    const textNode = doc.createElement('TEXT');
    textNode.appendChild(doc.createCDATASection(comment.text ?? ''));
    cmtDefNode.appendChild(textNode);

    if (comment.sortTag) {
      const sortTagNode = doc.createElement('SORT_TAG');
      sortTagNode.textContent = comment.sortTag;
      cmtDefNode.appendChild(sortTagNode);
    }
    commentDefsNode.appendChild(cmtDefNode);

    if (comment.conditionType === 'MUTATION') {
      const gene = comment.gene ?? '';
      let geneNode;
      if (gene in geneNodeLookup) {
        geneNode = geneNodeLookup[gene];
      }
      else {
        geneNode = doc.createElement('GENE');
        const geneNameNode = doc.createElement('NAME');
        geneNameNode.textContent = gene;
        geneNode.appendChild(geneNameNode);
        mutCommentsNode.appendChild(geneNode);
        geneNodeLookup[gene] = geneNode;
      }
      const ruleNode = doc.createElement('RULE');
      const condNode = doc.createElement('CONDITION');
      condNode.textContent = comment.condition ?? '';
      ruleNode.appendChild(condNode);
      const actionsNode = doc.createElement('ACTIONS');
      const commentRefNode = doc.createElement('COMMENT');
      commentRefNode.setAttribute('ref', comment.id);
      actionsNode.appendChild(commentRefNode);
      ruleNode.appendChild(actionsNode);
      geneNode.appendChild(ruleNode);
    }

    if (comment.conditionType === 'DRUGLEVEL') {
      const ruleNode = doc.createElement('RESULT_COMMENT_RULE');
      if (comment.condition) {
        const condsNode = doc.createElement('DRUG_LEVEL_CONDITIONS');
        for (const cond of comment.condition.split(/\s+AND\s+/gi)) {
          const [drug, op, level] = cond
            .split(/(>=?|<=?|=|!=)/, 3)
            .map(part => part.trim());
          const condNode = doc.createElement('DRUG_LEVEL_CONDITION');

          const drugNode = doc.createElement('DRUG_NAME');
          drugNode.textContent = drug;
          condNode.appendChild(drugNode);

          const tagName = LEVEL_TAGS[op];
          if (!tagName || !level) {
            throw new Error(
              `Invalid condition of comment ${comment.id}: "${cond}"`
            );
          }
          const opNode = doc.createElement(tagName);
          opNode.textContent = level;
          condNode.appendChild(opNode);
          condsNode.appendChild(condNode);
        }
        ruleNode.appendChild(condsNode);
      }
      const actionNode = doc.createElement('LEVEL_ACTION');
      const commentRefNode = doc.createElement('COMMENT');
      commentRefNode.setAttribute('ref', comment.id);
      actionNode.appendChild(commentRefNode);
      ruleNode.appendChild(actionNode);
      resultCommentsNode.appendChild(ruleNode);
    }
  }

  return serializeXML(doc);
}
