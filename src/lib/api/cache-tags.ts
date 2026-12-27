const MAX_TAG_LENGTH = 256;

function shortHash(value: string): string {
  let h = 5381;
  for (let i = 0; i < value.length; i++) {
    h = ((h << 5) + h + value.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}

export function cacheTag(prefix: string, value: string | number): string {
  const encoded = encodeURIComponent(String(value));
  const tag = `${prefix}:${encoded}`;

  return tag.length <= MAX_TAG_LENGTH ? tag : `${prefix}:h${shortHash(String(value))}`;
}
