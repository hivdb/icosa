import {describe, expect, it} from 'vitest';
import {getYoutubeId} from '../../../src/utils/youtube-url';

describe('getYoutubeId', () => {
  it.each([
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?t=10',
    '//m.youtube.com/embed/dQw4w9WgXcQ'
  ])('finds the ID in %s', url => {
    expect(getYoutubeId(url)).toBe('dQw4w9WgXcQ');
  });

  it.each(['logo.png', 'https://example.com/watch?v=dQw4w9WgXcQ'])(
    'ignores %s',
    url => expect(getYoutubeId(url)).toBeNull()
  );
});
