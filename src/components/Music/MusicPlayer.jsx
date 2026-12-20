import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useToast } from '../shared/Toast';
import FocusSounds from './FocusSounds';
import { parseMusicLink, fetchMusicTitle, spotifyItem, explainUnsupportedLink } from '../../utils/music';
import {
  canConnectSpotify, getClientId, setClientId, isSpotifyConnected, connectSpotify,
  disconnectSpotify, fetchSpotifyLibrary, SPOTIFY_REDIRECT_URI,
} from '../../services/spotify';

const KIND_LABEL = {
  track: 'Song', album: 'Album', playlist: 'Playlist', episode: 'Podcast episode',
  show: 'Podcast', artist: 'Artist', video: 'Video',
};
const TABS = [['playlists', 'Playlists'], ['albums', 'Albums'], ['podcasts', 'Podcasts']];

// Spotify / YouTube player that lives inside Swan.
// It stays mounted while hidden, so music keeps playing when you close the panel or change pages.
export default function MusicPlayer({ open, onClose }) {
  const showToast = useToast();
  const [now, setNow] = useLocalStorage('musicNow', null);          // what is playing
  const [links, setLinks] = useLocalStorage('musicLibrary', []);    // pasted links (YouTube etc.)

  // Spotify connection
  const desktop = canConnectSpotify();
  const [connected, setConnected] = useState(isSpotifyConnected);
  const [library, setLibrary] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [spotifyError, setSpotifyError] = useState('');
  const requested = useRef(false);
  const [tab, setTab] = useState('playlists');
  const [showSetup, setShowSetup] = useState(false);
  const [clientIdInput, setClientIdInput] = useState(getClientId);

  // Sounds (made by Swan) or Music (YouTube / Spotify links)
  const [panelTab, setPanelTab] = useLocalStorage('musicTab', 'sounds');

  // Connecting an account needs Spotify Premium (Spotify rule), so it's an optional extra
  const [showSpotify, setShowSpotify] = useLocalStorage('musicShowSpotify', false);

  // Signed in to Spotify inside Swan? Without it the player only plays 30-second previews.
  const webApi = typeof window !== 'undefined' ? window.electronAPI : null;
  const [spotifyWeb, setSpotifyWeb] = useState(null); // null = unknown, true / false
  const [signingIn, setSigningIn] = useState(false);
  const [frameVersion, setFrameVersion] = useState(0); // reloads the player after signing in
  useEffect(() => {
    if (!webApi?.spotifyWebStatus || !open) return;
    let alive = true;
    webApi.spotifyWebStatus().then(ok => { if (alive) setSpotifyWeb(!!ok); }).catch(() => {});
    return () => { alive = false; };
  }, [webApi, open]);
  const signInSpotifyWeb = async () => {
    setSigningIn(true);
    try {
      const ok = await webApi.spotifyWebLogin();
      setSpotifyWeb(!!ok);
      if (ok) {
        setFrameVersion(v => v + 1);
        showToast('Signed in to Spotify.', 'success');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const openInSpotifyApp = async () => {
    if (!now?.key) return;
    // pause the preview here so the two don't play at the same time
    setFrameVersion(v => v + 1);
    const where = await webApi.openSpotifyApp(now.key);
    if (where === 'app') showToast('Playing in the Spotify app', 'success');
    else if (where === 'web') showToast('Opened in your browser (Spotify app not found)');
  };

  // Pasted links (the main way: works with free Spotify and YouTube)
  const [link, setLink] = useState('');
  const [linkError, setLinkError] = useState('');

  const loadLibrary = useCallback(async () => {
    try {
      const data = await fetchSpotifyLibrary();
      setLibrary(data);
      setSpotifyError('');
    } catch (err) {
      setSpotifyError(err.message);
    } finally {
      setRefreshing(false);
    }
  }, []);
  const loading = refreshing || (connected && !library && !spotifyError);

  // Load the library the first time the panel opens while connected
  useEffect(() => {
    if (open && showSpotify && connected && !requested.current) {
      requested.current = true;
      loadLibrary();
    }
  }, [open, showSpotify, connected, loadLibrary]);

  const refresh = () => { setRefreshing(true); setSpotifyError(''); loadLibrary(); };

  const connect = async () => {
    if (!getClientId()) { setShowSetup(true); return; }
    setSpotifyError('');
    try {
      const ok = await connectSpotify();
      if (!ok) return;
      setConnected(true);
      setShowSetup(false);
      setLibrary(null);
      requested.current = true;
      loadLibrary();
      showToast('Spotify connected', 'success');
    } catch (err) {
      setSpotifyError(err.message);
    }
  };

  const saveClientIdAndConnect = (e) => {
    e.preventDefault();
    const id = clientIdInput.trim();
    if (!/^[0-9a-f]{32}$/i.test(id)) {
      setSpotifyError('That doesn\'t look like a Client ID (32 letters and numbers).');
      return;
    }
    setClientId(id);
    connect();
  };

  const disconnect = () => {
    disconnectSpotify();
    setConnected(false);
    setLibrary(null);
    setSpotifyError('');
    requested.current = false;
    showToast('Spotify disconnected');
  };

  const playSpotify = (entry) => setNow({ ...spotifyItem(entry.type, entry.id), title: entry.title });

  const copyRedirect = async () => {
    try { await navigator.clipboard.writeText(SPOTIFY_REDIRECT_URI); showToast('Copied'); } catch { /* select manually */ }
  };

  const addLink = async (e) => {
    e.preventDefault();
    const item = parseMusicLink(link);
    if (!item) {
      setLinkError(explainUnsupportedLink(link) || { title: 'Paste a Spotify or YouTube link (playlist, album, song, podcast or video).', steps: [] });
      return;
    }
    setLinkError('');
    setLink('');
    const existing = links.find(i => i.key === item.key);
    if (existing) { setNow(existing); return; }
    const fallback = `${item.provider === 'spotify' ? 'Spotify' : 'YouTube'} ${KIND_LABEL[item.kind] || ''}`.trim();
    const saved = { ...item, title: fallback, addedAt: new Date().toISOString() };
    setLinks(prev => [saved, ...prev]);
    setNow(saved);
    const title = await fetchMusicTitle(item);
    if (title) {
      setLinks(prev => prev.map(i => (i.key === item.key ? { ...i, title } : i)));
      setNow(prev => (prev?.key === item.key ? { ...prev, title } : prev));
    }
  };

  const removeLink = (key) => {
    setLinks(prev => prev.filter(i => i.key !== key));
    if (now?.key === key) setNow(null);
  };

  // Panel closed and no player to keep alive: render nothing (Swan's sounds play on their own)
  if (!open && !now) return null;
  const onMusic = panelTab === 'music';
  const tabIndex = open ? 0 : -1;
  const entries = library?.[tab] || [];

  return (
    <aside className={`music-panel${open ? '' : ' music-panel--hidden'}`} aria-label="Music" aria-hidden={!open}>
      <div className="music-head">
        <span className="music-title"><span aria-hidden="true">{'♫'}</span> Music</span>
        <button className="btn btn-ghost music-close" onClick={onClose} aria-label="Hide music (keeps playing)" title="Hide (keeps playing)" tabIndex={tabIndex}>
          &ndash;
        </button>
      </div>

      <div className="planner-seg music-tabs" role="tablist" aria-label="Music or sounds">
        <button type="button" role="tab" aria-selected={!onMusic} className={!onMusic ? 'on' : ''} onClick={() => setPanelTab('sounds')} tabIndex={tabIndex}>Focus sounds</button>
        <button type="button" role="tab" aria-selected={onMusic} className={onMusic ? 'on' : ''} onClick={() => setPanelTab('music')} tabIndex={tabIndex}>Music</button>
      </div>

      {!onMusic && <FocusSounds tabIndex={tabIndex} />}

      {/* the player stays loaded (and playing) even on the Sounds tab */}
      {now && (
        <iframe
          key={`${now.key}-${frameVersion}`}
          className={`music-frame${onMusic ? '' : ' music-frame--tucked'}`}
          title={now.title || 'Music player'}
          src={now.embed}
          height={now.height}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      )}

      {onMusic && (
        <>
      {/* ── Paste a link: the main way (free Spotify and YouTube) ── */}
      {!now && (
        <p className="music-empty">
          Paste a <b>YouTube</b> song, video or playlist link: it plays <b>full songs</b> right here.
          In YouTube press <b>Share &rarr; Copy</b>.
        </p>
      )}
      <form onSubmit={addLink} className="music-add">
        <input
          type="text" value={link}
          onChange={e => { setLink(e.target.value); setLinkError(''); }}
          placeholder="Paste a YouTube (or Spotify) link..." aria-label="YouTube or Spotify link" tabIndex={tabIndex}
        />
        <button type="submit" className="btn btn-primary" disabled={!link.trim()} tabIndex={tabIndex}>Play</button>
      </form>
      {linkError && (
        <div className={linkError.steps.length ? 'music-help' : 'music-error'} role="alert">
          <div>{linkError.title}</div>
          {linkError.steps.length > 0 && (
            <ol>{linkError.steps.map(step => <li key={step}>{step}</li>)}</ol>
          )}
        </div>
      )}
      {links.length > 0 && (
        <>
          <div className="planner-section-title" style={{ marginBottom: -4 }}>Your music</div>
          <ul className="music-list" aria-label="Your music">
            {links.map(item => (
              <li key={item.key} className={item.key === now?.key ? 'active' : ''}>
                <button type="button" className="music-item" onClick={() => setNow(item)} aria-current={item.key === now?.key} tabIndex={tabIndex}>
                  <span className={`music-badge ${item.provider}`}>{item.provider === 'spotify' ? 'Spotify' : 'YouTube'}</span>
                  <span className="music-item-title">{item.title}</span>
                  <span className="music-item-kind">{KIND_LABEL[item.kind] || item.kind}</span>
                </button>
                <button type="button" className="btn btn-ghost music-remove" onClick={() => removeLink(item.key)} aria-label={`Remove ${item.title}`} tabIndex={tabIndex}>&times;</button>
              </li>
            ))}
          </ul>
        </>
      )}
      {/* Free Spotify only plays 30-second previews in this player: offer the Spotify app */}
      {now?.provider === 'spotify' && webApi?.openSpotifyApp && (
        <div className="music-full">
          <p>Free Spotify plays only <b>30-second previews</b> here. For full songs, play it in the Spotify app.</p>
          <button type="button" className="btn btn-primary" onClick={openInSpotifyApp} tabIndex={tabIndex}>
            Open in Spotify app
          </button>
        </div>
      )}
      {now?.provider === 'spotify' && webApi?.spotifyWebLogin && spotifyWeb === false && (
        <p className="music-foot">
          Have Spotify Premium? <button type="button" className="music-link" onClick={signInSpotifyWeb} disabled={signingIn} tabIndex={tabIndex}>
            {signingIn ? 'Finish signing in…' : 'Sign in here'}
          </button> and songs play in full inside Swan.
        </p>
      )}
      {now?.provider === 'spotify' && spotifyWeb === true && (
        <p className="music-foot">Signed in to Spotify. With Premium, songs play in full here.</p>
      )}
      {now?.provider === 'spotify' && !webApi?.spotifyWebLogin && (
        <p className="music-foot">Hearing only 30 seconds? Press the sign-in button inside the Spotify player once.</p>
      )}

      {/* ── Optional: connect a Spotify Premium account ── */}
      {desktop && (
        <button className="dash-open-link music-links-toggle" onClick={() => setShowSpotify(v => !v)} aria-expanded={showSpotify} tabIndex={tabIndex}>
          {showSpotify ? '\u25BE' : '\u25B8'} Have Spotify Premium? Connect your account
        </button>
      )}

      {/* ── Spotify account ── */}
      {desktop && showSpotify && !connected && !showSetup && (
        <div className="spotify-connect">
          <button className="spotify-btn" onClick={connect} tabIndex={tabIndex}>
            <SpotifyMark /> Connect Spotify
          </button>
          <p>Shows your playlists, albums and podcasts. Spotify only allows this for <b>Premium</b> accounts.</p>
        </div>
      )}

      {desktop && showSpotify && !connected && showSetup && (
        <form className="spotify-setup" onSubmit={saveClientIdAndConnect}>
          <div className="spotify-setup-title">One-time setup (about 2 minutes)</div>
          <ol>
            <li>
              Open the <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer" tabIndex={tabIndex}>Spotify Developer Dashboard</a>,
              sign in with your Spotify account and press <b>Create app</b>.
            </li>
            <li>
              Name it <b>Swan</b>, tick <b>Web API</b>, and add this <b>Redirect URI</b>:
              <span className="spotify-copy">
                <code>{SPOTIFY_REDIRECT_URI}</code>
                <button type="button" className="btn" onClick={copyRedirect} tabIndex={tabIndex}>Copy</button>
              </span>
            </li>
            <li>Save, then copy the app's <b>Client ID</b> and paste it here:</li>
          </ol>
          <input
            type="text" value={clientIdInput} onChange={e => { setClientIdInput(e.target.value); setSpotifyError(''); }}
            placeholder="Client ID" aria-label="Spotify Client ID" tabIndex={tabIndex}
          />
          <div className="spotify-setup-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setShowSetup(false)} tabIndex={tabIndex}>Cancel</button>
            <button type="submit" className="spotify-btn" tabIndex={tabIndex}><SpotifyMark /> Save and connect</button>
          </div>
          <p className="music-foot">
            Spotify rules: the account that creates the app needs <b>Spotify Premium</b>, and every person who connects
            (you too) must be added under <b>User Management</b> (up to 5 people).
          </p>
        </form>
      )}

      {desktop && showSpotify && connected && (
        <div className="spotify-lib">
          <div className="spotify-lib-head">
            <span><SpotifyMark /> {library?.name ? library.name : 'Spotify'}</span>
            <span style={{ display: 'flex', gap: 4 }}>
              <button className="btn btn-ghost music-remove" onClick={refresh} disabled={loading} aria-label="Refresh your library" title="Refresh" tabIndex={tabIndex}>{'↻'}</button>
              <button className="btn btn-ghost music-remove" onClick={disconnect} tabIndex={tabIndex}>Disconnect</button>
            </span>
          </div>
          <div className="planner-seg music-tabs" role="tablist" aria-label="Your Spotify library">
            {TABS.map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)} tabIndex={tabIndex}>
                {label}{library ? ` ${library[id].length}` : ''}
              </button>
            ))}
          </div>
          {loading && <p className="music-foot">Loading your library...</p>}
          {!loading && library && entries.length === 0 && (
            <p className="music-foot">Nothing here yet. {tab === 'podcasts' ? 'Follow a podcast in Spotify and press ↻.' : `Save some ${tab} in Spotify and press ↻.`}</p>
          )}
          <ul className="music-list spotify-list" aria-label={tab}>
            {entries.map(entry => {
              const key = `spotify:${entry.type}:${entry.id}`;
              return (
                <li key={key} className={now?.key === key ? 'active' : ''}>
                  <button type="button" className="music-item" onClick={() => playSpotify(entry)} aria-current={now?.key === key} tabIndex={tabIndex}>
                    {entry.image ? <img src={entry.image} alt="" className="spotify-thumb" /> : <span className="spotify-thumb" />}
                    <span className="spotify-text">
                      <span className="music-item-title">{entry.title}</span>
                      <span className="music-item-kind">{entry.subtitle}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {showSpotify && spotifyError && (
        <div className="music-error" role="alert">
          {spotifyError}
          {connected && <> <button className="dash-open-link" onClick={disconnect}>Connect again</button></>}
        </div>
      )}

        </>
      )}
    </aside>
  );
}

function SpotifyMark() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="12" fill="currentColor" opacity="0.18" />
      <path d="M6.5 9.2c3.8-1.1 8-.8 11.2 1M7.2 12.3c3.1-.8 6.4-.5 9 .9M7.8 15.2c2.5-.6 4.9-.4 7 .7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}
