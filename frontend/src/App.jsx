import React, { useEffect, useState, useMemo } from "react";
import { getDemoResponses, getDemoTopTracks } from "./demoData";

// spotify oauth and backend configuration
const CLIENT_ID = "9515b94349c74337bd2199ce4cb16f6c";

// redirect uri for oauth callback, can be overridden via env variable
const REDIRECT_URI =
  import.meta.env.VITE_REDIRECT_URI ||
  "http://127.0.0.1:5173/callback";

// spotify api scopes required for the app
const SCOPES =
  "user-top-read user-read-recently-played playlist-read-private playlist-read-collaborative user-read-email user-read-private";

// backend api base url, can be overridden via env variable
const BACKEND_BASE =
  import.meta.env.VITE_BACKEND_BASE ||
  "http://127.0.0.1:3001";

// build spotify oauth authorization url with required parameters
function buildAuthUrl() {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
    show_dialog: "true", // Force user to see login screen even if previously approved
  });
  return `https://accounts.spotify.com/authorize?${params.toString()}`;
}

// format large numbers with K or M suffix for display
function formatNumber(n) {
  if (n == null) return "-";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(n);
}

// a shareable path so the demo survives refreshes and can be linked directly
const DEMO_PATH = "/demo";

const REPO_URL = "https://github.com/nakulpatel0306/spotify-echo-app";

const TIME_RANGES = [
  ["short_term", "Last 4 weeks"],
  ["medium_term", "Last 6 months"],
  ["long_term", "All time"],
];

// format iso date string to short format like "Jan 15, 9:41 PM"
function humanDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// format an hour of the day like "9 PM"
function hourLabel(hour) {
  const d = new Date(2000, 0, 1, hour);
  return d.toLocaleTimeString(undefined, { hour: "numeric" });
}

function imageUrl(images) {
  return images?.[1]?.url || images?.[0]?.url || images?.[2]?.url || null;
}

// get stored access and refresh tokens from localStorage
function getStoredTokens() {
  const accessToken = localStorage.getItem("spotify_access_token");
  const refreshToken = localStorage.getItem("spotify_refresh_token");
  return { accessToken, refreshToken };
}

// save access and refresh tokens to localStorage
function setStoredTokens(accessToken, refreshToken) {
  if (accessToken) localStorage.setItem("spotify_access_token", accessToken);
  if (refreshToken) localStorage.setItem("spotify_refresh_token", refreshToken);
}

// remove all stored tokens from localStorage
function clearStoredTokens() {
  localStorage.removeItem("spotify_access_token");
  localStorage.removeItem("spotify_refresh_token");
}

// lock to prevent multiple simultaneous token refresh requests
let refreshPromise = null;

// call backend to refresh an expired access token
async function refreshToken(refreshToken) {
  const res = await fetch(`${BACKEND_BASE}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!res.ok) {
    throw new Error("Failed to refresh token");
  }
  return res.json();
}

// make authenticated request to spotify api, automatically refresh token if expired
async function spotifyFetch(token, path, onTokenUpdate) {
  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  
  // if token expired, try to refresh it and retry the request
  if (res.status === 401 && onTokenUpdate) {
    const { refreshToken: storedRefreshToken } = getStoredTokens();
    if (storedRefreshToken) {
      try {
        // reuse existing refresh promise if refresh is already in progress
        if (!refreshPromise) {
          refreshPromise = refreshToken(storedRefreshToken);
        }
        const newTokenData = await refreshPromise;
        
        const newAccessToken = newTokenData.access_token;
        const newRefreshToken = newTokenData.refresh_token || storedRefreshToken;
        setStoredTokens(newAccessToken, newRefreshToken);
        onTokenUpdate(newAccessToken);
        
        // clear refresh promise after successful refresh
        refreshPromise = null;
        
        // retry the original request with the new token
        const retryRes = await fetch(`https://api.spotify.com/v1${path}`, {
          headers: { Authorization: `Bearer ${newAccessToken}` },
        });
        if (!retryRes.ok) {
          throw new Error("unauthorized");
        }
        return retryRes.json();
      } catch (refreshErr) {
        refreshPromise = null; // clear on error so next attempt can retry
        throw new Error("unauthorized");
      }
    }
  }
  
  if (res.status === 401) throw new Error("unauthorized");
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`spotify error: ${res.status} ${txt}`);
  }
  return res.json();
}

/* ────────────── Brand ────────────── */

// a source dot with two fading wavefronts, the "echo"
function Brand({ size = "md" }) {
  return (
    <span className={`brand brand-${size}`}>
      <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="9" cy="16" r="4.5" fill="currentColor" />
        <path
          d="M14.2 8.6A9 9 0 0 1 14.2 23.4"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M17.6 3.7A15 15 0 0 1 17.6 28.3"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          opacity="0.45"
        />
      </svg>
      <span className="brand-word">echo</span>
    </span>
  );
}

function Attribution({ demo }) {
  return (
    <footer className="site-footer">
      <span>
        {demo
          ? "Sample data, not from a real Spotify account."
          : "Data from the Spotify Web API."}{" "}
        Echo isn't affiliated with or endorsed by Spotify.
      </span>
      <a href={REPO_URL} target="_blank" rel="noreferrer">
        Source on GitHub
      </a>
    </footer>
  );
}

/* ────────────── Login screen ────────────── */

function LoginScreen({ onDemo }) {
  const preview = getDemoTopTracks("short_term").slice(0, 4);

  return (
    <div className="landing">
      <div className="landing-ripples" aria-hidden="true" />
      <header className="landing-top">
        <Brand />
      </header>

      <main className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow">Listening stats for Spotify</p>
          <h1 className="landing-title">
            Your listening, <span>played back.</span>
          </h1>
          <p className="landing-sub">
            Echo turns your Spotify history into one page: the tracks and
            artists on repeat, the genres underneath them, and the hours you
            listen most.
          </p>
          <div className="landing-actions">
            <button
              className="btn primary"
              onClick={() => {
                window.location.href = buildAuthUrl();
              }}
            >
              Log in with Spotify
            </button>
            <button className="btn secondary" onClick={onDemo}>
              See a demo <span aria-hidden="true">→</span>
            </button>
          </div>
          <p className="landing-note">
            While Echo is in Spotify's development mode, login is open to
            approved accounts only. The demo opens the full dashboard with a
            sample listener.
          </p>
        </div>

        <div className="landing-preview">
          <div className="preview-head">
            <span className="tag">Sample listener</span>
            <span className="muted mini">Top tracks · last 4 weeks</span>
          </div>
          <ol className="preview-list">
            {preview.map((t, i) => (
              <li key={t.id}>
                <span className="rank">{i + 1}</span>
                <img src={imageUrl(t.album.images)} alt="" className="thumb" />
                <span className="meta">
                  <span className="primary">{t.name}</span>
                  <span className="secondary">
                    {t.artists.map((a) => a.name).join(", ")}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <button className="preview-foot" onClick={onDemo}>
            Open the demo <span aria-hidden="true">→</span>
          </button>
        </div>
      </main>

      <Attribution />
    </div>
  );
}

/* ────────────── Shared states ────────────── */

function StatusScreen({ title, children, actions }) {
  return (
    <div className="center-screen">
      <div className="status-card">
        <Brand size="sm" />
        {title && <h1 className="status-title">{title}</h1>}
        <div className="status-body">{children}</div>
        {actions && <div className="status-actions">{actions}</div>}
      </div>
    </div>
  );
}

function EmptyNote({ children }) {
  return <p className="empty-note">{children}</p>;
}

/* ────────────── Callback (token exchange) ────────────── */

// handle oauth callback from spotify, exchange code for tokens
function CallbackScreen({ onToken }) {
  const [status, setStatus] = useState("Connecting to Spotify…");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    function fail(message) {
      setStatus(message);
      setFailed(true);
    }

    async function run() {
      try {
        // extract authorization code from url query parameters
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");
        // spotify sends ?error=access_denied when the user cancels the consent screen
        if (url.searchParams.get("error")) {
          fail("Spotify login was cancelled, so Echo has nothing to show yet.");
          return;
        }
        if (!code) {
          fail("This link is missing Spotify's login code.");
          return;
        }

        // exchange code for tokens via backend
        const res = await fetch(`${BACKEND_BASE}/auth/callback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, redirectUri: REDIRECT_URI }),
        });

        if (!res.ok) {
          const text = await res.text();
          console.error("token exchange failed", res.status, text);
          let errorMsg = `Couldn't finish logging in (${res.status})`;
          try {
            const errorData = JSON.parse(text);
            errorMsg += `: ${errorData.error || text}`;
          } catch {
            errorMsg += ".";
          }
          fail(errorMsg);
          return;
        }

        const data = await res.json();
        if (!data.access_token) {
          console.error("no access token in response", data);
          fail("Spotify didn't return an access token.");
          return;
        }

        // store both access and refresh tokens in localStorage
        setStoredTokens(data.access_token, data.refresh_token);
        onToken(data.access_token);

        // clean up url by removing the code parameter
        window.history.replaceState({}, "", "/");
      } catch (err) {
        console.error("Callback error:", err);
        fail(`Couldn't reach Echo's server: ${err.message || "unknown error"}`);
      }
    }

    run();
  }, [onToken]);

  return (
    <StatusScreen
      title={failed ? "Login didn't go through" : null}
      actions={
        failed && (
          <a className="btn primary" href="/">
            Back to Echo
          </a>
        )
      }
    >
      {!failed && <span className="loader" aria-hidden="true" />}
      <p>{status}</p>
    </StatusScreen>
  );
}

/* ────────────── Dashboard ────────────── */

// main dashboard component displaying user's spotify data
function Dashboard({ token, demo, onLogout, onTokenUpdate, onDemo }) {
  const [timeRange, setTimeRange] = useState("short_term");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [profile, setProfile] = useState(null);
  const [topTracks, setTopTracks] = useState([]);
  const [topArtists, setTopArtists] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [recent, setRecent] = useState([]);
  const [currentToken, setCurrentToken] = useState(token);

  // update current token when prop changes
  useEffect(() => {
    setCurrentToken(token);
  }, [token]);

  // fetch all spotify data when token or time range changes
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError("");

        // the demo resolves the same five responses from bundled data
        const [me, tracks, artists, playlistsRes, recentRes] = demo
          ? getDemoResponses(timeRange)
          : await Promise.all([
              spotifyFetch(currentToken, "/me", (newToken) => {
                if (!cancelled) {
                  setCurrentToken(newToken);
                  if (onTokenUpdate) onTokenUpdate(newToken);
                }
              }),
              spotifyFetch(
                currentToken,
                `/me/top/tracks?time_range=${timeRange}&limit=15`,
                (newToken) => {
                  if (!cancelled) {
                    setCurrentToken(newToken);
                    if (onTokenUpdate) onTokenUpdate(newToken);
                  }
                }
              ),
              spotifyFetch(
                currentToken,
                `/me/top/artists?time_range=${timeRange}&limit=15`,
                (newToken) => {
                  if (!cancelled) {
                    setCurrentToken(newToken);
                    if (onTokenUpdate) onTokenUpdate(newToken);
                  }
                }
              ),
              spotifyFetch(
                currentToken,
                "/me/playlists?limit=20",
                (newToken) => {
                  if (!cancelled) {
                    setCurrentToken(newToken);
                    if (onTokenUpdate) onTokenUpdate(newToken);
                  }
                }
              ),
              spotifyFetch(
                currentToken,
                "/me/player/recently-played?limit=25",
                (newToken) => {
                  if (!cancelled) {
                    setCurrentToken(newToken);
                    if (onTokenUpdate) onTokenUpdate(newToken);
                  }
                }
              ),
            ]);

        // don't update state if component unmounted
        if (cancelled) return;

        setProfile(me);
        setTopTracks(tracks.items || []);
        setTopArtists(artists.items || []);
        setPlaylists(playlistsRes.items || []);
        setRecent(recentRes.items || []);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        // if unauthorized, trigger logout to force re-authentication
        if (String(err).includes("unauthorized")) {
          onLogout();
          return;
        }
        // in development mode spotify answers 403 for accounts not on the app's allowlist
        setError(
          String(err).includes("spotify error: 403") ? "not-approved" : "failed"
        );
        setLoading(false);
      }
    }

    load();
    // cleanup function to prevent state updates after unmount
    return () => {
      cancelled = true;
    };
  }, [currentToken, demo, timeRange, attempt, onLogout, onTokenUpdate]);

  // extract display name and avatar from profile, with fallbacks
  const displayName =
    profile?.display_name || profile?.id || "Spotify listener";
  const avatar = imageUrl(profile?.images);
  const rangeLabel = TIME_RANGES.find(([value]) => value === timeRange)[1];

  // estimate listening minutes based on number of recent plays (rough estimate: 3.5 min per track)
  const recentMinutesEstimate = useMemo(() => {
    if (!recent || !recent.length) return null;
    return Math.round(recent.length * 3.5);
  }, [recent]);

  // count unique artists in recent listening history
  const uniqueRecentArtists = useMemo(() => {
    const set = new Set();
    (recent || []).forEach((item) => {
      (item.track?.artists || []).forEach((a) => set.add(a.name));
    });
    return set.size || null;
  }, [recent]);

  // find the most frequently appearing album in top tracks
  const mostPlayedAlbum = useMemo(() => {
    if (!topTracks.length) return null;
    const map = new Map();
    topTracks.forEach((t) => {
      const album = t.album;
      if (!album) return;
      const id = album.id || album.name;
      if (!id) return;
      if (!map.has(id)) {
        map.set(id, {
          name: album.name,
          count: 0,
          img: imageUrl(album.images),
          artists: (t.artists || []).map((a) => a.name).join(", "),
        });
      }
      map.get(id).count += 1;
    });
    let best = null;
    map.forEach((val) => {
      if (!best || val.count > best.count) best = val;
    });
    return best;
  }, [topTracks]);

  // extract top 5 genres from top artists, sorted by frequency
  const topGenres = useMemo(() => {
    if (!topArtists.length) return [];
    const counts = new Map();
    topArtists.forEach((a) => {
      (a.genres || []).forEach((g) => {
        counts.set(g, (counts.get(g) || 0) + 1);
      });
    });
    const arr = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    return arr.map(([g]) => g);
  }, [topArtists]);

  // create 24-hour histogram of listening activity from recent plays
  const listeningByHour = useMemo(() => {
    const buckets = Array(24).fill(0);
    (recent || []).forEach((item) => {
      if (!item.played_at) return;
      const d = new Date(item.played_at);
      const hour = d.getHours();
      buckets[hour] += 1;
    });
    return buckets;
  }, [recent]);

  // find max value in histogram for scaling chart bars
  const maxBucket = useMemo(
    () => listeningByHour.reduce((m, v) => (v > m ? v : m), 0) || 1,
    [listeningByHour]
  );
  const peakHour = listeningByHour.indexOf(maxBucket);

  // only the first load takes over the screen; range switches refresh in place
  if (loading && !profile) {
    return (
      <StatusScreen>
        <span className="loader" aria-hidden="true" />
        <p>Loading your listening…</p>
      </StatusScreen>
    );
  }

  if (error === "not-approved") {
    return (
      <StatusScreen
        title="This account isn't approved yet"
        actions={
          <>
            <button className="btn primary" onClick={onDemo}>
              See the demo
            </button>
            <button className="btn secondary" onClick={onLogout}>
              Log out
            </button>
          </>
        }
      >
        <p>
          Echo is in Spotify's development mode, which only lets accounts on
          its approved list read their stats. The demo shows the full dashboard
          with a sample listener.
        </p>
      </StatusScreen>
    );
  }

  if (error) {
    return (
      <StatusScreen
        title="Couldn't load your listening"
        actions={
          <>
            <button
              className="btn primary"
              onClick={() => setAttempt((n) => n + 1)}
            >
              Try again
            </button>
            <button className="btn secondary" onClick={onLogout}>
              Log in again
            </button>
          </>
        }
      >
        <p>Spotify didn't answer as expected. Give it a moment and retry.</p>
      </StatusScreen>
    );
  }

  return (
    <div className="app-shell">
      {demo && (
        <div className="demo-banner" role="status">
          <p>
            <strong>Demo</strong>
            <span>
              You're viewing a sample listener with invented listening history.
            </span>
          </p>
          <button className="btn small" onClick={onLogout}>
            Back to login
          </button>
        </div>
      )}

      {/* top bar */}
      <header className="app-header">
        <Brand />
        <div className="range-switch" role="group" aria-label="Time range">
          {TIME_RANGES.map(([value, label]) => (
            <button
              key={value}
              className={timeRange === value ? "active" : ""}
              aria-pressed={timeRange === value}
              onClick={() => setTimeRange(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <button className="btn ghost header-exit" onClick={onLogout}>
          {demo ? "Exit demo" : "Log out"}
        </button>
      </header>

      <main className={`app-main ${loading ? "is-refreshing" : ""}`}>
        {/* account + small stats */}
        <section className="overview">
          <div className="card profile-card">
            {avatar ? (
              <img src={avatar} alt="" className="profile-avatar" />
            ) : (
              <div className="profile-avatar placeholder" aria-hidden="true">
                {displayName.charAt(0)}
              </div>
            )}
            <div className="profile-text">
              <div className="label">Account</div>
              <div className="profile-name">{displayName}</div>
              <div className="muted mini">
                {[
                  profile?.product &&
                    profile.product.charAt(0).toUpperCase() +
                      profile.product.slice(1),
                  profile?.followers?.total != null &&
                    `${formatNumber(profile.followers.total)} followers`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>
          </div>

          <div className="card stat-card">
            <div className="label">Recent minutes</div>
            <div className="stat-value">
              {recentMinutesEstimate != null ? recentMinutesEstimate : "–"}
            </div>
            <div className="muted mini">
              Rough estimate from your last {recent.length || 0} plays
            </div>
          </div>

          <div className="card stat-card">
            <div className="label">Recent artists</div>
            <div className="stat-value">
              {uniqueRecentArtists != null ? uniqueRecentArtists : "–"}
            </div>
            <div className="muted mini">Unique artists in those plays</div>
          </div>

          <div className="card stat-card">
            <div className="label">Playlists</div>
            <div className="stat-value">
              {playlists?.length ? playlists.length : "–"}
            </div>
            <div className="muted mini">In your library</div>
          </div>
        </section>

        {/* top tracks / top artists / recently played */}
        <section className="lists">
          <div className="card list-card">
            <div className="card-header">
              <h2>Top tracks</h2>
              <span className="muted mini">{rangeLabel}</span>
            </div>
            {topTracks.length ? (
              <ol className="list">
                {topTracks.map((t, i) => {
                  const img = imageUrl(t.album?.images);
                  return (
                    <li key={t.id || `${t.name}-${i}`} className="list-item">
                      <span className="index">{i + 1}</span>
                      {img ? (
                        <img src={img} alt="" className="thumb" />
                      ) : (
                        <div className="thumb placeholder" />
                      )}
                      <div className="meta">
                        <div className="primary">{t.name}</div>
                        <div className="secondary">
                          {t.artists.map((a) => a.name).join(", ")} ·{" "}
                          {t.album?.name}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <EmptyNote>
                Not enough listening in this range yet. Try a longer one.
              </EmptyNote>
            )}
          </div>

          <div className="card list-card">
            <div className="card-header">
              <h2>Top artists</h2>
              <span className="muted mini">{rangeLabel}</span>
            </div>
            {topArtists.length ? (
              <ol className="list">
                {topArtists.map((a, i) => {
                  const img = imageUrl(a.images);
                  const genres = (a.genres || []).slice(0, 2).join(" · ");
                  return (
                    <li key={a.id || `${a.name}-${i}`} className="list-item">
                      <span className="index">{i + 1}</span>
                      {img ? (
                        <img src={img} alt="" className="avatar" />
                      ) : (
                        <div className="avatar placeholder" />
                      )}
                      <div className="meta">
                        <div className="primary">{a.name}</div>
                        <div className="secondary">
                          {genres || "No genre tagged"}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <EmptyNote>
                Not enough listening in this range yet. Try a longer one.
              </EmptyNote>
            )}
          </div>

          <div className="card list-card">
            <div className="card-header">
              <h2>Recently played</h2>
              <span className="muted mini">
                Last {recent.length || 0} plays
              </span>
            </div>
            {recent.length ? (
              <ul className="list">
                {recent.map((item, i) => {
                  const t = item.track;
                  const img = imageUrl(t.album?.images);
                  return (
                    <li
                      key={`${item.played_at}-${t.id || i}`}
                      className="list-item"
                    >
                      {img ? (
                        <img src={img} alt="" className="thumb" />
                      ) : (
                        <div className="thumb placeholder" />
                      )}
                      <div className="meta">
                        <div className="primary">{t.name}</div>
                        <div className="secondary">
                          {t.artists.map((a) => a.name).join(", ")}
                        </div>
                      </div>
                      <time className="played-at" dateTime={item.played_at}>
                        {humanDate(item.played_at)}
                      </time>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyNote>Nothing played recently on this account.</EmptyNote>
            )}
          </div>
        </section>

        {/* most played album / activity / genres */}
        <section className="metrics">
          <div className="card metric-card">
            <div className="label">Most played album</div>
            {mostPlayedAlbum ? (
              <div className="metric-album">
                {mostPlayedAlbum.img ? (
                  <img
                    src={mostPlayedAlbum.img}
                    alt=""
                    className="metric-album-cover"
                  />
                ) : (
                  <div className="metric-album-cover placeholder" />
                )}
                <div className="metric-album-text">
                  <div className="metric-main">{mostPlayedAlbum.name}</div>
                  <div className="muted mini">{mostPlayedAlbum.artists}</div>
                  <div className="metric-count">
                    {mostPlayedAlbum.count} of your top {topTracks.length}{" "}
                    tracks
                  </div>
                </div>
              </div>
            ) : (
              <EmptyNote>Not enough data yet.</EmptyNote>
            )}
          </div>

          {/* listening activity chart */}
          <div className="card metric-card">
            <div className="label">Listening activity</div>
            {recent.length ? (
              <>
                <div className="metric-main">
                  Most active around {hourLabel(peakHour)}
                </div>
                <div className="activity-chart" aria-hidden="true">
                  {listeningByHour.map((count, hour) => (
                    <div className="activity-bar-wrapper" key={hour}>
                      <div
                        className={`activity-bar ${count ? "" : "is-empty"} ${
                          hour === peakHour ? "is-peak" : ""
                        }`}
                        style={{
                          height: `${Math.max(6, (count / maxBucket) * 100)}%`,
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className="activity-axis" aria-hidden="true">
                  <span>12a</span>
                  <span>6a</span>
                  <span>12p</span>
                  <span>6p</span>
                  <span>12a</span>
                </div>
                <div className="muted tiny">
                  Plays per hour across your last {recent.length} plays
                </div>
              </>
            ) : (
              <EmptyNote>No recent plays to chart yet.</EmptyNote>
            )}
          </div>

          {/* core genres as mini chips */}
          <div className="card metric-card">
            <div className="label">Core genres</div>
            {topGenres.length ? (
              <>
                <ol className="genre-list">
                  {topGenres.map((g) => (
                    <li key={g} className="genre-chip">
                      {g}
                    </li>
                  ))}
                </ol>
                <div className="muted tiny">From your top artists</div>
              </>
            ) : (
              <EmptyNote>Spotify hasn't tagged genres for these artists.</EmptyNote>
            )}
          </div>
        </section>

        {/* playlists strip */}
        <section className="card playlists-card">
          <div className="card-header">
            <h2>Playlists</h2>
            <span className="muted mini">From your library</span>
          </div>
          {playlists.length ? (
            <div className="playlist-row">
              {playlists.map((pl) => {
                const img = imageUrl(pl.images);
                return (
                  <div className="playlist-card" key={pl.id}>
                    {img ? (
                      <img src={img} alt="" className="playlist-cover" />
                    ) : (
                      <div className="playlist-cover placeholder" />
                    )}
                    <div className="playlist-name" title={pl.name}>
                      {pl.name}
                    </div>
                    <div className="muted tiny">
                      {pl.tracks?.total != null
                        ? `${pl.tracks.total} tracks`
                        : "Playlist"}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyNote>No playlists on this account yet.</EmptyNote>
          )}
        </section>
      </main>

      <Attribution demo={demo} />
    </div>
  );
}

/* ────────────── Root app ────────────── */

// root app component that handles routing and authentication state
export default function App() {
  // check for logout parameter in url before initializing token state
  const urlParams = new URLSearchParams(window.location.search);
  const isLogout = urlParams.has("logout");

  // if logout parameter exists, clear tokens immediately
  if (isLogout) {
    clearStoredTokens();
    // clean up url by removing logout parameter
    window.history.replaceState({}, "", "/");
  }

  // initialize token from localStorage, but don't load if we just logged out
  const [token, setToken] = useState(
    () => {
      if (isLogout) return "";
      return getStoredTokens().accessToken || "";
    }
  );
  const [demo, setDemo] = useState(
    () => window.location.pathname === DEMO_PATH
  );
  const pathname = window.location.pathname;

  // keep demo mode in step with the browser's back and forward buttons
  useEffect(() => {
    const onPopState = () => setDemo(window.location.pathname === DEMO_PATH);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const openDemo = () => {
    window.history.pushState({}, "", DEMO_PATH);
    window.scrollTo(0, 0);
    setDemo(true);
  };

  const exitDemo = () => {
    window.history.pushState({}, "", "/");
    window.scrollTo(0, 0);
    setDemo(false);
  };

  // handle logout: clear tokens and force page reload with logout parameter
  const handleLogout = () => {
    clearStoredTokens();
    setToken("");
    // force full page reload with cache busting to ensure clean state
    window.location.href = "/?logout=" + Date.now();
  };

  // update token state when token is refreshed
  const handleTokenUpdate = (newToken) => {
    setToken(newToken);
  };

  // show callback screen when on oauth callback route
  if (pathname === "/callback") {
    return <CallbackScreen onToken={setToken} />;
  }

  if (demo) {
    return <Dashboard key="demo" demo onLogout={exitDemo} />;
  }

  // show login screen if no token
  if (!token) {
    return <LoginScreen onDemo={openDemo} />;
  }

  // show dashboard if authenticated; a declined account is sent to the demo after logging out
  return (
    <Dashboard
      key="live"
      token={token}
      onLogout={handleLogout}
      onTokenUpdate={handleTokenUpdate}
      onDemo={() => {
        clearStoredTokens();
        setToken("");
        openDemo();
      }}
    />
  );
}
