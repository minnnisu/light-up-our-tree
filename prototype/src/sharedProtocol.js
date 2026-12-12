export const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function roomIdFromPath(path, prefix = '/tree/') {
  if (!path.startsWith(prefix)) return null;
  const id = path.slice(prefix.length);
  return uuidV4.test(id) ? id : null;
}
