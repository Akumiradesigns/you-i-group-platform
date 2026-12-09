"use client";

import { useCallback, useEffect, useRef } from "react";

export default function CreationHeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  const startPlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    const attempt = video.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => {
        // Retry when Safari reports that the media is ready or the page returns.
      });
    }
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    startPlayback();
    const retry = () => startPlayback();
    video.addEventListener("loadedmetadata", retry);
    video.addEventListener("canplay", retry);
    video.addEventListener("canplaythrough", retry);
    document.addEventListener("visibilitychange", retry);
    window.addEventListener("pageshow", retry);
    return () => {
      video.removeEventListener("loadedmetadata", retry);
      video.removeEventListener("canplay", retry);
      video.removeEventListener("canplaythrough", retry);
      document.removeEventListener("visibilitychange", retry);
      window.removeEventListener("pageshow", retry);
    };
  }, [startPlayback]);

  return (
    <video
      ref={videoRef}
      className="creation-hero-video"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      controls={false}
      disablePictureInPicture
      disableRemotePlayback
      controlsList="nodownload noplaybackrate noremoteplayback"
      aria-hidden="true"
      tabIndex={-1}
    >
      <source src="/videos/creation-hero-video.mp4" type="video/mp4" />
    </video>
  );
}
