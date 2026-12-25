export const DEFAULT_HEADER_TITLE = 'username@github';

/**
 * "username" is Studio's placeholder, but anyone can register it on GitHub.
 */
export function isPlaceholderUser(user) {
  return typeof user === 'string' && user.trim().toLowerCase() === 'username';
}

/**
 * GitHub username from a card title such as "alice@github". Returns an empty
 * string when the title is blank or still has the placeholder.
 */
export function usernameFromTitle(title) {
  if (typeof title !== 'string') return '';
  const user = title.split('@')[0].trim();
  return isPlaceholderUser(user) ? '' : user;
}
