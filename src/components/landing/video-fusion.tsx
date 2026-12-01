"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useSectionProgress } from "@/lib/use-scroll-progress";
import { PlaceholderMedia } from "./placeholder-media";

type VideoFusionProps = {
  /** Video principal (video1): se muestra arriba. */
  video: string | null;
  /** Póster o video1Poster: imagen de fondo/respaldo o video inferior. */
  poster: string | null;
  /** Video final opcional. Solo se muestra si no se usa como video inferior. */
  video3?: string | null;
};

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);
const easeOut = (value: number) => 1 - Math.pow(1 - value, 3);

/** Detecta si una URL apunta a un video (por extensión o ruta /videos/). */
function isVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return /\.(mp4|webm|mov|m4v|ogv)(?:[?#].*)?$/i.test(url) || url.includes("/videos/");
}

export function VideoFusion({ video, poster, video3 = null }: VideoFusionProps) {
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);

  // Evita duplicar el video principal: si el póster o el video final
  // apuntan al mismo archivo que `video` (datos antiguos o URL pegada
  // dos veces), se tratan como ausentes para no mostrar el mismo clip
  // repetido en la portada.
  const mainVideo = video?.trim() || null;
  const posterUrl =
    poster && poster.trim() && poster.trim() !== mainVideo
      ? poster.trim()
      : null;
  const video3Url =
    video3 && video3.trim() && video3.trim() !== mainVideo
      ? video3.trim()
      : null;

  // Si el póster es un video, no se puede usar como atributo `poster` de
  // <video> (requiere imagen). Se usa solo como fondo del backdrop.
  const posterIsVideo = isVideoUrl(posterUrl);
  const posterAttr = posterIsVideo ? null : posterUrl;

  // Arriba va el video principal; abajo, el primer video distinto disponible
  // entre el póster (si es video) y el video final. Si no hay otro, se repite
  // el principal (misma URL arriba y abajo, sin duplicar capas).
  const topVideo = mainVideo;
  const bottomVideo =
    [posterUrl, video3Url].find(
      (url) => url && isVideoUrl(url) && url !== mainVideo,
    ) ?? mainVideo;

  // El overlay final solo se muestra si `video3` existe y no se está usando
  // como video inferior.
  const showUnified = Boolean(video3Url && video3Url !== bottomVideo);

  const topVideoRef = useRef<HTMLVideoElement>(null);
  const bottomVideoRef = useRef<HTMLVideoElement>(null);
  const unifiedVideoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  const stageRef = useSectionProgress<HTMLDivElement>((progress, element) => {
    const rect = element.getBoundingClientRect();
    const viewport = window.innerHeight;

    // Al terminar de entrar, las mitades ya vienen encaminadas.
    const approach = clamp01((viewport - rect.top) / (viewport * 0.85));
    const enterApproach = 0.45 * easeOut(clamp01((approach - 0.35) / 0.65));
    const enterScroll = easeOut(clamp01(progress / 0.24));
    const enter = Math.max(enterApproach, enterScroll);

    const merge = easeOut(clamp01((progress - 0.18) / 0.1));
    const unified = showUnified
      ? easeOut(clamp01((progress - 0.38) / 0.18))
      : 0;
    const outro = easeOut(clamp01((progress - 0.92) / 0.08));

    element.style.setProperty("--enter", enter.toFixed(4));
    element.style.setProperty("--merge", merge.toFixed(4));
    element.style.setProperty("--unified", unified.toFixed(4));
    element.style.setProperty("--outro", outro.toFixed(4));

    const controls = controlsRef.current;
    if (controls) {
      controls.style.pointerEvents = merge > 0.9 ? "auto" : "none";
    }
  });

  const activeVideos = () =>
    [
      topVideoRef.current,
      bottomVideoRef.current,
      unifiedVideoRef.current,
    ].filter((item): item is HTMLVideoElement => item !== null);

  const toggleMute = () => {
    const next = !muted;
    activeVideos().forEach((item) => {
      item.muted = next;
    });
    setMuted(next);
  };

  const togglePlay = () => {
    const videos = activeVideos();
    if (videos.length === 0) {
      setPlaying((current) => !current);
      return;
    }

    const shouldPlay = videos.some((item) => item.paused);
    videos.forEach((item) => {
      if (shouldPlay) {
        void item.play().catch(() => {});
      } else {
        item.pause();
      }
    });
    setPlaying(shouldPlay);
  };

  return (
    <section aria-labelledby="fusion-title" className="relative">
      <h2 id="fusion-title" className="sr-only">
        Nuestro proceso: dos mitades que se unen en un solo video
      </h2>

      <div ref={stageRef} className="fusion-stage">
        <div className="fusion-sticky">
          <div className="fusion-frame">
            <div aria-hidden className="fusion-backdrop">
              {posterUrl ? (
                posterIsVideo ? (
                  <video
                    src={posterUrl}
                    className="fusion-backdrop-img"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                  />
                ) : (
                  <Image
                    src={posterUrl}
                    alt=""
                    fill
                    sizes="(max-width: 768px) 100vw, 60vw"
                    className="fusion-backdrop-img"
                  />
                )
              ) : null}
            </div>

            <article className="fusion-panel fusion-panel--1">
              <PlaceholderMedia
                label="[Placeholder Video 1 · video superior]"
                hint="1080 × 1920 px · vertical 9:16"
                kind="video"
                src={topVideo}
                poster={posterAttr}
                videoRef={topVideoRef}
                muted={muted}
              />
            </article>

            <article className="fusion-panel fusion-panel--2">
              <PlaceholderMedia
                label="[Placeholder Video 2 · video inferior]"
                hint="1080 × 1920 px · vertical 9:16"
                kind="video"
                src={bottomVideo}
                poster={posterAttr}
                videoRef={bottomVideoRef}
                muted={muted}
              />
            </article>

            <div className="fusion-caption fusion-caption--top">
              <p className="text-[9px] uppercase tracking-[0.28em] text-white/70">
                Mirada uno
              </p>
              <p className="editorial-serif mt-1 text-lg text-white">
                La esencia, de cerca
              </p>
            </div>

            <div className="fusion-caption fusion-caption--bottom">
              <p className="text-[9px] uppercase tracking-[0.28em] text-white/70">
                Mirada dos
              </p>
              <p className="editorial-serif mt-1 text-lg text-white">
                El resultado que se siente
              </p>
            </div>

            {showUnified ? (
              <div className="fusion-unified">
                <PlaceholderMedia
                  label="[Placeholder Video 3 · video final]"
                  hint="9:16 en móvil · 16:9 en escritorio"
                  kind="video"
                  src={video3Url}
                  videoRef={unifiedVideoRef}
                  muted={muted}
                />
                <div aria-hidden className="fusion-unified-shade" />
                <div className="fusion-unified-copy">
                  <p className="text-[9px] uppercase tracking-[0.3em] text-white/70">
                    WePink
                  </p>
                  <p className="editorial-serif mt-1 max-w-md text-2xl leading-tight text-white md:text-4xl">
                    Tu ritual completo, en una sola mirada
                  </p>
                </div>
              </div>
            ) : null}

            <div ref={controlsRef} className="fusion-controls">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Activar sonido" : "Silenciar video"}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-black/55 text-white transition hover:bg-black/75"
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
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-black/55 text-white transition hover:bg-black/75"
              >
                {playing ? (
                  <Pause className="h-4 w-4" aria-hidden />
                ) : (
                  <Play className="h-4 w-4" aria-hidden />
                )}
              </button>
            </div>
          </div>

          <div aria-hidden className="fusion-outro" />
        </div>
      </div>
    </section>
  );
}
