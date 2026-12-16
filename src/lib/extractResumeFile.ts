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

  const response = await fetch('/api/resume/extract-file', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type,
      base64Data,
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error || `Failed to extract text from "${file.name}".`);
  }

  if (!payload?.text || typeof payload.text !== 'string' || !payload.text.trim()) {
    throw new Error(`No readable text was found in "${file.name}".`);
  }

  return payload.text.trim();
}
