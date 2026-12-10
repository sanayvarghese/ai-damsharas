"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { ReelIcon } from "./Icons";

function FrameImage({
  src,
  onLoad,
}: {
  src: string;
  onLoad?: () => void;
}) {
  const [loaded, setLoaded] = useState(false);

  // A cached image can be complete before onLoad is attached; check on mount.
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, []);

  return (
    <>
      {!loaded && (
        <div className="screen-loading" aria-hidden="true">
          <ReelIcon width={44} height={44} />
        </div>
      )}
      <motion.img
        ref={ref}
        src={src}
        alt="AI-generated clue for the secret movie"
        initial={{ opacity: 0, scale: 1.04 }}
        animate={loaded ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.04 }}
        transition={{ duration: 0.7, ease: EASE }}
        onLoad={() => {
          setLoaded(true);
          onLoad?.();
        }}
      />
    </>
  );
}

export default function FilmFrame({
  src,
  onLoad,
}: {
  src: string;
  onLoad?: () => void;
}) {
  return (
    <div className="film-screen">
      {src ? (
        <FrameImage key={src} src={src} onLoad={onLoad} />
      ) : (
        <div className="screen-loading" aria-hidden="true">
          <ReelIcon width={44} height={44} />
        </div>
      )}
    </div>
  );
}
