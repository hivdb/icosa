import {render} from '@testing-library/react';
import {describe, it, expect, vi} from 'vitest';
import '@testing-library/jest-dom';
vi.mock('@hivdb/markdown', () => ({default: ({children}: any) => <div>{children}</div>}));
vi.mock('@hivdb/ui/checkbox-input', () => ({default: ({children}: any) => <div>{children}</div>}));
vi.mock('@hivdb/sierra-ui/config-context', () => ({default: {use: () => [{geneDisplay: {}}, false]}}));

import SARS2MutationComments from '../../../src/sars2/sars2-mutation-comments';

describe('SARS2MutationComments', () => {
  it('renders mutation comments', () => {
    const mutationComments = [{
      triggeredMutations: [{gene: {name: 'S'}, text: 'N501Y'}],
      comment: 'test comment'
    }];
    const {getByText} = render(
      <SARS2MutationComments mutationComments={mutationComments} />
    );
    expect(getByText('test comment')).toBeInTheDocument();
  });

  it('renders empty message when no comments', () => {
    const {getByText} = render(
      <SARS2MutationComments mutationComments={[]} />
    );
    expect(getByText('No comments are available.')).toBeInTheDocument();
  });
});
