import fs from 'node:fs';
import path from 'node:path';

const SUPPORTED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
const FALLBACK_PLACEHOLDER = '/images/gallery-placeholder.svg';

/**
 * Mencari file gambar lokal pada folder `public/image/<baseName>.(png|jpg|jpeg|webp)`
 * dan fallback aman ke placeholder apabila file belum ditambahkan pengelola.
 */
export function resolveLocalSectionImage(baseName: string): {
  src: string;
  isCustom: boolean;
} {
  const imageDir = path.join(process.cwd(), 'public', 'image');
  for (const ext of SUPPORTED_EXTENSIONS) {
    const fileName = `${baseName}${ext}`;
    const fullPath = path.join(imageDir, fileName);
    if (fs.existsSync(fullPath)) {
      return {
        src: `/image/${fileName}`,
        isCustom: true,
      };
    }
  }

  return {
    src: FALLBACK_PLACEHOLDER,
    isCustom: false,
  };
}
