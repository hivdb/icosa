const YOUTUBE_URL = new RegExp([
  /^(?:(?:https?:)?\/\/)?(?:www\.)?(?:m\.)?/,
  /(?:youtu(?:be)?\.com\/(?:v\/|embed\/|watch(?:\/|\?v=))|youtu\.be\/)/,
  /((?:\w|-){11})(?:\S+)?$/
].map(({source}) => source).join(''));

/** Returns the video ID of a YouTube address, or null for other addresses. */
export function getYoutubeId(url: string): string | null {
  return YOUTUBE_URL.exec(url)?.[1] ?? null;
}
