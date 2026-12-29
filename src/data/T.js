/* One text in up to three languages. Turkish is optional and falls back to English. */
export default function T(de, en, tr) {
  return tr === undefined ? { de, en } : { de, en, tr };
}
