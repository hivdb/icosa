import {renderHook} from '@testing-library/react';
import useTabularReportOptions from '../../../src/hiv/tabular-report/use-options';
import useProcessors from '../../../src/hiv/tabular-report/use-processors';

describe('useProcessors', () => {
  it('selects processors based on options', () => {
    const subOpts = ['A', 'B'];
    const subProcessors = [() => 1, () => 2];
    const config = {formEnableTabularReportOptions: ['B']};
    const match = {location: {query: {}}};
    const {result} = renderHook(() =>
      useProcessors({config, match, subOptions: subOpts, subOptionProcessors: subProcessors})
    );
    expect(result.current).toHaveLength(1);
  });

  it('follows the order of the configuration, as the form does', () => {
    const subOptions = ['A', 'B', 'Raw XML report (deprecated)'];
    const args = {
      config: {formEnableTabularReportOptions: ['B', 'unknown', 'A']},
      match: {location: {query: {legacyXML: ''}}} as any
    };
    const {result: {current: options}} = renderHook(() => (
      useTabularReportOptions({...args, allSubOptions: subOptions})
    ));
    expect(options).toEqual(['B', 'A', 'Raw XML report (deprecated)']);
    const {result: {current: processors}} = renderHook(() => (
      useProcessors({...args, subOptions, subOptionProcessors: subOptions})
    ));
    expect(processors).toEqual(options);
  });

  it('has none without a configuration', () => {
    const match = {location: {query: {legacyXML: ''}}} as any;
    const {result} = renderHook(() => (
      useTabularReportOptions({config: null, match, allSubOptions: ['A']})
    ));
    expect(result.current).toEqual([]);
  });
});
