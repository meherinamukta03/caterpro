/**
 * ImgBB Direct Image URL for the Feastify hero banner.
 * Source share page: https://ibb.co.com/GQQZdR3Z
 */
export const HERO_IMAGE_URL =
  'https://i.ibb.co.com/7tt3SKN3/Screenshot-2026-12-20-205437.png';

export const HERO_IMAGE_ALT =
  'Elegant catering food presentation on a warm, luxuriously styled event dining table';

export const IMGBB_IMAGE_HOSTNAMES = ['i.ibb.co', 'i.ibb.co.com'] as const;

export function isConfiguredImageUrl(value: string): boolean {
  return /^https:\/\/[^\s]+\.[a-z]{2,}(\/|$)/i.test(value);
}

export function isImgBBDirectImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      IMGBB_IMAGE_HOSTNAMES.some((hostname) => url.hostname === hostname) &&
      url.pathname.length > 1
    );
  } catch {
    return false;
  }
}
