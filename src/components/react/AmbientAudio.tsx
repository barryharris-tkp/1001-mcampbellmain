import { useEffect, useRef, useState } from "react";

export default function AmbientAudio({ volume, visible }: { volume: number; visible: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const fading = useRef(false);
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !enabled || !visible;
    if (!visible) {
      audio.pause();
      return;
    }
    if (!enabled) {
      // Silence immediately, but let a quick second click reuse pending playback.
      if (audio.paused) return;
      const timer = window.setTimeout(() => audio.pause(), 250);
      return () => window.clearTimeout(timer);
    }

    if (audio.error) audio.load();
    let cancelled = false;
    function fail() {
      if (cancelled) return;
      setEnabled(false);
      setFailed(true);
    }
    function handlePause() {
      // A queued pause event may belong to an earlier toggle.
      if (audio?.paused) fail();
    }
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", fail);
    // play() also observes an outstanding request when unmuting mid-load.
    audio.play().catch(fail);
    return () => {
      cancelled = true;
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", fail);
    };
  }, [enabled, visible]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !enabled || !visible) {
      fading.current = false;
      return;
    }
    // Apply the initial level immediately. Only fade between landscape views.
    const from = fading.current ? audio.volume : volume;
    fading.current = true;
    let frame = 0;
    const start = performance.now();
    function fade(now: number) {
      // The first frame timestamp can precede performance.now() for this effect.
      const progress = Math.max(0, Math.min(1, (now - start) / 1500));
      try {
        audio!.volume = from + (volume - from) * progress;
      } catch {
        // Some phones only support hardware volume controls.
        return;
      }
      if (from !== volume && progress < 1) frame = requestAnimationFrame(fade);
    }
    fade(start);
    return () => cancelAnimationFrame(frame);
  }, [enabled, visible, volume]);

  return (
    <>
      <audio
        ref={audioRef}
        src="/videos/valley/creek.mp3"
        preload="none"
        loop
      />
      <button
        type="button"
        className="creek-audio"
        aria-pressed={enabled}
        aria-label="Creek sound"
        title={enabled ? "Mute creek sound" : "Play creek sound"}
        onClick={() => {
          setFailed(false);
          setEnabled(previous => !previous);
        }}
      >
        <span className="waveform" aria-hidden="true">
          {[6, 13, 21, 10, 16, 8, 4].map((height, i) => (
            <i key={height} style={{ height, animationDelay: `-${i * 0.23}s` }} />
          ))}
        </span>
        <span>{failed ? "Retry sound" : "Creek sound"}</span>
        <span className="sound-state">{enabled ? "On" : "Off"}</span>
      </button>
      {failed && <span className="sr-only" role="alert">Unable to play creek sound. Try again.</span>}
    </>
  );
}
