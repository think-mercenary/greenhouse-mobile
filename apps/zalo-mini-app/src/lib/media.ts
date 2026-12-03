import { chooseImage } from 'zmp-sdk/apis';

const inZalo = () => /zalo/i.test(navigator.userAgent);
/**
 * Chọn / chụp ảnh. Trong Zalo dùng chooseImage (zmp-sdk) rồi đọc file tạm thành Blob;
 * ngoài Zalo (trình duyệt khi phát triển) dùng thẻ input file.
 */
export async function pickImages(count = 1): Promise<Blob[]> {
  if (inZalo()) {
    const r = await chooseImage({ count, sourceType: ['album', 'camera'] });
    const paths = r.tempFiles?.map((f) => f.path) ?? r.filePaths ?? [];
    return Promise.all(paths.slice(0, count).map(async (p) => (await fetch(p)).blob()));
  }
  return new Promise((resolve) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = 'image/*'; i.multiple = count > 1;
    i.onchange = () => resolve([...(i.files ?? [])].slice(0, count));
    i.click();
  });
}
