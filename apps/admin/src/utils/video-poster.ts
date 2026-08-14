/** 后台列表卡片无海报时的占位图（避免把 .mp4 当地址） */
export const VIDEO_POSTER_FALLBACK =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
      <rect fill="#1a1a1a" width="160" height="160"/>
      <circle cx="80" cy="80" r="28" fill="none" stroke="#fff" stroke-width="3"/>
      <polygon fill="#fff" points="74,64 74,96 102,80"/>
    </svg>`,
  );

function posterFileName(sourceName: string) {
  const base = String(sourceName || 'video')
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '_')
    .slice(0, 40);
  return `${base || 'video'}-poster.jpg`;
}

/**
 * 从本地视频 File 截取约 0.1s 处的一帧 JPEG。失败返回 null，不阻断上传。
 */
export function captureVideoPoster(file: File): Promise<File | null> {
  return new Promise((resolve) => {
    if (!file || !file.size) {
      resolve(null);
      return;
    }

    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    let settled = false;

    const finish = (result: File | null) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(null), 8000);

    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = url;

    video.onerror = () => {
      window.clearTimeout(timer);
      finish(null);
    };

    video.onloadeddata = () => {
      try {
        const seekTo = Math.min(0.1, Math.max(0, (video.duration || 1) * 0.02));
        video.currentTime = seekTo;
      } catch {
        window.clearTimeout(timer);
        finish(null);
      }
    };

    video.onseeked = () => {
      try {
        const w = video.videoWidth || 0;
        const h = video.videoHeight || 0;
        if (!w || !h) {
          window.clearTimeout(timer);
          finish(null);
          return;
        }
        const max = 720;
        const scale = Math.min(1, max / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          window.clearTimeout(timer);
          finish(null);
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            window.clearTimeout(timer);
            if (!blob) {
              finish(null);
              return;
            }
            finish(
              new File([blob], posterFileName(file.name), {
                type: 'image/jpeg',
              }),
            );
          },
          'image/jpeg',
          0.82,
        );
      } catch {
        window.clearTimeout(timer);
        finish(null);
      }
    };
  });
}
