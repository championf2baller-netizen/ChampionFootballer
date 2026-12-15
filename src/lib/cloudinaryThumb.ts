// Rewrite Cloudinary delivery URLs to request a right-sized, auto-format,
// auto-quality variant instead of the original upload (which can be 15MB
// served into an avatar slot). Non-Cloudinary URLs and URLs that already
// carry a transformation are returned unchanged, so visuals stay identical.

const CLOUDINARY_UPLOAD_RE =
  /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/(?:image|video)\/upload\/)(.+)$/;

// A path segment that already looks like a Cloudinary transformation,
// e.g. "w_200,h_200,c_fill" or "q_auto".
const TRANSFORM_SEGMENT_RE =
  /(^|,)(w|h|c|q|f|e|g|r|dpr|ar|fl|o|b|x|y|z|a|t|l|u|so|eo|du|vc|ac|br|fps|sp)_/;

export function cloudinaryThumb<T>(url: T, width: number): T {
  if (!url || typeof url !== 'string') return url;
  const match = url.match(CLOUDINARY_UPLOAD_RE);
  if (!match) return url;
  const [, prefix, rest] = match;
  const firstSegment = rest.split('/')[0] || '';
  // Version segment (v1234567890) or folder/public-id means no transform yet.
  if (TRANSFORM_SEGMENT_RE.test(firstSegment)) return url;
  return `${prefix}w_${width},q_auto,f_auto,c_fill/${rest}` as T;
}
