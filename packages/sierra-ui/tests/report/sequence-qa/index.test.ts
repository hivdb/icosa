import {SeqReadsAnalysisQAChart, SequenceAnalysisQAChart} from '../../../src/report/sequence-qa';

test('sequence QA exports exist', () => {
  expect(typeof SeqReadsAnalysisQAChart).toBe('function');
  expect(typeof SequenceAnalysisQAChart).toBe('function');
});
