import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { strToU8, zipSync } from 'fflate';
import { Platform } from 'react-native';
import { i18nNow, type I18n } from '@/i18n';

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export function htmlDoc(i: I18n, title: string, body: string) {
  return `<!doctype html><html lang="${i.lang}" dir="${i.rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page{margin:16mm}body{font-family:${i.rtl ? "Cairo_400Regular,'Cairo'," : "PlusJakartaSans_400Regular,'Plus Jakarta Sans',"}Tahoma,Arial,sans-serif;color:#173B57;font-size:13px;margin:0}
h1{font-size:22px;margin:0;color:#1769AA}h2{font-size:15px;margin:20px 0 8px}table{width:100%;border-collapse:collapse}th{text-align:start;color:#5A6B7D;font-size:11px;background:#F5F9FC}th,td{padding:8px 6px;border-bottom:1px solid #E5EDF3;vertical-align:top}
.end{text-align:end}.row{display:flex;justify-content:space-between;gap:24px}.muted{color:#5A6B7D;font-size:12px}.sum{width:300px;margin-inline-start:auto;margin-top:14px}.sum td{border:0;padding:4px 6px}.total td{font-weight:700;font-size:16px;border-top:2px solid #2196D2}</style></head><body>${body}</body></html>`;
}
/** Opens the print dialog; every platform's dialog can also save the page as a PDF. */
export async function printHtml(html: string) {
  if (Platform.OS !== 'web') { await Print.printAsync({ html }); return; }
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(f);
  f.contentDocument!.write(html); f.contentDocument!.close();
  await new Promise((r) => setTimeout(r, 250));
  f.contentWindow!.focus(); f.contentWindow!.print();
  setTimeout(() => f.remove(), 60000);
}
export async function savePdf(html: string) {
  if (Platform.OS === 'web') return printHtml(html);
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}

type Cell = string | number;
const col = (n: number): string => (n >= 26 ? col(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + (n % 26));
/** A minimal, valid .xlsx workbook: numbers stay numbers so totals can be summed. */
export function xlsx(sheets: { name: string; rows: Cell[][] }[], rtl: boolean): Uint8Array {
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'; const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'; const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(`${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, k) => `<Override PartName="/xl/worksheets/sheet${k + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    '_rels/.rels': strToU8(`${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    'xl/workbook.xml': strToU8(`${H}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${sheets.map((s, k) => `<sheet name="${esc(s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31))}" sheetId="${k + 1}" r:id="rId${k + 1}"/>`).join('')}</sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8(`${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, k) => `<Relationship Id="rId${k + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${k + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`),
    'xl/styles.xml': strToU8(`${H}<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`),
  };
  sheets.forEach((s, k) => {
    const widths = (s.rows[0] ?? []).map((_, c) => Math.min(44, Math.max(10, ...s.rows.map((r) => String(r[c] ?? '').length + 2))));
    files[`xl/worksheets/sheet${k + 1}.xml`] = strToU8(`${H}<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"${rtl ? ' rightToLeft="1"' : ''}/></sheetViews>${widths.length ? `<cols>${widths.map((w, c) => `<col min="${c + 1}" max="${c + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''}<sheetData>${s.rows.map((r, y) => `<row r="${y + 1}">${r.map((v, x) => (typeof v === 'number' ? `<c r="${col(x)}${y + 1}"${y ? '' : ' s="1"'}><v>${v}</v></c>` : `<c r="${col(x)}${y + 1}" t="inlineStr"${y ? '' : ' s="1"'}><is><t xml:space="preserve">${esc(v)}</t></is></c>`)).join('')}</row>`).join('')}</sheetData></worksheet>`);
  });
  return zipSync(files);
}
export async function saveXlsx(name: string, sheets: { name: string; rows: Cell[][] }[]) {
  const data = xlsx(sheets, i18nNow().rtl); const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([data as unknown as BlobPart], { type: mime }));
    const a = document.createElement('a'); a.href = url; a.download = `${name}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); return;
  }
  const f = new File(Paths.cache, `${name}.xlsx`); if (f.exists) f.delete(); f.create(); f.write(data);
  await Sharing.shareAsync(f.uri, { mimeType: mime });
}
