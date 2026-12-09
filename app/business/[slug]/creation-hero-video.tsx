"use client";

export default function CreationHeroVideo() {
  return (
    <video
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
    >
      <source src="/videos/creation-hero-video.mp4" type="video/mp4" />
    </video>
  );
}
