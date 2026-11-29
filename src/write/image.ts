/**
 * 썸네일 만들기: 고른 그림을 1200×630(공유 이미지 비율)으로 가운데 맞춰 자르고 WebP로 (Safari처럼 WebP로 못 만들면 JPEG)
 * → 서버로 보내는 크기가 작아지고(보통 100KB 안팎), 사이트의 모든 썸네일 비율이 같아짐
 */
export const THUMB_W = 1200;
export const THUMB_H = 630;

const toBlob = (c: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));
const toDataUrl = (b: Blob) =>
  new Promise<string>((ok, no) => {
    const fr = new FileReader();
    fr.onload = () => ok(String(fr.result));
    fr.onerror = () => no(fr.error);
    fr.readAsDataURL(b);
  });

export async function makeThumbnail(file: Blob): Promise<{ dataUrl: string; base64: string; bytes: number }> {
  if (!file.type.startsWith('image/')) throw new Error('그림 파일이 아닙니다');
  const bmp = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = THUMB_W;
  canvas.height = THUMB_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('이 브라우저에서는 그림을 줄일 수 없습니다');
  const s = Math.max(THUMB_W / bmp.width, THUMB_H / bmp.height);
  const w = bmp.width * s;
  const h = bmp.height * s;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, (THUMB_W - w) / 2, (THUMB_H - h) / 2, w, h);
  bmp.close();
  let blob = await toBlob(canvas, 'image/webp', 0.86);
  if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', 0.88);
  if (!blob) throw new Error('그림을 만들지 못했습니다');
  const dataUrl = await toDataUrl(blob);
  return { dataUrl, base64: dataUrl.slice(dataUrl.indexOf(',') + 1), bytes: blob.size };
}
