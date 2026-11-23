export const TAFSIR_READ_TIMEOUT_MS = 12000

// Keep a page/edition response together. A late or failed read must never reuse another page's interpretation.
export async function readTafsirPage({ fetchMeta, fetchTafsir, signal, timeoutMs = TAFSIR_READ_TIMEOUT_MS }) {
  let timer
  try {
    const [meta, payload] = await Promise.race([
      Promise.all([Promise.resolve().then(fetchMeta), Promise.resolve().then(fetchTafsir)]),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Tafsir read timeout')), timeoutMs) })
    ])
    if (signal?.aborted) throw new Error('Tafsir read cancelled')
    const verses = payload?.data?.ayahs
    if (payload?.code !== 200 || !Array.isArray(verses) || !verses.length || !Array.isArray(meta?.ayahs) || verses.length !== meta.ayahs.length) throw new Error('Incomplete tafsir page')
    return verses.map((verse, index) => {
      const original = meta.ayahs[index]
      if (verse.numberInSurah !== original.n || verse.surah?.number !== original.sura || typeof verse.text !== 'string' || !verse.text.trim()) throw new Error('Mismatched tafsir page')
      return { n: original.n, sura: original.sura, surahName: verse.surah.name || original.surah || '', uthmani: original.t || '', tafsir: verse.text }
    })
  } finally { clearTimeout(timer) }
}
