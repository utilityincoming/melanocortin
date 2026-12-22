export const editorialAuthor = 'melanocortin.com editorial';

/** The site's X account, as "@name". Emitted as twitter:site once there is one. */
export const xAccount: `@${string}` | undefined = undefined;

export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
