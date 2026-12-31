import {renderHook} from '@testing-library/react';

const push = vi.fn();
let query: PageQuery;

vi.mock('found', () => ({
  useRouter: () => ({
    router: {push},
    match: {location: {pathname: '/project/', query}}
  })
}));

import useChangeQuery, {getQueryParam} from '../src/use-change-query';
import type {CleanQuery, PageQuery} from '../src/use-change-query';

describe('useChangeQuery', () => {
  beforeEach(() => {
    push.mockClear();
    query = {gene: 'RT', drug: ['ABC', '3TC']};
  });

  it('changes, adds and removes parameters', () => {
    const {result} = renderHook(() => useChangeQuery());
    result.current({gene: undefined, article: 'Smith, 2020', year: ''});
    expect(push).toHaveBeenCalledWith({
      pathname: '/project/',
      query: {article: 'Smith, 2020', drug: ['ABC', '3TC']}
    });
    expect(Object.keys(push.mock.calls[0][0].query)).toEqual(['article', 'drug']);
    expect(query.gene).toBe('RT');
  });

  it('removes parameters that can not be used together', () => {
    const clean: CleanQuery<'gene' | 'drug'> = (newQuery, changes) => {
      if (changes.gene) {
        delete newQuery.drug;
      }
      return newQuery;
    };
    const {result} = renderHook(() => useChangeQuery(clean));
    result.current({gene: 'PR'});
    expect(push.mock.calls[0][0].query).toEqual({gene: 'PR'});
  });
});

describe('getQueryParam', () => {
  it('returns the first value', () => {
    expect(getQueryParam({a: '1'}, 'a')).toBe('1');
    expect(getQueryParam({a: ['1', '2']}, 'a')).toBe('1');
    expect(getQueryParam({}, 'a')).toBeUndefined();
  });
});
