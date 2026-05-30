/** Общие CSS-правила печати: без пустых страниц и без UI-хрома. */
export const REPORT_PRINT_CSS = `
@media print {
  .print-btn, .toolbar, .no-print, .report-chrome { display: none !important; }
  body { padding-top: 0 !important; background: #fff !important; color: #1a1a1a !important; }
  .page {
    min-height: auto !important;
    height: auto !important;
    page-break-after: always;
    page-break-inside: avoid;
  }
  .page:last-child { page-break-after: auto !important; }
  .field, .hint, .editable-input, .editable[data-field^="note-"] { display: none !important; }
  .cover { min-height: auto !important; }
}
`;
