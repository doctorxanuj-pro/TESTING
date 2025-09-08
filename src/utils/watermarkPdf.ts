import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface WatermarkOptions {
  brandLogoUrl?: string;
  telegramLogoUrl?: string;
  siteLink?: string;
  telegramLink?: string;
  logoOpacity?: number;
  logoScale?: number; // fraction of page width
}

const DEFAULT_BRAND = 'https://imgvb.com/images/2025/09/07/4d396afcf420fb8b058443c82e62c305.png';
const DEFAULT_TG = 'https://img.icons8.com/color/96/telegram-app--v1.png';
const DEFAULT_SITE = 'https://tester-anuj.netlify.app';
const DEFAULT_TG_LINK = 'https://t.me/TESTERANUJ';

// Try URL list with small CORS-friendly fallbacks
async function fetchArrayBufferWithFallback(url: string): Promise<ArrayBuffer> {
  const preferredProxy = (import.meta as any).env?.VITE_PDF_PROXY_URL
    ? `${(import.meta as any).env.VITE_PDF_PROXY_URL}?url=${encodeURIComponent(url)}`
    : null;
  const candidates = [
    ...(preferredProxy ? [preferredProxy] : []),
    url,
    `https://cors.isomorphic-git.org/${url}`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  ];
  let lastErr: any = null;
  for (const u of candidates) {
    try {
      const r = await fetch(u);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.arrayBuffer();
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Unable to fetch resource');
}

function addLinkAnnotation(pdfDoc: PDFDocument, page: any, x: number, y: number, width: number, height: number, url: string) {
  // Internal pdf-lib API usage for link annotations
  const ctx = (pdfDoc as any).context;
  const PDFName = (pdfDoc as any)._nodeFactory.constructor.PDFName || (pdfDoc as any).context.constructor.PDFName; // fallback
  const linkDict = ctx.obj({
    Type: 'Annot',
    Subtype: 'Link',
    Rect: [x, y, x + width, y + height],
    Border: [0, 0, 0],
    A: ctx.obj({ Type: 'Action', S: 'URI', URI: url }),
  });
  const linkRef = ctx.register(linkDict);
  const existing = page.node.get(PDFName.of('Annots'));
  if (existing) {
    existing.push(linkRef);
  } else {
    page.node.set(PDFName.of('Annots'), ctx.obj([linkRef]));
  }
}

export async function watermarkPdfFromUrl(pdfUrl: string, opts: WatermarkOptions = {}) {
  const brandLogoUrl = opts.brandLogoUrl || DEFAULT_BRAND;
  const telegramLogoUrl = opts.telegramLogoUrl || DEFAULT_TG;
  const siteLink = opts.siteLink || DEFAULT_SITE;
  const telegramLink = opts.telegramLink || DEFAULT_TG_LINK;
  const logoOpacity = opts.logoOpacity ?? 0.55;
  const logoScale = opts.logoScale ?? 0.12;

  const [pdfBytes, brandBytes, tgBytes] = await Promise.all([
    fetchArrayBufferWithFallback(pdfUrl),
    fetch(brandLogoUrl).then(r => r.arrayBuffer()),
    fetch(telegramLogoUrl).then(r => r.arrayBuffer()),
  ]);

  const pdfDoc = await PDFDocument.load(pdfBytes);
  const brandImg = await pdfDoc.embedPng(brandBytes).catch(async () => pdfDoc.embedJpg(brandBytes));
  const tgImg = await pdfDoc.embedPng(tgBytes).catch(async () => pdfDoc.embedJpg(tgBytes));
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (const page of pdfDoc.getPages()) {
    const { width, height } = page.getSize();

    // Top-right brand logo
    const logoW = width * logoScale;
    const ratio = logoW / brandImg.width;
    const logoH = brandImg.height * ratio;
    const lx = width - logoW - 18;
    const ly = height - logoH - 18;
    page.drawImage(brandImg, { x: lx, y: ly, width: logoW, height: logoH, opacity: logoOpacity });
    addLinkAnnotation(pdfDoc, page, lx, ly, logoW, logoH, siteLink);

    // Bottom footer
    const footerY = 18; // bottom margin
    const text = '© PROVIDED BY';
    const size = 9;
    const textWidth = font.widthOfTextAtSize(text, size);

    // Place centered: [logo] text [site] • [tgLogo] @TESTERANUJ
    const siteText = siteLink.replace(/^https?:\/\//, '');
    const tgText = '@TESTERANUJ';
    const siteSize = 9;
    const tgSize = 9;

    const siteW = font.widthOfTextAtSize(siteText, siteSize);
    const tgW = font.widthOfTextAtSize(tgText, tgSize);
    const gap = 6;
    const smallLogo = 12;

    const totalW = smallLogo + gap + textWidth + gap + siteW + gap + smallLogo + gap + tgW;
    let startX = (width - totalW) / 2;

    // website logo small
    page.drawImage(brandImg, { x: startX, y: footerY, width: smallLogo, height: smallLogo, opacity: 0.9 });
    addLinkAnnotation(pdfDoc, page, startX, footerY, smallLogo, smallLogo, siteLink);
    startX += smallLogo + gap;

    // text
    page.drawText(text, { x: startX, y: footerY + 2, size, font, color: rgb(0.2, 0.2, 0.2) });
    startX += textWidth + gap;

    // site link
    page.drawText(siteText, { x: startX, y: footerY + 2, size: siteSize, font, color: rgb(0, 0, 0.8) });
    addLinkAnnotation(pdfDoc, page, startX, footerY + 1, siteW, siteSize + 3, siteLink);
    startX += siteW + gap;

    // telegram logo + handle
    page.drawImage(tgImg, { x: startX, y: footerY, width: smallLogo, height: smallLogo, opacity: 0.95 });
    addLinkAnnotation(pdfDoc, page, startX, footerY, smallLogo, smallLogo, telegramLink);
    startX += smallLogo + gap;

    page.drawText(tgText, { x: startX, y: footerY + 2, size: tgSize, font, color: rgb(0, 0, 0.8) });
    addLinkAnnotation(pdfDoc, page, startX, footerY + 1, tgW, tgSize + 3, telegramLink);
  }

  const out = await pdfDoc.save();
  return new Blob([out], { type: 'application/pdf' });
}

