/* Video lives on Vimeo (G9): a row carries a video ref, never a URL.
 * Ref = "<id>" or "<id>/<hash>". Unlisted videos need the hash: the player refuses them without it. */

export const VIMEO_PLAYER = 'https://player.vimeo.com/video/';

const HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
/** Same pattern as the SQL checks (parts, meetups, meetup_occurrences). */
export const VIMEO_REF = /^[0-9]+(?:\/[0-9a-f]+)?$/;
const HASH = /^[0-9a-f]+$/i;

// The share link, the unlisted link with its hash, the player link (?h=hash), the manage link.
const SHARE = /^\/(\d+)(?:\/([0-9a-f]+))?\/?$/i;
const PLAYER = /^\/video\/(\d+)/;
const MANAGE = /^\/manage\/videos\/(\d+)/;

const ref = (id: string, hash: string | null | undefined): string => (hash ? `${id}/${hash.toLowerCase()}` : id);

function refOfUrl(url: URL): string | null {
  const share = SHARE.exec(url.pathname);
  if (share?.[1]) return ref(share[1], share[2]);
  const player = PLAYER.exec(url.pathname);
  if (player?.[1]) {
    const hash = url.searchParams.get('h');
    if (hash !== null && !HASH.test(hash)) return null;
    return ref(player[1], hash);
  }
  return MANAGE.exec(url.pathname)?.[1] ?? null;
}

/* The video ref inside whatever the admin pasted (link or ref), or null when it is not a Vimeo video. */
export function vimeoRefOf(typed: string): string | null {
  const trimmed = typed.trim();
  if (VIMEO_REF.test(trimmed.toLowerCase())) return trimmed.toLowerCase();

  let url: URL;
  try {
    url = new URL(SCHEME.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
  return HOSTS.has(url.hostname) ? refOfUrl(url) : null;
}

/* dnt=1: Vimeo keeps no session or analytics on the reader (privacy). h = unlisted hash. */
export function vimeoPlayerUrl(videoRef: string): string {
  const [id, hash] = videoRef.split('/');
  return `${VIMEO_PLAYER}${id}?${hash ? `h=${hash}&` : ''}dnt=1`;
}

const OEMBED = 'https://vimeo.com/api/oembed.json';

/* Wide enough for the card's poster; Vimeo scales the thumbnail to it. */
const THUMBNAIL_WIDTH = 1280;

export interface VimeoMeta {
  title: string;
  /** Width ÷ height. */
  aspect: number;
  /** Seconds. */
  duration: number;
  thumbnailUrl: string;
}

/* Vimeo will not hand the video over: private, deleted, or embedding this domain is not allowed. */
export class VimeoRefusal extends Error {
  constructor(public readonly status: number) {
    super(`Vimeo refused the video: ${status}`);
    this.name = 'VimeoRefusal';
  }
}

interface OEmbed {
  title: string;
  width: number;
  height: number;
  duration: number;
  thumbnail_url: string;
}

const oembedUrl = (id: string): string =>
  `${OEMBED}?url=${encodeURIComponent(`https://vimeo.com/${id}`)}&width=${THUMBNAIL_WIDTH}`;

export async function fetchVimeoMeta(id: string): Promise<VimeoMeta> {
  const response = await fetch(oembedUrl(id));
  if (response.status === 403 || response.status === 404) throw new VimeoRefusal(response.status);
  if (!response.ok) throw new Error(`Vimeo answered ${response.status}`);

  const body = (await response.json()) as OEmbed;
  return {
    title: body.title,
    aspect: body.width / body.height,
    duration: body.duration,
    thumbnailUrl: body.thumbnail_url,
  };
}

/* Poster copy (bucket) comes with Storage; not wired yet. */
