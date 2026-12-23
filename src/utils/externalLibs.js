/**
 * Loader ringan untuk SheetJS (XLSX) & PptxGenJS via CDN
 * agar upload/ekspor Excel (.xlsx/.xls/.csv) dan PPT (.pptx) berjalan mulus di browser.
 */

const scriptPromises = {};

function loadScriptOnce(url) {
  if (scriptPromises[url]) return scriptPromises[url];
  scriptPromises[url] = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${url}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') {
        resolve();
        return;
      }
      existing.addEventListener('load', resolve);
      existing.addEventListener('error', () => reject(new Error(`Gagal memuat pustaka dari ${url}`)));
      return;
    }
    const script = document.createElement('script');
    script.src = url;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = '1';
      resolve();
    };
    script.onerror = () => reject(new Error(`Gagal memuat pustaka dari ${url}. Periksa koneksi internet.`));
    document.head.appendChild(script);
  });
  return scriptPromises[url];
}

export async function loadXlsx() {
  if (window.XLSX) return window.XLSX;
  await loadScriptOnce('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
  if (!window.XLSX) throw new Error('Pustaka Excel (XLSX) belum tersedia.');
  return window.XLSX;
}

export async function loadExcelJs() {
  if (window.ExcelJS) return window.ExcelJS;
  await loadScriptOnce('https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js');
  if (!window.ExcelJS) throw new Error('Pustaka ExcelJS belum tersedia.');
  return window.ExcelJS;
}

export async function loadPptxGen() {
  let ctor = window.pptxgen || window.PptxGenJS;
  if (ctor) return ctor;
  await loadScriptOnce('https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js');
  ctor = window.pptxgen || window.PptxGenJS;
  if (!ctor) throw new Error('Pustaka PowerPoint (PptxGenJS) belum tersedia.');
  return ctor;
}

export function excelColumnToIndex(column) {
  let result = 0;
  for (const ch of String(column || '').toUpperCase()) {
    result = result * 26 + ch.charCodeAt(0) - 64;
  }
  return result - 1;
}
