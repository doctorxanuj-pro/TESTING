// Supabase Edge Function: pdf-proxy
// Proxies remote PDFs with CORS enabled and Range support for pdf.js streaming
// Deploy: supabase functions deploy pdf-proxy
// Usage (client): VITE_PDF_PROXY_URL=https://<project-ref>.functions.supabase.co/pdf-proxy

// deno-lint-ignore-file no-explicit-any
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { PDFDocument, StandardFonts, rgb } from "https://esm.sh/pdf-lib@1.17.1";

serve(async (req: Request) => {
  const urlObj = new URL(req.url);

  // Preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders(),
    });
  }

  const targetRaw = urlObj.searchParams.get("url");
  if (!targetRaw) {
    return json({ error: "Missing 'url' query param" }, 400);
  }
  const normalizeDrive = (u: string) => {
    try {
      if (u.includes('drive.google.com')) {
        const m = u.match(/\/d\/([a-zA-Z0-9-_]+)/) || u.match(/[?&]id=([^&]+)/);
        const id = m?.[1];
        if (id) return `https://drive.google.com/uc?export=download&id=${id}`;
      }
    } catch {}
    return u;
  };
  const target = normalizeDrive(targetRaw);

  try {
    const urlObj = new URL(req.url);
    const stamp = urlObj.searchParams.get("stamp") === "1";

    if (!stamp) {
      const range = req.headers.get("range") ?? undefined;
      const upstream = await fetch(target, {
        method: "GET",
        headers: range ? { Range: range } : undefined,
        redirect: "follow",
      });

      // Stream body and forward important headers
      const headers = new Headers(upstream.headers);
      const status = upstream.status;

      // Force CORS for browsers
      const ch = corsHeaders();
      ch.forEach((v, k) => headers.set(k, v));

      // Set a stable content-type
      headers.set("content-type", "application/pdf");
      // Ensure range support advertized
      if (!headers.has("accept-ranges")) headers.set("accept-ranges", "bytes");
      // Cache to speed up repeat loads
      if (!headers.has("cache-control")) headers.set("cache-control", "public, max-age=600");

      return new Response(upstream.body, { status, headers });
    }

    // Stamped PDF: fetch full, modify, and return
    const res = await fetch(target, { redirect: "follow" });
    if (!res.ok) return json({ error: `Upstream ${res.status}` }, res.status);
    const pdfBytes = new Uint8Array(await res.arrayBuffer());

    const logoUrl = urlObj.searchParams.get("logo") ||
      "https://imgvb.com/images/2025/09/07/4d396afcf420fb8b058443c82e62c305.png";
    const telegramLogo = urlObj.searchParams.get("telegramLogo") ||
      "https://img.icons8.com/color/96/telegram-app--v1.png";
    const siteLink = urlObj.searchParams.get("siteLink") || "https://tester-anuj.netlify.app";
    const telegramLink = urlObj.searchParams.get("telegramLink") || "https://t.me/TESTERANUJ";

    const [logoBytes, tgBytes] = await Promise.all([
      fetch(logoUrl).then(r => r.arrayBuffer()),
      fetch(telegramLogo).then(r => r.arrayBuffer()),
    ]);

    const pdfDoc = await PDFDocument.load(pdfBytes);
    const brandImg = await pdfDoc.embedPng(logoBytes).catch(async () => pdfDoc.embedJpg(logoBytes));
    const tgImg = await pdfDoc.embedPng(tgBytes).catch(async () => pdfDoc.embedJpg(tgBytes));
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const addLink = (page: any, x: number, y: number, w: number, h: number, url: string) => {
      const ctx: any = (pdfDoc as any).context;
      const PDFName: any = (pdfDoc as any).context.constructor.PDFName;
      const linkDict = ctx.obj({
        Type: 'Annot', Subtype: 'Link', Rect: [x, y, x + w, y + h], Border: [0,0,0],
        A: ctx.obj({ Type: 'Action', S: 'URI', URI: url })
      });
      const linkRef = ctx.register(linkDict);
      const existing = page.node.get(PDFName.of('Annots'));
      if (existing) existing.push(linkRef); else page.node.set(PDFName.of('Annots'), ctx.obj([linkRef]));
    };

    for (const page of pdfDoc.getPages()) {
      const { width, height } = page.getSize();

      // Top-right brand logo watermark
      const logoW = width * 0.12;
      const ratio = logoW / brandImg.width;
      const logoH = brandImg.height * ratio;
      const lx = width - logoW - 18;
      const ly = height - logoH - 18;
      page.drawImage(brandImg, { x: lx, y: ly, width: logoW, height: logoH, opacity: 0.55 });
      addLink(page, lx, ly, logoW, logoH, siteLink);

      // Bottom footer
      const footerY = 18;
      const text = "© PROVIDED BY";
      const size = 9;
      const textWidth = font.widthOfTextAtSize(text, size);

      const siteText = siteLink.replace(/^https?:\/\//, "");
      const tgText = "@TESTERANUJ";
      const siteSize = 9;
      const tgSize = 9;
      const siteW = font.widthOfTextAtSize(siteText, siteSize);
      const tgW = font.widthOfTextAtSize(tgText, tgSize);
      const gap = 6;
      const smallLogo = 12;
      const totalW = smallLogo + gap + textWidth + gap + siteW + gap + smallLogo + gap + tgW;
      let startX = (width - totalW) / 2;

      page.drawImage(brandImg, { x: startX, y: footerY, width: smallLogo, height: smallLogo, opacity: 0.95 });
      addLink(page, startX, footerY, smallLogo, smallLogo, siteLink);
      startX += smallLogo + gap;

      page.drawText(text, { x: startX, y: footerY + 2, size, font, color: rgb(0.2,0.2,0.2) });
      startX += textWidth + gap;

      page.drawText(siteText, { x: startX, y: footerY + 2, size: siteSize, font, color: rgb(0,0,0.8) });
      addLink(page, startX, footerY + 1, siteW, siteSize + 3, siteLink);
      startX += siteW + gap;

      page.drawImage(tgImg, { x: startX, y: footerY, width: smallLogo, height: smallLogo, opacity: 0.95 });
      addLink(page, startX, footerY, smallLogo, smallLogo, telegramLink);
      startX += smallLogo + gap;

      page.drawText(tgText, { x: startX, y: footerY + 2, size: tgSize, font, color: rgb(0,0,0.8) });
      addLink(page, startX, footerY + 1, tgW, tgSize + 3, telegramLink);
    }

    const out = await pdfDoc.save();
    const headers = corsHeaders();
    headers.set("content-type", "application/pdf");
    headers.set("cache-control", "public, max-age=600");
    headers.set("content-disposition", "inline; filename=stamped.pdf");
    return new Response(out, { status: 200, headers });
  } catch (e: any) {
    return json({ error: String(e?.message || e) }, 500);
  }
});

function corsHeaders() {
  return new Headers({
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "GET,HEAD,OPTIONS",
    "vary": "origin",
  });
}

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: new Headers({ "content-type": "application/json", ...Object.fromEntries(corsHeaders()) }),
  });
}

