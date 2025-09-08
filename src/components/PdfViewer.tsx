import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  ArrowLeft, FileText, ZoomIn, ZoomOut, Maximize2, Minimize2,
  ChevronLeft, ChevronRight, RotateCcw, RotateCw, Globe, Send
} from "lucide-react";

// Using pdfjs to render with controls similar to browser viewer
import { GlobalWorkerOptions, getDocument, type PDFDocumentProxy } from "pdfjs-dist";
// Tell Vite to give us a URL to the worker file
// @ts-ignore - Vite query param
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
GlobalWorkerOptions.workerSrc = workerSrc;

interface PdfViewerProps {
  pdfUrl: string;
  title: string;
  onBack: () => void;
  onDownload?: () => void;
}

export const PdfViewer = ({ pdfUrl, title, onBack, onDownload }: PdfViewerProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(1);
  const [scale, setScale] = useState(1); // 1 = 100%
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [progress, setProgress] = useState<{ loaded: number; total: number }>({ loaded: 0, total: 0 });

  const extractDriveId = (url: string) => {
    return url.match(/\/d\/([a-zA-Z0-9-_]+)/)?.[1] || url.match(/[?&]id=([^&]+)/)?.[1] || null;
  };

  // URL used by pdf.js (requires CORS). For Google Drive, use direct download endpoint.
  const normalizePdfUrl = (url: string) => {
    if (url.includes('drive.google.com')) {
      const id = extractDriveId(url);
      if (id) return `https://drive.google.com/uc?export=download&id=${id}`;
    }
    return url;
  };

  // List of CORS proxy fallbacks (only if direct fetch fails)
  const buildProxyUrls = (url: string) => [
    // Git's public CORS proxy
    `https://cors.isomorphic-git.org/${url}`,
    // AllOrigins raw endpoint
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  ];

  const resolvedUrl = normalizePdfUrl(pdfUrl);
  const preferredProxyUrl = (import.meta as any).env?.VITE_PDF_PROXY_URL
    ? `${(import.meta as any).env.VITE_PDF_PROXY_URL}?url=${encodeURIComponent(resolvedUrl)}`
    : null;

  useEffect(() => {
    let cancelled = false;
    let task: any | null = null;
    let watchdog: any | null = null;

    const ATTEMPT_TIMEOUT_MS = 8000; // per-URL try timeout

    const resetWatchdog = () => {
      if (watchdog) clearTimeout(watchdog);
      watchdog = setTimeout(() => {
        try { task?.destroy(); } catch {}
      }, ATTEMPT_TIMEOUT_MS);
    };

    setLoading(true);
    setError(null);
    setDoc(null);
    setProgress({ loaded: 0, total: 0 });

    const tryUrls = [
      ...(preferredProxyUrl ? [preferredProxyUrl] : []),
      resolvedUrl,
      ...buildProxyUrls(resolvedUrl),
    ];

    const attemptLoad = async (u: string) => {
      task = getDocument({ url: u, withCredentials: false });
      resetWatchdog();
      task.onProgress = (p: any) => {
        if (!cancelled) setProgress({ loaded: p.loaded, total: p.total || 0 });
        resetWatchdog();
      };
      const pdf = await task.promise;
      if (watchdog) clearTimeout(watchdog);
      return pdf;
    };

    (async () => {
      for (const u of tryUrls) {
        try {
          const pdf = await attemptLoad(u);
          if (cancelled) {
            try { await task?.destroy(); } catch {}
            return;
          }
          setDoc(pdf);
          setNumPages(pdf.numPages);
          setPageNumber(1);
          setLoading(false);
          return; // success
        } catch (e) {
          try { await task?.destroy(); } catch {}
          task = null;
          continue; // try next URL
        }
      }
      if (!cancelled) {
        setLoading(false);
        setError('Unable to load PDF');
      }
    })();

    return () => {
      cancelled = true;
      if (watchdog) clearTimeout(watchdog);
      try { task?.destroy(); } catch {}
    };
  }, [resolvedUrl]);

  useEffect(() => {
    const render = async () => {
      if (!doc || !canvasRef.current) return;
      try {
        const page = await doc.getPage(pageNumber);
        const viewport = page.getViewport({ scale, rotation });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        await page.render({ canvasContext: context as any, viewport }).promise;
      } catch (e) {
        console.error('PDF render error', e);
        setError('Failed to render PDF');
      }
    };
    render();
  }, [doc, pageNumber, scale, rotation]);

  // Fullscreen handling
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (e) {
      console.warn('Fullscreen not available:', e);
    }
  };


  const zoomLevels = [0.5, 0.75, 1, 1.25, 1.5, 2];

  return (
    <div className="min-h-screen bg-background">
      {/* Toolbar */}
      <div className="bg-gradient-hero text-primary-foreground p-3 shadow-elegant">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {/* Back (1) */}
            <Button onClick={onBack} variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <div className="hidden sm:block">
              <div className="font-semibold leading-tight">{title}</div>
              <div className="text-xs opacity-80">PDF Viewer</div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Page nav */}
            <Button variant="secondary" size="icon" onClick={() => setPageNumber(p => Math.max(1, p - 1))} disabled={pageNumber <= 1}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-sm whitespace-nowrap px-2">
              <input
                className="w-12 text-center text-black rounded-sm px-1 py-0.5"
                type="number"
                min={1}
                max={numPages}
                value={pageNumber}
                onChange={(e) => {
                  const val = Math.min(Math.max(1, Number(e.target.value || 1)), numPages);
                  setPageNumber(val);
                }}
              />
              <span className="ml-1 opacity-80">of {numPages}</span>
            </div>
            <Button variant="secondary" size="icon" onClick={() => setPageNumber(p => Math.min(numPages, p + 1))} disabled={pageNumber >= numPages}>
              <ChevronRight className="h-4 w-4" />
            </Button>

            {/* Zoom */}
            <Button variant="secondary" size="icon" onClick={() => setScale(s => Math.max(0.25, Math.round((s - 0.1) * 10) / 10))}>
              <ZoomOut className="h-4 w-4" />
            </Button>
            <select
              className="text-black text-sm rounded-sm px-1 py-1"
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
            >
              {zoomLevels.map(z => (
                <option key={z} value={z}>{Math.round(z * 100)}%</option>
              ))}
            </select>
            <Button variant="secondary" size="icon" onClick={() => setScale(s => Math.min(3, Math.round((s + 0.1) * 10) / 10))}>
              <ZoomIn className="h-4 w-4" />
            </Button>

            {/* Rotate */}
            <Button variant="secondary" size="icon" onClick={() => setRotation(r => ((r + 270) % 360) as any)}>
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button variant="secondary" size="icon" onClick={() => setRotation(r => ((r + 90) % 360) as any)}>
              <RotateCw className="h-4 w-4" />
            </Button>

            {/* Fullscreen */}
            <Button onClick={toggleFullscreen} variant="secondary" size="icon" title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}>
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>

            {/* Back (2) icon-only */}
            <Button onClick={onBack} variant="secondary" size="icon" title="Back to list">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* PDF Canvas */}
      <div className="container mx-auto px-4 py-4">
        <Card className="shadow-elegant">
          <CardContent className="p-0">
            {loading && (
              <div className="flex items-center justify-center h-96">
                <div className="text-center">
                  <div className="animate-pulse-glow text-4xl mb-2">📄</div>
                  <div className="text-xl">Loading PDF... {progress.total ? Math.round((progress.loaded / progress.total) * 100) : 0}%</div>
                  <div className="w-64 h-2 bg-white/20 rounded overflow-hidden mt-3 mx-auto">
                    <div
                      className="h-full bg-blue-500"
                      style={{ width: `${progress.total ? Math.round((progress.loaded / progress.total) * 100) : 0}%`, transition: 'width 200ms linear' }}
                    ></div>
                  </div>
                  {progress.total > 0 && (
                    <div className="text-xs opacity-80 mt-2">
                      {((progress.loaded || 0) / 1_000_000).toFixed(1)} MB / {(progress.total / 1_000_000).toFixed(1)} MB
                    </div>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-center justify-center h-96">
                <div className="text-center">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">{error}</h3>
                  <p className="text-muted-foreground">Please go back and try again from the Tests page.</p>
                </div>
              </div>
            )}

            {!loading && !error && (
              <>
                <div ref={containerRef} className="w-full overflow-auto bg-muted/20">
                  <div className="relative flex justify-center p-4">
                    <canvas ref={canvasRef} className="shadow bg-white" />
                    {/* View-only logo overlay */}
                    <img
                      src="https://imgvb.com/images/2025/09/07/4d396afcf420fb8b058443c82e62c305.png"
                      alt="Brand"
                      className="pointer-events-none select-none absolute top-4 right-6 opacity-40 w-14 h-14"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
                {/* Footer attribution under viewer */}
                <div className="px-4 pb-4">
                  <div className="mx-auto max-w-5xl text-xs sm:text-sm rounded-md bg-muted/30 border border-muted-foreground/20 p-2 sm:p-3 flex flex-wrap items-center gap-3 justify-center">
                    <span className="opacity-80">© PROVIDED BY</span>
                    <a href="https://tester-anuj.netlify.app" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">
                      <Globe className="w-3.5 h-3.5" />
                      https://tester-anuj.netlify.app
                    </a>
                    <span className="opacity-50">•</span>
                    <a href="https://t.me/TESTERANUJ" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">
                      <Send className="w-3.5 h-3.5" />
                      @TESTERANUJ
                    </a>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
