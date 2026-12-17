"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const KEY = "prompter.v1";
const MAX_FONT_SIZE = 200;
const SAMPLE = "Take a breath. Look at the lens. Be yourself.\n\nYou don’t need to memorize every word to tell a great story. You just need a little room to find your rhythm.\n\nPaste your script here, choose a comfortable pace, and let the words come to you.\n\nYour next great take starts here.";

function Icon({ name }: { name: "play" | "pause" | "reset" | "expand" | "edit" | "check" }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === "play" && <path d="m9 5 11 7-11 7Z" fill="currentColor" stroke="none" />}
    {name === "pause" && <path d="M8 5v14M16 5v14" strokeWidth="4" />}
    {name === "reset" && <path d="M3 10a9 9 0 1 1 1 7M3 4v6h6" />}
    {name === "expand" && <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5" />}
    {name === "edit" && <path d="m15 5 4 4M4 20l5-1L21 7a2.8 2.8 0 0 0-4-4L5 15Z" />}
    {name === "check" && <path d="m5 12 4 4L19 6" />}
  </svg>;
}

export default function Home() {
  const [script, setScript] = useState("");
  const [speed, setSpeed] = useState(35);
  const [fontSize, setFontSize] = useState(36);
  const [oneWordPerLine, setOneWordPerLine] = useState(false);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reading, setReading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const viewport = useRef<HTMLDivElement>(null);
  const position = useRef(0);
  const words = script.trim() ? script.trim().split(/\s+/u).length : 0;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const value = JSON.parse(raw);
          if (typeof value.script === "string") setScript(value.script);
          if (typeof value.speed === "number" && Number.isFinite(value.speed)) setSpeed(Math.min(200, Math.max(10, value.speed)));
          if (typeof value.fontSize === "number" && Number.isFinite(value.fontSize)) setFontSize(Math.min(MAX_FONT_SIZE, Math.max(24, value.fontSize)));
          if (typeof value.oneWordPerLine === "boolean") setOneWordPerLine(value.oneWordPerLine);
        }
      } catch { setNotice("Browser storage is unavailable. Your script may not be saved."); }
      setReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify({ script, speed, fontSize, oneWordPerLine }));
        setSaved(true);
      } catch { setSaved(false); setNotice("Couldn’t save on this browser. Keep this page open to retain your script."); }
    }, 150);
    return () => clearTimeout(timer);
  }, [script, speed, fontSize, oneWordPerLine, ready]);

  useEffect(() => {
    if (countdown === null) return;
    const timer = setTimeout(() => {
      if (countdown > 1) setCountdown(countdown - 1);
      else { setCountdown(null); setPlaying(true); }
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      const el = viewport.current;
      if (!el) return;
      if (last) position.current += speed * Math.min((now - last) / 1000, 0.08);
      last = now;
      el.scrollTop = position.current;
      const max = el.scrollHeight - el.clientHeight;
      if (max > 0 && position.current >= max - 1) {
        setPlaying(false); setFinished(true); setProgress(100); return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed]);

  useEffect(() => {
    const pause = () => { if (document.hidden) { setPlaying(false); setCountdown(null); } };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, []);

  useEffect(() => {
    if (!reading || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let disposed = false;
    const acquire = async () => {
      if (document.hidden) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (disposed) await next.release();
        else lock = next;
      } catch { /* Optional: screen wake lock depends on browser and HTTPS. */ }
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => { disposed = true; document.removeEventListener("visibilitychange", acquire); void lock?.release(); };
  }, [reading]);

  const restart = useCallback(() => {
    setPlaying(false); setCountdown(null); setFinished(false); setProgress(0);
    position.current = 0;
    if (viewport.current) viewport.current.scrollTop = 0;
  }, []);

  const toggle = useCallback(() => {
    if (countdown !== null) { setCountdown(null); return; }
    if (finished) { restart(); setCountdown(3); return; }
    setPlaying(value => !value);
  }, [countdown, finished, restart]);

  useEffect(() => {
    if (!reading) return;
    const key = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement) return;
      if (event.code === "Space") { event.preventDefault(); toggle(); }
      if (event.key === "Escape") { setPlaying(false); setCountdown(null); setReading(false); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [reading, toggle]);

  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else setNotice("Fullscreen isn’t available in this browser. The reading view still fills your screen.");
    } catch { setNotice("Fullscreen isn’t available right now."); }
  }

  function settings(compact = false) {
    return <div className={compact ? "settings compact" : "settings"}>
      <label className="setting"><span><span>Scroll speed</span><output>{speed} <small>px/s</small></output></span><input aria-label="Scroll speed" type="range" min="10" max="300" value={speed} onChange={e => { setSaved(false); setSpeed(Number(e.target.value)); }} /><span className="range-labels"><span>Slower</span><span>Faster</span></span></label>
      <label className="setting"><span><span>Text size</span><output>{fontSize} <small>px</small></output></span><input aria-label="Text size" type="range" min="24" max={MAX_FONT_SIZE} value={fontSize} onChange={e => { setSaved(false); setFontSize(Number(e.target.value)); }} /><span className="range-labels"><span>Aa</span><span className="large-aa">Aa</span></span></label>
      <label className="word-mode"><input type="checkbox" checked={oneWordPerLine} onChange={e => { setSaved(false); setOneWordPerLine(e.target.checked); }} /><span>One word per line<small>Keeps your selected text size.</small></span></label>
    </div>;
  }

  if (reading) return <main className="reader">
    <header className="reader-header"><button className="quiet-button" onClick={() => { setPlaying(false); setCountdown(null); setReading(false); setNotice(""); }}><Icon name="edit" /> Edit script</button><span className="reader-status" aria-live="polite">{countdown !== null ? "Get ready" : finished ? "Take complete" : playing ? "Reading" : "Paused"}</span><button className="icon-button" aria-label="Toggle fullscreen" onClick={fullscreen}><Icon name="expand" /></button></header>
    <div className="reading-area">
      <div className="reading-guide" style={{ fontSize }} aria-hidden="true"><span /></div>
      <div className="script-scroll" ref={viewport} onPointerDown={() => { setPlaying(false); setCountdown(null); }} onWheel={() => { setPlaying(false); setCountdown(null); }} onScroll={e => { const el = e.currentTarget; if (!playing) position.current = el.scrollTop; const max = el.scrollHeight - el.clientHeight; setProgress(max > 0 ? Math.min(100, el.scrollTop / max * 100) : 0); if (el.scrollTop < max - 2) setFinished(false); }}>
        <div className={oneWordPerLine ? "script-text one-word-per-line" : "script-text"} style={{ fontSize }}>{oneWordPerLine ? script.trim().split(/\s+/u).join("\n") : script}</div>
      </div>
      {countdown !== null && <div className="countdown" aria-live="assertive"><span>{countdown}</span><p>Eyes on the camera. You’ve got this.</p></div>}
    </div>
    <footer className="reader-controls"><div className="progress-track"><div style={{ width: `${progress}%` }} /></div><div className="transport"><button className="quiet-button" onClick={restart}><Icon name="reset" /> Restart</button><button className="primary-button playback" onClick={toggle}><Icon name={playing ? "pause" : "play"} />{countdown !== null ? "Cancel countdown" : finished ? "Read again" : playing ? "Pause" : "Resume"}</button><span className="progress-label">{Math.round(progress)}%</span></div>{settings(true)}{notice && <p className="notice" role="status">{notice}</p>}</footer>
  </main>;

  return <main className="workspace">
    <header className="app-header"><a className="brand" href="./" aria-label="Prompter home"><span className="brand-mark"><i /><i /><i /></span>prompter<span className="brand-period">.</span></a><span className="privacy-note">Just you and your words</span></header>
    <section className="intro"><span className="eyebrow">LESS MEMORIZING. MORE CONNECTING.</span><h1>Find your words.<br /><span>Keep your eye contact.</span></h1><p>Your script, at your pace. A little help for your next great take.</p></section>
    <div className="editor-layout">
      <section className="editor-card"><div className="card-heading"><h2>Your script</h2><span className="save-status" aria-live="polite">{!ready ? "Loading…" : saved ? <><Icon name="check" /> Saved on this device</> : notice ? "Not saved" : "Saving…"}</span></div><label className="sr-only" htmlFor="script">Paste or write your script</label><textarea id="script" value={script} disabled={!ready} onChange={e => { setSaved(false); setScript(e.target.value); }} placeholder={"Paste your script here.\n\nA story, a pitch, a few things you don’t want to forget. Make it yours."} spellCheck /><div className="editor-footer"><span>{words.toLocaleString()} {words === 1 ? "word" : "words"}</span><button className="text-button" onClick={() => { setSaved(false); setScript(SAMPLE); }} disabled={!ready || Boolean(script.trim())}>Try a sample</button></div></section>
      <aside className="setup-card"><div className="card-heading"><h2>Make it comfortable</h2><span className="tiny-label">YOUR SETUP</span></div><div className="preview" aria-label="Text size preview"><span className="preview-label">A LITTLE PREVIEW</span><p style={{ fontSize: Math.round(fontSize * .7) }}>Speak naturally.<br /><span>You’ve got this.</span></p><span className="preview-guide" /></div>{settings()}<button className="primary-button start-button" disabled={!ready || !script.trim()} onClick={() => { restart(); setReading(true); setCountdown(3); setNotice(""); }}><Icon name="play" /> Start prompting</button><p className="start-hint">A 3-second breath before you begin.</p></aside>
    </div>
    {notice && <p className="notice" role="status">{notice}</p>}
    <footer className="workspace-footer"><p><span className="tip-symbol">✧</span> Place your phone close to the lens. Keep it natural.</p><span>Saved in your browser. Always yours.</span></footer>
  </main>;
}

