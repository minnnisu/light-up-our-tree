export const WISH_KIND = 'tree-wish';
export const WISH_LIMIT = 32;
export const wishPatterns = [
  { id: 'stars', label: '별' },
  { id: 'leaves', label: '잎사귀' },
  { id: 'hearts', label: '하트' },
];

const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' });
const encoder = new TextEncoder();
export const wishCharacters = text => Array.from(segmenter.segment(text), part => part.segment);
export const normalizeWish = text => text.trim().replace(/\s+/gu, ' ');

export function validWish(wish) {
  if (!wish || typeof wish.text !== 'string' || !wishPatterns.some(pattern => pattern.id === wish.pattern)) return false;
  const text = normalizeWish(wish.text);
  return text.length > 0 && encoder.encode(text).length <= 256
    && !/\p{Cc}/u.test(text) && wishCharacters(text).length <= WISH_LIMIT;
}
