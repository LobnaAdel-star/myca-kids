'use client';

import { useEffect, useRef } from 'react';
import ReactPlayer from 'react-player';
import { Alert } from '@/components/ui';
import { ACADEMY_LEARN_LABELS, type LearnLabels } from './labels';

export interface HostedVideoProps {
  url: string;
  startAt?: number;
  onProgress?: (positionSec: number, durationSec: number) => void;
  onEnded?: () => void;
  labels?: LearnLabels['lesson'];
}

export function HostedVideo({
  url,
  startAt = 0,
  onProgress,
  onEnded,
  labels = ACADEMY_LEARN_LABELS.lesson,
}: HostedVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const seekedRef = useRef(false);

  useEffect(() => {
    seekedRef.current = false;
  }, [url]);

  if (!url) {
    return (
      <Alert variant="warning" title={labels.videoUnavailableTitle}>
        {labels.videoUnavailableBody}
      </Alert>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-black">
      <ReactPlayer
        ref={videoRef}
        src={url}
        controls
        playsInline
        width="100%"
        height="100%"
        className="absolute inset-0 size-full"
        onTimeUpdate={(event) => {
          const media = event.currentTarget as HTMLVideoElement;
          if (
            !seekedRef.current &&
            startAt > 0 &&
            Number.isFinite(media.duration) &&
            startAt < media.duration
          ) {
            media.currentTime = startAt;
            seekedRef.current = true;
          }
          onProgress?.(media.currentTime, media.duration);
        }}
        onEnded={() => onEnded?.()}
      />
    </div>
  );
}
