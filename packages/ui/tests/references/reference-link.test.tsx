import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/references/inline-reference', () => ({ default: () => <div data-testid="inline-ref" /> }));
vi.mock('../../src/references/build-ref', () => ({ __esModule: true, default: (ref: any) => <span>{ref.title}</span> }));
vi.mock('../../src/references/style.module.scss', () => ({ __esModule: true, default: { 'ref-link': 'ref-link', 'ref-popup': 'ref-popup' } }));
import RefLink from '../../src/references/reference-link';
import ReferenceContext, { ReferenceObject } from '../../src/references/reference-context';

describe('RefLink', () => {
  it('renders InlineRef when identifier ends with #inline', () => {
    render(
      <ReferenceContext.Provider value={new ReferenceObject({})}>
        <RefLink identifier="foo#inline" />
      </ReferenceContext.Provider>
    );
    expect(screen.getByTestId('inline-ref')).toBeTruthy();
  });
});
