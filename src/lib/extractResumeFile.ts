import { isApiUnavailableError, safeFetchJson } from './safeFetchJson';

function cleanClientText(raw: string): string {
  return raw
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[^\S\n\t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

function looksGarbledPdfText(text: string): boolean {
  if (!text) return true;
  if (/\(cid:\d+\)/i.test(text)) return true;
  const words = text.match(/[a-zA-Z]{2,}/g) || [];
  if (words.length < 8) return true;
  const nonWs = text.replace(/\s+/g, '');
  if (!nonWs) return true;
  const weird = (nonWs.match(/[^\x20-\x7E•–—’‘“”•·]/g) || []).length;
  return weird / nonWs.length > 0.3;
}

async function extractPdfInBrowser(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  try {
    const workerModule = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
    if (workerModule?.default) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;
    }
  } catch {
    // Allow pdfjs fallback if worker URL cannot be resolved
  }

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useWorkerFetch: false,
    disableFontFace: true,
    verbosity: 0,
  });
  const doc = await loadingTask.promise;
  const pageTexts: string[] = [];
  const totalPages = Math.min(doc.numPages || 0, 20);

  for (let p = 1; p <= totalPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    let lastY: number | null = null;
    let lastX: number | null = null;
    let line = '';
    const lines: string[] = [];
    for (const item of content.items as any[]) {
      const str = typeof item?.str === 'string' ? item.str : '';
      const y = Array.isArray(item?.transform) ? item.transform[5] : null;
      const x = Array.isArray(item?.transform) ? item.transform[4] : null;
      const yChanged = lastY !== null && y !== null && Math.abs(y - lastY) > 2.5;
      const xReset = lastX !== null && x !== null && x < lastX - 40 && lastY !== null && y !== null && Math.abs(y - lastY) > 0.5;
      if (yChanged || xReset) {
        if (line.trim()) lines.push(line.trim());
        line = str;
      } else {
        line += (line && str && !line.endsWith(' ') && !str.startsWith(' ') ? ' ' : '') + str;
      }
      if (item?.hasEOL) {
        if (line.trim()) lines.push(line.trim());
        line = '';
      }
      if (y !== null) lastY = y;
      if (x !== null) lastX = x;
    }
    if (line.trim()) lines.push(line.trim());
    pageTexts.push(lines.join('\n'));
  }

  await loadingTask.destroy().catch(() => {});
  return cleanClientText(pageTexts.join('\n\n'));
}

async function extractDocxInBrowser(file: File): Promise<string> {
  const mammothMod: any = await import('mammoth/mammoth.browser.min.js');
  const mammoth = mammothMod?.default || mammothMod;
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return cleanClientText(result?.value || '');
}

async function extractLegacyDocInBrowser(file: File): Promise<string> {
  const buffer = new Uint8Array(await file.arrayBuffer());
  const chunks: string[] = [];
  let current = '';
  for (let i = 0; i + 1 < buffer.length; i += 2) {
    const lo = buffer[i];
    const hi = buffer[i + 1];
    if (hi === 0 && ((lo >= 32 && lo <= 126) || lo === 9 || lo === 10 || lo === 13)) {
      current += lo === 13 ? '\n' : String.fromCharCode(lo);
    } else {
      if (current.trim().length >= 3 && /[a-zA-Z0-9]/.test(current)) chunks.push(current.trim());
      current = '';
    }
  }
  if (current.trim().length >= 3 && /[a-zA-Z0-9]/.test(current)) chunks.push(current.trim());
  return cleanClientText(Array.from(new Set(chunks)).join('\n'));
}

async function extractInBrowserFallback(file: File): Promise<string> {
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
    return await extractPdfInBrowser(file);
  }
  if (
    lowerName.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return await extractDocxInBrowser(file);
  }
  if (lowerName.endsWith('.doc') || file.type === 'application/msword') {
    return await extractLegacyDocInBrowser(file);
  }
  return cleanClientText(await file.text());
}

export async function extractTextFromResumeFile(file: File): Promise<string> {
  const maxBytes = 12 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(`"${file.name}" is larger than 12 MB. Please upload a smaller resume file.`);
  }

  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.txt') || lowerName.endsWith('.md')) {
    const plain = (await file.text()).trim();
    if (!plain) {
      throw new Error(`"${file.name}" appears to be empty.`);
    }
    return plain;
  }

  // For searchable PDFs, try instant on-device extraction first so large files or offline previews work immediately.
  // If sparse or garbled (scanned/image/Canva PDFs), escalate to backend OCR extraction.
  let preBrowserText = '';
  const isPdfFile = lowerName.endsWith('.pdf') || file.type === 'application/pdf';
  if (isPdfFile) {
    try {
      preBrowserText = await extractPdfInBrowser(file);
      if (preBrowserText.length >= 120 && !looksGarbledPdfText(preBrowserText)) {
        return preBrowserText;
      }
    } catch (browserPdfErr) {
      console.warn('Browser PDF extraction failed, escalating to server extractor:', browserPdfErr);
    }
  }

  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error(`Unable to read "${file.name}".`));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error(`Failed to read "${file.name}".`));
    reader.readAsDataURL(file);
  });

  try {
    const payload = await safeFetchJson<{ text?: string }>(
      '/api/resume/extract-file',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          base64Data,
        }),
      },
      `Failed to extract text from "${file.name}"`
    );

    if (payload?.text && typeof payload.text === 'string' && payload.text.trim()) {
      return payload.text.trim();
    }
  } catch (err: any) {
    if (preBrowserText && preBrowserText.length >= 15 && !looksGarbledPdfText(preBrowserText)) {
      return preBrowserText;
    }

    try {
      const browserText = await extractInBrowserFallback(file);
      if (browserText && browserText.length >= 15 && !looksGarbledPdfText(browserText)) {
        return browserText;
      }
    } catch (browserErr) {
      console.warn('Browser resume extraction fallback failed:', browserErr);
    }

    if (isApiUnavailableError(err)) {
      throw new Error(
        `Could not extract readable text from "${file.name}" in the browser. If this is a scanned image PDF, please upload a searchable PDF/DOCX or paste your resume text.`
      );
    }
    throw err;
  }

  if (preBrowserText && preBrowserText.length >= 15) {
    return preBrowserText;
  }
  throw new Error(`No readable text was found in "${file.name}".`);
}
