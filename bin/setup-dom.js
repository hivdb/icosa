const path = require('path');
const Module = require('module');
const {JSDOM} = require('jsdom');

const dom = new JSDOM('');
global.DOMParser = dom.window.DOMParser;
global.XMLSerializer = dom.window.XMLSerializer;
global.Node = dom.window.Node;

// jsdom's XPathEvaluator.evaluate() requires an explicit type parameter,
// but the browser default is 0 (ANY_TYPE). Wrap to provide the default.
const JSDOMXPathEvaluator = dom.window.XPathEvaluator;
global.XPathEvaluator = function() {
  this._impl = new JSDOMXPathEvaluator();
};
global.XPathEvaluator.prototype.evaluate = function(
  expression, contextNode, resolver, type, result
) {
  return this._impl.evaluate(
    expression, contextNode, resolver || null, type || 0, result || null
  );
};

// icosa package uses a legacy exports pattern ("./": "./dist/") that
// newer Node.js versions don't support. Patch require resolution to
// redirect "icosa/<subpath>" to the absolute dist path.
const icosaDistDir = path.join(__dirname, '..', 'node_modules', 'icosa', 'dist');
const origResolveFilename = Module._resolveFilename;
Module._resolveFilename = function(request, ...args) {
  if (request.startsWith('icosa/') && !request.startsWith('icosa/dist/')) {
    const subpath = request.slice('icosa/'.length);
    request = path.join(icosaDistDir, subpath);
  }
  return origResolveFilename.call(this, request, ...args);
};
