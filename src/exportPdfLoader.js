// Carregado sob demanda: o gerador de PDF só é baixado quando o usuário exporta
// (ou pelo pré-carregamento em segundo plano no Shell, para o cache offline).
export const loadExportPdf = () => import('./exportPdf')
