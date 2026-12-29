// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// jsdom requires the optional XPathEvaluator.evaluate() arguments that
// browsers default (see also bin/setup-dom.js)
const origEvaluate = XPathEvaluator.prototype.evaluate;
XPathEvaluator.prototype.evaluate = function(expression, contextNode, resolver = null, type = 0, result = null) {
  return origEvaluate.call(this, expression, contextNode, resolver, type, result);
};
