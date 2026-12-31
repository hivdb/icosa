let siteTitle = '';

/**
 * Tell the name of the website, once before it renders. It becomes the last part
 * of every title.
 *
 * @param title - Such as "HIV Drug Resistance Database"
 */
export function setSiteTitle(title: string): void {
  siteTitle = title;
}

/**
 * Set the document title: "<title> - <name of the website>".
 *
 * @param title - Title of the page. Without one, it is only the name of the website.
 */
export default function setTitle(title?: string): void {
  document.title = [title, siteTitle].filter(Boolean).join(' - ');
}
