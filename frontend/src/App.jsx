import React, { useMemo, useRef, useState, useEffect } from "react";
import {
  Download,
  Music2,
  Video as VideoIcon,
  Settings,
  Search,
  Loader2,
  Check,
  AlertCircle,
  Trash2,
  Pause,
  Play,
  Sun,
  Moon,
  Clock3,
  Scissors,
  Image as ImageIcon,
  Type,
} from "lucide-react";
import axios from "axios";

// ---------------------------------------------
// YouTube Downloader – Professional UI with Working Backend
// - Built with React + TailwindCSS (dark theme like YouTube)
// - Includes: URL input, metadata preview, Video/Audio tabs, quality picker,
//   advanced options, trim, queue with real progress, accessible controls
// - Connected to Node.js backend with yt-dlp for actual downloading
// ---------------------------------------------

const QUALITIES = [
  { id: "2160p", label: "2160p (4K)", kbps: 35000 },
  { id: "1440p", label: "1440p (QHD)", kbps: 16000 },
  { id: "1080p", label: "1080p (FHD)", kbps: 8000 },
  { id: "720p", label: "720p (HD)", kbps: 5000 },
  { id: "480p", label: "480p", kbps: 2500 },
  { id: "360p", label: "360p", kbps: 1000 },
  { id: "240p", label: "240p", kbps: 500 },
  { id: "144p", label: "144p", kbps: 200 },
];

const AUDIO_FORMATS = [
  { id: "mp3", label: "MP3", kbps: [128, 192, 256, 320] },
  { id: "m4a", label: "M4A (AAC)", kbps: [128, 192, 256, 320] },
  { id: "opus", label: "Opus", kbps: [96, 128, 160, 192] },
];

const VIDEO_CONTAINERS = [
  { id: "mp4", label: "MP4" },
  { id: "webm", label: "WebM" },
];

const VIDEO_CODECS = [
  { id: "h264", label: "H.264" },
  { id: "vp9", label: "VP9" },
  { id: "av1", label: "AV1" },
];

function clsx(...args) {
  return args.filter(Boolean).join(" ");
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "~";
  const units = ["B", "KB", "MB", "GB", "TB"]; 
  let i = 0; 
  let num = bytes; 
  while (num >= 1024 && i < units.length - 1) { num /= 1024; i++; }
  return `${num.toFixed(num < 10 ? 1 : 0)} ${units[i]}`;
}

function parseTimeToSeconds(str) {
  if (!str) return 0;
  const parts = str.split(":").map((p) => parseInt(p, 10));
  if (parts.some((n) => isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0];
}

function secondsToHMS(total) {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = Math.floor(total % 60);
  const hh = h > 0 ? `${h}:` : "";
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  const ss = String(s).padStart(2, "0");
  return `${hh}${mm}:${ss}`;
}

function extractYouTubeId(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace("/", "");
    }
    if (u.searchParams.get("v")) return u.searchParams.get("v");
    // Shorts / embed patterns
    const pathParts = u.pathname.split("/").filter(Boolean);
    const maybe = pathParts[pathParts.length - 1];
    if (maybe && maybe.length >= 10) return maybe;
    return "";
  } catch {
    return "";
  }
}

function estimateSizeMB(durationSeconds, kbps) {
  // size (MB) = (kbps * 1000 bits/sec * seconds) / (8 * 1024 * 1024)
  const bytes = (kbps * 1000 * durationSeconds) / 8;
  return bytes;
}

// Derive a rough "real size" from yt-dlp format metadata
function bytesFromFormat(f) {
  if (!f) return null;
  if (Number.isFinite(f.filesize)) return f.filesize;
  if (Number.isFinite(f.filesize_approx)) return f.filesize_approx;
  return null;
}

function matchesCodec(vcodec = "", wanted) {
  if (!wanted) return 0;
  const v = String(vcodec).toLowerCase();
  const w = String(wanted).toLowerCase();
  if (w === 'h264') return (v.includes('h264') || v.includes('avc1')) ? 1 : 0;
  if (w === 'av1') return (v.includes('av1') || v.includes('av01')) ? 1 : 0;
  return v.includes(w) ? 1 : 0;
}

function extPreferenceScore(ext = "", container) {
  const e = String(ext).toLowerCase();
  if (!container) return 0;
  if (container === "mp4") return e === "mp4" || e === "m4v" ? 2 : e === "webm" ? -1 : 0;
  if (container === "webm") return e === "webm" ? 2 : e === "mp4" ? -1 : 0;
  return 0;
}

function pickBestFormatsForHeight(formats, height, container, codec) {
  if (!Array.isArray(formats) || !height) return { video: null, audio: null, combined: null };
  const h = Number(height);
  const vids = formats.filter(f => Number.isFinite(f.height) && f.height <= h && f.vcodec && f.vcodec !== 'none');
  if (vids.length === 0) return { video: null, audio: null, combined: null };

  // Progressive (combined) candidates
  const progressive = vids.filter(f => f.acodec && f.acodec !== 'none');
  const progressiveBest = progressive.sort((a, b) => {
    const as = (a.height || 0) - (b.height || 0);
    const cs = matchesCodec(b.vcodec, codec) - matchesCodec(a.vcodec, codec);
    const es = extPreferenceScore(b.ext, container) - extPreferenceScore(a.ext, container);
    const fs = (bytesFromFormat(b) ? 1 : 0) - (bytesFromFormat(a) ? 1 : 0);
    // prioritize ext/codec/hasSize, then height
    return cs || es || fs || as;
  }).at(-1) || null;

  // Separated streams
  const videoOnly = vids.filter(f => !f.acodec || f.acodec === 'none');
  const videoBest = videoOnly.sort((a, b) => {
    const as = (a.height || 0) - (b.height || 0);
    const cs = matchesCodec(b.vcodec, codec) - matchesCodec(a.vcodec, codec);
    const es = extPreferenceScore(b.ext, container) - extPreferenceScore(a.ext, container);
    const fs = (bytesFromFormat(b) ? 1 : 0) - (bytesFromFormat(a) ? 1 : 0);
    return cs || es || fs || as;
  }).at(-1) || null;

  const audioOnly = (formats || []).filter(f => f.acodec && f.acodec !== 'none' && (!f.vcodec || f.vcodec === 'none'));
  const audioBest = audioOnly.sort((a, b) => {
    const abrA = a.abr || a.tbr || 0; const abrB = b.abr || b.tbr || 0;
    const extScore = extPreferenceScore(b.ext, container) - extPreferenceScore(a.ext, container);
    const fs = (bytesFromFormat(b) ? 1 : 0) - (bytesFromFormat(a) ? 1 : 0);
    return fs || (abrB - abrA) || extScore;
  }).at(0) || null;

  return { video: videoBest, audio: audioBest, combined: progressiveBest };
}

export default function YouTubeDownloaderUI() {
  const [theme, setTheme] = useState("dark");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState(null);
  const [tab, setTab] = useState("video"); // 'video' | 'audio'
  const [videoQuality, setVideoQuality] = useState("1080p");
  const [videoContainer, setVideoContainer] = useState("mp4");
  const [videoCodec, setVideoCodec] = useState("h264");
  const [mergeAudio, setMergeAudio] = useState(true);

  const [audioFormat, setAudioFormat] = useState("mp3");
  const [audioKbps, setAudioKbps] = useState(192);

  const [includeThumb, setIncludeThumb] = useState(false);
  const [includeSubs, setIncludeSubs] = useState(false);
  const [includeChapters, setIncludeChapters] = useState(false);

  const [trimOn, setTrimOn] = useState(false);
  const [trimStart, setTrimStart] = useState(""); // mm:ss
  const [trimEnd, setTrimEnd] = useState("");

  const [queue, setQueue] = useState([]);
  const [wsConnection, setWsConnection] = useState(null);

  const appRef = useRef(null);

  // --- UI class helpers (defined as variables to avoid Tailwind IntelliSense cssConflict warnings) ---
  const tabBase = "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition";
  const tabActive = "bg-zinc-900 text-white dark:bg-zinc-700";
  const tabInactive = "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800/60 dark:text-zinc-300 dark:hover:bg-zinc-700";
  const kindPillClass = {
    video: "bg-red-600/10 text-red-600 dark:bg-red-400/10 dark:text-red-400",
    audio: "bg-blue-600/10 text-blue-600 dark:bg-blue-400/10 dark:text-blue-400",
  };

  // Apply theme class to the root container
  useEffect(() => {
    const el = appRef.current;
    if (!el) return;
    if (theme === "dark") el.classList.add("dark");
    else el.classList.remove("dark");
  }, [theme]);

  const effectiveDuration = useMemo(() => {
    if (!info?.duration) return 0;
    if (!trimOn) return info.duration;
    const s = parseTimeToSeconds(trimStart);
    const e = parseTimeToSeconds(trimEnd);
    const end = e > 0 ? Math.min(e, info.duration) : info.duration;
    const start = Math.max(0, Math.min(s, end - 1));
    return Math.max(1, end - start);
  }, [info, trimOn, trimStart, trimEnd]);

  const estVideoBytes = useMemo(() => {
    const q = QUALITIES.find((q) => q.id === videoQuality) || QUALITIES[2];
    return estimateSizeMB(effectiveDuration || 360, q.kbps);
  }, [videoQuality, effectiveDuration]);

  const estAudioBytes = useMemo(() => {
    return estimateSizeMB(effectiveDuration || 360, audioKbps);
  }, [audioKbps, effectiveDuration]);

  // Compute real byte sizes from yt-dlp formats for each common height
  const realSizeByHeight = useMemo(() => {
    const map = {};
    if (!info?.formats) return map;
    const heights = [2160,1440,1080,720,480,360,240,144];
    for (const h of heights) {
      const pick = pickBestFormatsForHeight(info.formats, h, videoContainer, videoCodec);
      if (pick.combined) {
        const b = bytesFromFormat(pick.combined);
        if (b) map[h] = b;
      } else if (pick.video || pick.audio) {
        const vb = bytesFromFormat(pick.video);
        const ab = bytesFromFormat(pick.audio);
        if (vb || ab) map[h] = (vb || 0) + (ab || 0);
      }
    }
    return map;
  }, [info, videoContainer, videoCodec]);

  // Real bytes for currently selected video option (quality)
  const realVideoBytes = useMemo(() => {
    const h = Number((videoQuality || '1080p').replace('p',''));
    if (!info?.formats) return null;
    const pick = pickBestFormatsForHeight(info.formats, h, videoContainer, videoCodec);
    if (pick.combined) return bytesFromFormat(pick.combined);
    const vb = bytesFromFormat(pick.video);
    const ab = bytesFromFormat(pick.audio);
    if (vb || ab) return (vb || 0) + (ab || 0);
    return null;
  }, [info, videoQuality, videoContainer, videoCodec]);

  async function onFetchInfo() {
    setError("");
    setLoading(true);
    try {
      const response = await axios.post('/api/video-info', { url });
      setInfo(response.data);
    } catch (e) {
      setError(e.response?.data?.error || "Couldn't fetch video info. Double-check the URL.");
    } finally {
      setLoading(false);
    }
  }

  function addToQueueNow(kind = tab) {
    if (!url || !info) {
      setError("Paste a valid YouTube URL and fetch info first.");
      return null;
    }
    const id = cryptoRandomId();
    const item = {
      id,
      url,
      title: info.title,
      thumb: info.thumbnail,
      kind,
      status: "queued", // queued | downloading | done | error | paused
      progress: 0,
      options:
        kind === "video"
          ? {
              quality: videoQuality,
              container: videoContainer,
              codec: videoCodec,
              mergeAudio,
              includeThumb,
              includeSubs,
              includeChapters,
              trim: trimOn ? { start: trimStart, end: trimEnd } : null,
              estBytes: estVideoBytes,
            }
          : {
              format: audioFormat,
              kbps: audioKbps,
              includeThumb,
              trim: trimOn ? { start: trimStart, end: trimEnd } : null,
              estBytes: estAudioBytes,
            },
    };
    setQueue((q) => [item, ...q]);
    return item;
  }

  function cryptoRandomId() {
    // Not cryptographically strong in all envs, but OK for UI ids
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  async function startDownload(id) {
    const item = queue.find((x) => x.id === id);
    if (!item) return;
    
    setQueue(prev => prev.map(it => 
      it.id === id ? { ...it, status: "downloading" } : it
    ));

    try {
      await axios.post('/api/download', {
        id: item.id,
        url: item.url,
        type: item.kind,
        options: item.options
      });
    } catch (error) {
      setQueue(prev => prev.map(it => 
        it.id === id ? { ...it, status: "error" } : it
      ));
      console.error('Download failed:', error);
    }
  }

  function togglePause(id) {
    setQueue((prev) => prev.map((it) => (it.id === id ? { ...it, status: it.status === "paused" ? "downloading" : "paused" } : it)));
  }

  function removeItem(id) {
    setQueue((prev) => prev.filter((it) => it.id !== id));
  }

  // Start download using a specific item object to avoid relying on stale state
  async function startDownloadByItem(item) {
    if (!item) return;
    // Ensure the item is marked as downloading in the queue
    setQueue(prev => prev.map(it => it.id === item.id ? { ...it, status: "downloading" } : it));
    try {
      await axios.post('/api/download', {
        id: item.id,
        url: item.url,
        type: item.kind,
        options: item.options
      });
    } catch (error) {
      setQueue(prev => prev.map(it => it.id === item.id ? { ...it, status: "error" } : it));
      console.error('Download failed:', error);
    }
  }

  function handleDownload(kind = tab) {
    const item = addToQueueNow(kind);
    if (item) startDownloadByItem(item);
  }

  return (
  <div ref={appRef} className="min-h-screen w-full">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/50 bg-white/80 backdrop-blur dark:border-white/5 dark:bg-[#0f0f0f]/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br from-red-500 to-rose-600 text-white shadow">
              <Play className="h-5 w-5" />
            </div>
            <div className="text-lg font-semibold tracking-tight">
              StreamSave <span className="text-zinc-400">Downloader</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              aria-label="Toggle theme"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              className="inline-flex items-center gap-2 control px-3 py-2 text-sm shadow-sm transition active:scale-[.98]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"} mode</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-8">
  {/* URL Input Card */}
  <div className="card p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="url"
                placeholder="Paste YouTube URL (e.g. https://youtu.be/...)"
                aria-label="YouTube URL"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full control rounded-xl pl-10 py-3"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={onFetchInfo}
                disabled={!url || loading}
                className={clsx(
                  "inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-sm transition active:scale-[.98]",
                  "bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                )}
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                Fetch info
              </button>
              <button
                onClick={() => { setUrl(""); setInfo(null); setError(""); }}
                className="inline-flex items-center gap-2 control px-4 py-3 text-sm shadow-sm active:scale-[.98]"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>
            </div>
          </div>
          {error && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-4 w-4" />
              <p className="text-sm">{error}</p>
            </div>
          )}
          <p className="mt-3 text-xs muted">
            Please download only content you have rights to. Respect creators and platform Terms of Service.
          </p>
        </div>

        {/* Metadata + Options */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: Metadata card */}
          <div className="lg:col-span-1">
            <div className="card p-4">
              <div className="flex items-start gap-4">
                <div className="aspect-video w-40 overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
                  {info?.thumbnail ? (
                    <img src={info.thumbnail} alt="Thumbnail" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-zinc-400">
                      <ImageIcon className="h-6 w-6" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold leading-snug">
                    {info?.title || "Video title will appear here"}
                  </h2>
                  <p className="mt-1 truncate text-sm muted">
                    {info?.channel || "Channel name"}
                  </p>
                  <div className="mt-2 inline-flex items-center gap-2 rounded-lg border px-2 py-1 text-xs dark:border-white/10">
                    <Clock3 className="h-3.5 w-3.5" />
                    {info ? secondsToHMS(info.duration) : "--:--"}
                  </div>
                </div>
              </div>

              {/* Extras */}
              <div className="mt-4 space-y-2">
                <label className="flex cursor-pointer items-center gap-3">
                  <input type="checkbox" className="accent-red-600" checked={includeThumb} onChange={(e) => setIncludeThumb(e.target.checked)} />
                  <span className="text-sm">Save thumbnail</span>
                </label>
                <label className="flex cursor-pointer items-center gap-3">
                  <input type="checkbox" className="accent-red-600" checked={includeSubs} onChange={(e) => setIncludeSubs(e.target.checked)} />
                  <span className="text-sm">Include subtitles (if available)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-3">
                  <input type="checkbox" className="accent-red-600" checked={includeChapters} onChange={(e) => setIncludeChapters(e.target.checked)} />
                  <span className="text-sm">Embed chapters (if available)</span>
                </label>
              </div>

              {/* Trim */}
              <div className="mt-4 rounded-xl border p-3 dark:border-white/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Scissors className="h-4 w-4" />
                    <span className="text-sm font-medium">Trim</span>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input type="checkbox" className="peer sr-only" checked={trimOn} onChange={(e) => setTrimOn(e.target.checked)} />
                    <div className="peer h-5 w-9 rounded-full bg-zinc-300 after:absolute after:left-[2px] after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:bg-red-600 peer-checked:after:translate-x-4 dark:bg-zinc-700" />
                  </label>
                </div>
                <div className={clsx("mt-3 grid grid-cols-2 gap-2", !trimOn && "pointer-events-none opacity-50") }>
                  <div>
                    <label className="text-xs muted">Start (hh:mm:ss)</label>
                    <input
                      type="text"
                      placeholder="0:00"
                      value={trimStart}
                      onChange={(e) => setTrimStart(e.target.value)}
                      className="mt-1 w-full control"
                    />
                  </div>
                  <div>
                    <label className="text-xs muted">End (hh:mm:ss)</label>
                    <input
                      type="text"
                      placeholder={info ? secondsToHMS(info.duration) : "end"}
                      value={trimEnd}
                      onChange={(e) => setTrimEnd(e.target.value)}
                      className="mt-1 w-full control"
                    />
                  </div>
                </div>
                <p className="mt-2 text-xs muted">
                  Effective length: <span className="font-medium text-zinc-800 dark:text-zinc-200">{effectiveDuration ? secondsToHMS(effectiveDuration) : "--:--"}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Right: Options */}
          <div className="lg:col-span-2">
            <div className="card p-4">
              {/* Tabs */}
              <div role="tablist" className="flex gap-2">
                <button
                  role="tab"
                  aria-selected={tab === "video"}
                  onClick={() => setTab("video")}
                  className={clsx(tabBase, tab === "video" ? tabActive : tabInactive)}
                >
                  <VideoIcon className="h-4 w-4" /> Video
                </button>
                <button
                  role="tab"
                  aria-selected={tab === "audio"}
                  onClick={() => setTab("audio")}
                  className={clsx(tabBase, tab === "audio" ? tabActive : tabInactive)}
                >
                  <Music2 className="h-4 w-4" /> Audio
                </button>
                <div className="ml-auto inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-xs muted dark:border-white/20">
                  <Settings className="h-3.5 w-3.5" /> Advanced options
                </div>
              </div>

              {/* Panels */}
              {tab === "video" ? (
                <div className="mt-4 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="text-xs muted">Container</label>
                      <select
                        value={videoContainer}
                        onChange={(e) => setVideoContainer(e.target.value)}
                        className="mt-1 w-full control"
                      >
                        {VIDEO_CONTAINERS.map((c) => (
                          <option key={c.id} value={c.id}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs muted">Codec</label>
                      <select
                        value={videoCodec}
                        onChange={(e) => setVideoCodec(e.target.value)}
                        className="mt-1 w-full control"
                      >
                        {VIDEO_CODECS.map((c) => (
                          <option key={c.id} value={c.id}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs muted">Audio merge (for DASH)</label>
                      <select
                        value={mergeAudio ? "yes" : "no"}
                        onChange={(e) => setMergeAudio(e.target.value === "yes")}
                        className="mt-1 w-full control"
                      >
                        <option value="yes">Yes</option>
                        <option value="no">No (video-only)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs muted">Quality</label>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {QUALITIES.map((q) => {
                        const sel = videoQuality === q.id;
                        const height = Number(q.id.replace('p',''));
                        const real = realSizeByHeight[height];
                        return (
                          <button
                            key={q.id}
                            onClick={() => setVideoQuality(q.id)}
                            className={clsx(
                              "group relative chip text-left",
                              sel ? "chip-active" : "chip-hover"
                            )}
                          >
                            <div className="font-medium">{q.label}</div>
                            <div className={clsx("text-xs", sel ? "text-white/90" : "muted")}>
                              {real ? `${formatBytes(real)}` : `~${formatBytes(estimateSizeMB(effectiveDuration || 360, q.kbps))}`}
                            </div>
                            {sel && (
                              <Check className="absolute right-2 top-2 h-4 w-4" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm dark:border-white/10 dark:bg-zinc-800/50">
                    <div className="flex items-center gap-2">
                      <VideoIcon className="h-4 w-4" />
                      <span className="muted">Estimated size:</span>
                    </div>
                    <div className="text-base font-semibold">{formatBytes(realVideoBytes || estVideoBytes)}</div>
                  </div>

                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
                    <button
                      onClick={() => addToQueueNow("video")}
                      disabled={!url || !info}
                      className="inline-flex items-center gap-2 control px-4 py-2.5 text-sm shadow-sm active:scale-[.98] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Add to queue
                    </button>
                    <button
                      onClick={() => handleDownload("video")}
                      disabled={!url || !info}
                      className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-red-700 active:scale-[.98] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Download className="h-4 w-4" />
                      Download video
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="text-xs muted">Format</label>
                      <select
                        value={audioFormat}
                        onChange={(e) => {
                          const fmt = e.target.value;
                          setAudioFormat(fmt);
                          const def = AUDIO_FORMATS.find((f) => f.id === fmt)?.kbps?.[1] ?? 192;
                          setAudioKbps(def);
                        }}
                        className="mt-1 w-full control"
                      >
                        {AUDIO_FORMATS.map((f) => (
                          <option key={f.id} value={f.id}>{f.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs muted">Bitrate</label>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {(AUDIO_FORMATS.find((f) => f.id === audioFormat)?.kbps || []).map((k) => (
                          <button
                            key={k}
                            onClick={() => setAudioKbps(k)}
                            className={clsx(
                              "chip",
                              audioKbps === k ? "chip-active" : "chip-hover"
                            )}
                          >
                            {k} kbps
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm dark:border-white/10 dark:bg-zinc-800/50">
                    <div className="flex items-center gap-2">
                      <Music2 className="h-4 w-4" />
                      <span className="muted">Estimated size:</span>
                    </div>
                    <div className="text-base font-semibold">{formatBytes(estAudioBytes)}</div>
                  </div>

                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
                    <button
                      onClick={() => addToQueueNow("audio")}
                      disabled={!url || !info}
                      className="inline-flex items-center gap-2 control px-4 py-2.5 text-sm shadow-sm active:scale-[.98] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Add to queue
                    </button>
                    <button
                      onClick={() => handleDownload("audio")}
                      disabled={!url || !info}
                      className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-red-700 active:scale-[.98] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Download className="h-4 w-4" />
                      Download audio
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Queue */}
        <section className="mt-8">
          <h3 className="mb-3 text-sm font-semibold tracking-wide muted">DOWNLOAD QUEUE</h3>
          <div className="space-y-3">
            {queue.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 p-6 text-center text-sm muted dark:border-zinc-700">
                No items queued yet.
              </div>
            ) : (
              queue.map((item) => (
                <div key={item.id} className="flex flex-col gap-4 card p-4 sm:flex-row sm:items-center sm:gap-6">
                  <img src={item.thumb} alt="thumb" className="h-20 w-36 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">{item.title}</span>
                      <span className={clsx(
                        "rounded-full px-2 py-0.5 text-xs",
                        kindPillClass[item.kind]
                      )}>
                        {item.kind.toUpperCase()}
                      </span>
                    </div>
                    <div className="mt-1 text-xs muted">
                      {item.kind === "video" ? (
                        <>Quality {item.options.quality}, {item.options.container.toUpperCase()} · {item.options.codec.toUpperCase()} {item.options.mergeAudio ? "+ audio" : "(no audio)"}</>
                      ) : (
                        <>
                          {item.options.format.toUpperCase()} · {item.options.kbps} kbps
                        </>
                      )}
                      {item.options.trim ? (
                        <span> · Trim {item.options.trim.start || "0:00"}–{item.options.trim.end || "end"}</span>
                      ) : null}
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <div
                        className={clsx(
                          "h-full rounded-full transition-all",
                          item.status === "done" ? "bg-emerald-500" : "bg-red-600"
                        )}
                        style={{ width: `${item.progress || 0}%` }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs muted">
                      <span className="capitalize">{item.status}</span>
                      <span>~{formatBytes(item.options.estBytes)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    {item.status === "queued" && (
                      <button onClick={() => startDownload(item.id)} className="control px-3 py-2 text-sm">
                        Start
                      </button>
                    )}
                    {item.status === "downloading" && (
                      <button onClick={() => togglePause(item.id)} className="inline-flex items-center gap-2 control px-3 py-2 text-sm">
                        <Pause className="h-4 w-4" /> Pause
                      </button>
                    )}
                    {item.status === "paused" && (
                      <button onClick={() => togglePause(item.id)} className="inline-flex items-center gap-2 control px-3 py-2 text-sm">
                        <Play className="h-4 w-4" /> Resume
                      </button>
                    )}
                    <button onClick={() => removeItem(item.id)} className="control px-3 py-2 text-sm">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200/60 bg-white/60 py-8 text-sm muted backdrop-blur dark:border-white/5 dark:bg-zinc-900/60">
        <div className="mx-auto max-w-6xl px-4">
          <p>
            Professional YouTube downloader with real backend integration.
          </p>
          <p className="mt-1">Respect copyright laws and the Terms of Service of platforms you use.</p>
        </div>
      </footer>
    </div>
  );
}