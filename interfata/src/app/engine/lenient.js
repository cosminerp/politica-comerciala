// 2.23.0 · Prețul incomplet (doar pentru afișare, în Costuri și în fișa de calcul): o valoare lipsă care se adună
// contează 0 și se notează, ca să se vadă restul componentelor (materie primă, salarii, energie, utilaj).
// 2.24.0: și o valoare lipsă la care se împarte (bucăți în cutie, kg pe palet, productivitate) se notează: partea
// care depinde de ea devine 0 (împărțirea la „infinit”), iar restul prețului se vede. Ofertele, listele și serverul
// nu folosesc niciodată acest mod: acolo lipsa oprește calculul, ca până acum.

export var lenient = { on: false, missing: [] };

export function lenientMissing(value, label, positive) {
  if (!lenient.on) return null;
  // valoarea lipsă deja înlocuită („infinit”) trece mai departe prin alte verificări
  if (value === Infinity && positive) return Infinity;
  if (value != null) return null;
  lenient.missing.includes(label) || lenient.missing.push(label);
  return positive ? Infinity : 0;
}
