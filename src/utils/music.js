// Turns a Spotify or YouTube link into an embeddable player.
// Returns null when the link isn't one we can play.

const SPOTIFY_TYPES = ['track', 'album', 'playlist', 'episode', 'show', 'artist'];

export function parseMusicLink(input) {
  const text = String(input || '').trim();
  if (!text) return null;

  // spotify:playlist:ID  (copied from the Spotify app)
  const uri = text.match(/^spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]+)$/);
  if (uri) return spotifyItem(uri[1], uri[2]);

  let url;
  try { url = new URL(text.startsWith('http') ? text : `https://${text}`); } catch { return null; }
  const host = url.hostname.replace(/^www\.|^m\./, '');

  if (host === 'open.spotify.com') {
    // /playlist/ID, /intl-fr/playlist/ID, /embed/playlist/ID
    const parts = url.pathname.split('/').filter(Boolean).filter(p => !p.startsWith('intl-') && p !== 'embed');
    const [type, id] = parts;
    if (SPOTIFY_TYPES.includes(type) && /^[A-Za-z0-9]+$/.test(id || '')) return spotifyItem(type, id);
    return null;
  }

  if (host === 'youtu.be') {
    const id = url.pathname.slice(1).split('/')[0];
    return validYouTubeId(id) ? youtubeVideo(id) : null;
  }

  if (host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
    const list = url.searchParams.get('list');
    const v = url.searchParams.get('v');
    if (v && validYouTubeId(v)) return youtubeVideo(v, list);
    const m = url.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/);
    if (m) return youtubeVideo(m[1]);
    if (list && /^[A-Za-z0-9_-]+$/.test(list)) return youtubePlaylist(list);
    return null;
  }

  return null;
}

// For links we recognise but can't play, explain why and what to do instead
export function explainUnsupportedLink(input) {
  const text = String(input || '').trim();
  if (/open\.spotify\.com\/(intl-[a-z]+\/)?collection\b|^spotify:(user:[^:]+:)?collection\b/i.test(text)) {
    return {
      title: "Spotify doesn't let Liked Songs play outside its own app.",
      steps: [
        'In the Spotify app, open Liked Songs.',
        'Click one song, press Ctrl + A to select all, then right-click → Add to playlist → New playlist.',
        'Open the new playlist → ⋯ → Share → Copy link to playlist, and paste that link here.',
      ],
    };
  }
  if (/open\.spotify\.com\/(intl-[a-z]+\/)?user\//i.test(text)) {
    return { title: 'That is a Spotify profile link. Open one of the playlists on that profile and copy its link instead.', steps: [] };
  }
  return null;
}

function validYouTubeId(id) {
  return /^[A-Za-z0-9_-]{11}$/.test(id || '');
}

export function spotifyItem(type, id) {
  const tall = ['album', 'playlist', 'show', 'artist'].includes(type);
  return {
    key: `spotify:${type}:${id}`,
    provider: 'spotify',
    kind: type,
    link: `https://open.spotify.com/${type}/${id}`,
    embed: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`,
    height: tall ? 352 : 152,
  };
}

function youtubeVideo(id, list) {
  const params = list ? `?list=${encodeURIComponent(list)}` : '';
  return {
    key: list ? `youtube:list:${list}:${id}` : `youtube:video:${id}`,
    provider: 'youtube',
    kind: list ? 'playlist' : 'video',
    link: `https://www.youtube.com/watch?v=${id}${list ? `&list=${encodeURIComponent(list)}` : ''}`,
    embed: `https://www.youtube-nocookie.com/embed/${id}${params}`,
    height: 203,
  };
}

function youtubePlaylist(list) {
  return {
    key: `youtube:list:${list}`,
    provider: 'youtube',
    kind: 'playlist',
    link: `https://www.youtube.com/playlist?list=${encodeURIComponent(list)}`,
    embed: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}`,
    height: 203,
  };
}

// Best-effort title lookup (Spotify and YouTube both offer a public oEmbed endpoint)
export async function fetchMusicTitle(item) {
  const endpoint = item.provider === 'spotify'
    ? `https://open.spotify.com/oembed?url=${encodeURIComponent(item.link)}`
    : `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(item.link)}`;
  try {
    const res = await fetch(endpoint);
    if (!res.ok) return null;
    const data = await res.json();
    return data.title || null;
  } catch {
    return null;
  }
}
