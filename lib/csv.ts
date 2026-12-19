// Une cellule CSV sûre : entre guillemets, et jamais interprétée comme une formule par Excel.
// Un texte qui commence par = @ ou par + / - (hors nombre) reçoit une apostrophe devant.
export function champCsv(v: string | number | null | undefined): string {
  let s = String(v ?? '')
  if (/^[=@\t\r]/.test(s) || (/^[+-]/.test(s) && !/^[+-]\d[\d\s.,]*$/.test(s))) s = "'" + s
  return `"${s.replace(/"/g, '""')}"`
}
