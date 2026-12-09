"use client";

import { useEffect, useRef } from "react";

export default function CreationHeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // iOS Safari requires the muted/inline state to be set on the
    // actual media element before attempting autoplay.
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");

    const attemptPlayback = () => {
      if (document.visibilityState !== "visible") return;
      video.muted = true;
      const playback = video.play();
      if (playback && typeof playback.catch === "function") {
        playback.catch(() => {
          // Safari may defer autoplay until the media is ready/visible.
          // Retry on canplay, pageshow and visibilitychange.
        });
      }
    };

    video.addEventListener("loadedmetadata", attemptPlayback);
    video.addEventListener("canplay", attemptPlayback);
    video.addEventListener("playing", () => {
      video.controls = false;
    });
    window.addEventListener("pageshow", attemptPlayback);
    document.addEventListener("visibilitychange", attemptPlayback);
    attemptPlayback();

    return () => {
      video.removeEventListener("loadedmetadata", attemptPlayback);
      video.removeEventListener("canplay", attemptPlayback);
      window.removeEventListener("pageshow", attemptPlayback);
      document.removeEventListener("visibilitychange", attemptPlayback);
    };
  }, []);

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
      controlsList="nodownload noplaybackrate noremoteplayback"
      aria-hidden="true"
    >
      <source src="/videos/creation-hero-video.mp4" type="video/mp4" />
    </video>
  );
}
