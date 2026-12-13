import { useEffect, useRef, useState } from "react";

export default function AmbientAudio({ volume, visible }: { volume: number; visible: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !enabled) return;
    if (!visible) {
      audio.pause();
      return;
    }

    let cancelled = false;
    let frame: number;
    const start = performance.now();
    const from = audio.paused ? 0 : audio.volume;
    function fade(now: number) {
      const progress = Math.min(1, (now - start) / 1500);
      try {
        audio!.volume = from + (volume - from) * progress;
      } catch {
        // Some phones only support hardware volume controls.
        return;
      }
      if (progress < 1) frame = requestAnimationFrame(fade);
    }
    fade(start);
    if (audio.paused) {
      audio.play().catch(() => {
        if (cancelled) return;
        setEnabled(false);
        setFailed(true);
      });
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [enabled, visible, volume]);

  return (
    <>
      <audio ref={audioRef} src="/videos/valley/creek.mp3" preload="none" loop />
      <button
        type="button"
        className="creek-audio"
        aria-pressed={enabled}
        aria-label="Creek sound"
        title={enabled ? "Mute creek sound" : "Play creek sound"}
        onClick={() => {
          setFailed(false);
          if (enabled) audioRef.current?.pause();
          setEnabled(!enabled);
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
