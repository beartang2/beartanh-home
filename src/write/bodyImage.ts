/**
 * 본문 그림 만들기 (2026-12-04): 고른·붙여 넣은 그림 → 가로 1600px 이하로 줄여 WebP(못 만들면 JPEG)로 다시 저장
 *  - 캔버스로 다시 그려 저장하므로 사진 속 위치(GPS) 같은 메타데이터가 빠짐
 *  - 이름 = img-<파일 내용 SHA-256 앞 16자>-<가로>x<세로>.<확장자> — 서버(worker/images.ts)가 같은 규칙으로 다시 확인
 *  - 1.5MB를 넘으면 화질을 낮추고, 그래도 크면 크기를 줄여 다시
 */
const MAX_W = 1600;
const MAX_H = 2400;
const MAX_BYTES = 1.5 * 1024 * 1024;

export interface BodyImage {
  path: string;
  dataUrl: string;
  base64: string;
  bytes: number;
}

const toBlob = (c: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));
const toDataUrl = (b: Blob) =>
  new Promise<string>((ok, no) => {
    const fr = new FileReader();
    fr.onload = () => ok(String(fr.result));
    fr.onerror = () => no(fr.error);
    fr.readAsDataURL(b);
  });

async function encode(bmp: ImageBitmap, scale: number): Promise<{ blob: Blob; w: number; h: number }> {
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('이 브라우저에서는 그림을 줄일 수 없습니다');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, w, h);
  let blob: Blob | null = null;
  for (const q of [0.9, 0.8, 0.7]) {
    blob = await toBlob(canvas, 'image/webp', q);
    if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', q); // WebP를 못 만드는 브라우저
    if (blob && blob.size <= MAX_BYTES) break;
  }
  if (!blob) throw new Error('그림을 만들지 못했습니다');
  return { blob, w, h };
}

export async function makeBodyImage(file: Blob): Promise<BodyImage> {
  if (!file.type.startsWith('image/')) throw new Error('그림 파일이 아닙니다');
  const bmp = await createImageBitmap(file);
  try {
    let scale = Math.min(1, MAX_W / bmp.width, MAX_H / bmp.height);
    let out = await encode(bmp, scale);
    while (out.blob.size > MAX_BYTES && scale > 0.2) {
      scale *= 0.75;
      out = await encode(bmp, scale);
    }
    if (out.blob.size > MAX_BYTES) throw new Error('그림이 너무 큽니다 (줄여도 1.5MB를 넘습니다)');
    const ext = out.blob.type === 'image/webp' ? 'webp' : 'jpg';
    const digest = await crypto.subtle.digest('SHA-256', await out.blob.arrayBuffer());
    const hash = [...new Uint8Array(digest)]
      .slice(0, 8)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    const dataUrl = await toDataUrl(out.blob);
    return { path: `/news-images/img-${hash}-${out.w}x${out.h}.${ext}`, dataUrl, base64: dataUrl.slice(dataUrl.indexOf(',') + 1), bytes: out.blob.size };
  } finally {
    bmp.close();
  }
}
