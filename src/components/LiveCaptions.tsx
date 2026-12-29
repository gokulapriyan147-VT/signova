"use client";
import { useEffect, useRef, useState } from "react";
import { inputCls, labelCls } from "@/components/ui";

// Minimal Web Speech API typings (not in TS DOM lib everywhere).
interface RecognitionResultItem { transcript: string }
interface RecognitionResult { isFinal: boolean; 0: RecognitionResultItem }
interface RecognitionEvent { resultIndex: number; results: ArrayLike<RecognitionResult> }
interface RecognitionErrorEvent { error: string }
interface SpeechRecognitionLike {
  lang: string; continuous: boolean; interimResults: boolean;
  start: () => void; stop: () => void;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => SpeechRecognitionLike;

type Status = "idle" | "listening" | "stopped" | "error" | "unsupported";

const languages = [
  { value: "en-IN", label: "English (India)" },
  { value: "ta-IN", label: "Tamil (India)" },
  { value: "hi-IN", label: "Hindi (India)" },
];

const errorMessages: Record<string, string> = {
  "not-allowed": "Microphone permission was denied. Allow microphone access in your browser, or type below instead.",
  "service-not-allowed": "Speech recognition is not allowed in this browser context. You can type below instead.",
  "audio-capture": "No microphone was found. Connect one, or type below instead.",
  network: "Speech recognition needs a network connection in this browser and it failed. Check your connection, or type below.",
  "no-speech": "No speech was heard. Move closer to the microphone and try again.",
  aborted: "Listening was stopped.",
};

export function LiveCaptions() {
  const [status, setStatus] = useState<Status>("idle");
  const [supported, setSupported] = useState<boolean | null>(null);
  const [lang, setLang] = useState("en-IN");
  const [finalText, setFinalText] = useState("");
  const [interim, setInterim] = useState("");
  const [manual, setManual] = useState("");
  const [error, setError] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wantListening = useRef(false);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const ok = Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
    setSupported(ok);
    if (!ok) setStatus("unsupported");
    return () => { wantListening.current = false; recognitionRef.current?.stop(); };
  }, []);

  function start() {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) { setStatus("unsupported"); return; }
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let interimChunk = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const text = result[0].transcript;
        if (result.isFinal) setFinalText((prev) => (prev + " " + text.trim()).trim());
        else interimChunk += text;
      }
      setInterim(interimChunk);
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return; // onend restarts if wanted
      setError(errorMessages[e.error] ?? `Speech recognition error: ${e.error}. You can type below instead.`);
      setStatus("error");
      wantListening.current = false;
    };
    rec.onend = () => {
      setInterim("");
      if (wantListening.current) {
        try { rec.start(); } catch { setStatus("stopped"); }
      } else {
        setStatus((s) => (s === "error" ? s : "stopped"));
      }
    };
    recognitionRef.current = rec;
    wantListening.current = true;
    setError("");
    try {
      rec.start();
      setStatus("listening");
    } catch {
      setError("Could not start the microphone. Check permissions, or type below instead.");
      setStatus("error");
      wantListening.current = false;
    }
  }

  function stop() {
    wantListening.current = false;
    recognitionRef.current?.stop();
    setStatus("stopped");
  }

  function clearAll() {
    setFinalText(""); setInterim(""); setManual("");
  }

  const statusLabel: Record<Status, string> = {
    idle: "● Microphone idle",
    listening: "● Listening now — speak clearly",
    stopped: "● Stopped",
    error: "● Microphone problem",
    unsupported: "● Speech recognition not available in this browser",
  };

  return (
    <div className="space-y-6">
      <div className="glass rounded-3xl p-6">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className={labelCls} htmlFor="lang">Spoken language</label>
            <select id="lang" className={inputCls} value={lang} onChange={(e) => setLang(e.target.value)} disabled={status === "listening"}>
              {languages.map((l) => <option key={l.value} value={l.value} className="bg-navy-800">{l.label}</option>)}
            </select>
          </div>
          {status === "listening" ? (
            <button type="button" className="btn-primary" onClick={stop}>■ Stop listening</button>
          ) : (
            <button type="button" className="btn-primary" onClick={start} disabled={supported === false}>
              🎙 Start listening
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={clearAll}>Clear text</button>
          <p role="status" aria-live="polite" className={`font-medium ${status === "listening" ? "text-emerald-300" : status === "error" || status === "unsupported" ? "text-amber-300" : "text-slate-300"}`}>
            {statusLabel[status]}
          </p>
        </div>
        {supported === false ? (
          <p role="alert" className="mt-4 rounded-xl border border-amber-300/40 bg-amber-400/10 px-4 py-3 text-amber-100">
            This browser does not provide speech recognition, so live captions cannot run here.
            Nothing is being simulated. Please use Chrome or Edge, or type what is being said in the box below.
          </p>
        ) : null}
        {error ? <p role="alert" className="mt-4 rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-red-100">{error}</p> : null}
        <p className="mt-4 text-sm text-slate-400">
          Privacy: in many browsers, recognition audio is processed by the browser vendor's cloud
          service. Tell the class before starting, and only use it with consent where your
          institution requires it. Accuracy depends on noise, distance and accent — treat this as
          caption support, not a verbatim record.
        </p>
      </div>

      <section className="glass min-h-56 rounded-3xl p-8" aria-labelledby="transcript-h">
        <h2 id="transcript-h" className="text-sm font-semibold uppercase tracking-wide text-cyan-300">Live transcript</h2>
        <p className="mt-4 text-3xl font-medium leading-snug text-white sm:text-4xl" aria-live="polite">
          {finalText}
          {interim ? <span className="text-slate-400"> {interim}</span> : null}
          {manual ? <span className="block text-cyan-200">{manual}</span> : null}
          {!finalText && !interim && !manual ? (
            <span className="text-slate-500">Words will appear here in large text…</span>
          ) : null}
        </p>
      </section>

      <div className="glass rounded-3xl p-6">
        <label className={labelCls} htmlFor="manual">Type instead (manual fallback — always available)</label>
        <textarea id="manual" rows={3} className={inputCls} value={manual}
          placeholder="Type what is being said and it appears above in large text…"
          onChange={(e) => setManual(e.target.value)} />
      </div>
    </div>
  );
}
