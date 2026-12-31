/** Provide the browser functions that ../visual-editor/asi-parser uses */
import {JSDOM} from 'jsdom';

const {window} = new JSDOM('');

/**
 * The XMLSerializer of jsdom drops the XML declaration (<?xml ...?>). Add it,
 * so that the output is the same as in a browser, where xml-formatter keeps it.
 */
class XMLSerializerWithDeclaration extends window.XMLSerializer {
  override serializeToString(node: Node): string {
    const xml = super.serializeToString(node);
    return node.nodeType === window.Node.DOCUMENT_NODE ?
      `<?xml version="1.0" encoding="UTF-8" standalone="no"?>${xml}` :
      xml;
  }
}

Object.assign(globalThis, {
  DOMParser: window.DOMParser,
  Node: window.Node,
  XMLSerializer: XMLSerializerWithDeclaration,
  XPathEvaluator: window.XPathEvaluator
});
