import {afterEach, describe, expect, it} from 'vitest';
import setTitle, {setSiteTitle} from '../src/set-title';

describe('setTitle', () => {
  afterEach(() => setSiteTitle(''));

  it('adds the name of the website', () => {
    setSiteTitle('HIV Drug Resistance Database');
    setTitle('Home');
    expect(document.title).toBe('Home - HIV Drug Resistance Database');
    setTitle();
    expect(document.title).toBe('HIV Drug Resistance Database');
  });

  it('only shows the title if the website has no name', () => {
    setTitle('Home');
    expect(document.title).toBe('Home');
  });
});
