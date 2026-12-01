"use client";

import { useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useParallax } from "@/lib/use-scroll-progress";
import { PlaceholderMedia } from "./placeholder-media";

type ParallaxMediaProps = {
  label: string;
  hint?: string;
  src?: string | null;
  kind?: "image" | "video";
  strength?: number;
  className?: string;
  sizes?: string;
  priority?: boolean;
  controls?: boolean;
};

export function ParallaxMedia({
  label,
  hint,
  src,
  kind = "image",
  strength = 26,
  className = "",
  sizes = "(max-width: 1024px) 100vw, 55vw",
  priority = false,
  controls = false,
}: ParallaxMediaProps) {
  const layerRef = useParallax<HTMLDivElement>(strength);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);

  const toggleMute = () => {
    const video = videoRef.current;
    if (video) video.muted = !video.muted;
    setMuted((current) => !current);
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) {
      setPlaying((current) => !current);
      return;
    }
    if (video.paused) {
      void video.play().catch(() => {});
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  };

  return (
    <div className={`group relative overflow-hidden ${className}`}>
      <div ref={layerRef} className="parallax-layer absolute inset-[-8%]">
        <PlaceholderMedia
          label={label}
          hint={hint}
          src={src}
          kind={kind}
          sizes={sizes}
          priority={priority}
          videoRef={videoRef}
          muted={muted}
          className="h-full w-full transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
        />
      </div>

      {controls ? (
        <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Activar sonido" : "Silenciar video"}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/55"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" aria-hidden />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? "Pausar video" : "Reproducir video"}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/55"
          >
            {playing ? (
              <Pause className="h-4 w-4" aria-hidden />
            ) : (
              <Play className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>
      ) : null}
    </div>
  );
}
