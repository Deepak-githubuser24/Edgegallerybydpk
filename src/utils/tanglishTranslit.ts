/**
 * Lightweight, 100% offline Tanglish -> Tamil script transliterator.
 * Combines a curated Class 6-8 Science/Maths/study command glossary
 * with deterministic phonetic syllable mapping (inspired by AI4Bharat IndicXlit / Aksharantar).
 * Runs in <0.5 ms with zero network calls or heavy WASM weights.
 */

const GLOSSARY: Record<string, string> = {
  // Study & voice commands
  vanakkam: "வணக்கம்",
  adutha: "அடுத்த",
  aduthu: "அடுத்து",
  aduthathu: "அடுத்தது",
  thirumba: "திரும்ப",
  marupadiyum: "மறுபடியும்",
  meendum: "மீண்டும்",
  pathil: "பதில்",
  badhil: "பதில்",
  sandegam: "சந்தேகம்",
  sandhegam: "சந்தேகம்",
  puriyala: "புரியல",
  eduthukaatu: "எடுத்துக்காட்டு",
  eduthukattu: "எடுத்துக்காட்டு",
  udharanam: "உதாரணம்",
  nalla: "நல்ல",
  nalladhu: "நல்லது",
  kashtam: "கஷ்டம்",
  kadinam: "கடினம்",
  elidhu: "எளிது",
  sulabam: "சுலபம்",
  seri: "சரி",
  sari: "சரி",
  podhum: "போதும்",
  nirthu: "நிறுத்து",
  onnu: "ஒன்று",
  ondru: "ஒன்று",
  rendu: "இரண்டு",
  irandu: "இரண்டு",
  moonu: "மூன்று",
  moondru: "மூன்று",
  naalu: "நான்கு",
  naangu: "நான்கு",
  // Science terms
  thidam: "திடம்",
  thiravam: "திரவம்",
  vaayu: "வாயு",
  vayu: "வாயு",
  neer: "நீர்",
  thanni: "தண்ணீர்",
  neeravi: "நீராவி",
  sooriyan: "சூரியன்",
  suriyan: "சூரியன்",
  aaviyathal: "ஆவியாதல்",
  mazhai: "மழை",
  pachaiyam: "பச்சையம்",
  ilaithulai: "இலைத்துளை",
  uraivu: "உராய்வு",
  nembukol: "நெம்புகோல்",
  kappi: "கப்பி",
  visai: "விசை",
  minsaaram: "மின்சாரம்",
  minsaram: "மின்சாரம்",
  kadathi: "கடத்தி",
  // Maths terms
  pinam: "பின்னம்",
  bhinnam: "பின்னம்",
  thasam: "தசமம்",
  dasamam: "தசமம்",
  sutralavu: "சுற்றளவு",
  parappalavu: "பரப்பளவு",
  vigitham: "விகிதம்",
  sathaveetham: "சதவீதம்",
  laabam: "லாபம்",
  labam: "லாபம்",
  nashtam: "நஷ்டம்",
  sathuram: "சதுரம்",
  sevvagam: "செவ்வகம்",
  thogudhi: "தொகுதி",
  pagudhi: "பகுதி",
};

const CONSONANTS: Array<[string, string]> = [
  ["zh", "ழ"],
  ["ng", "ங"],
  ["nj", "ஞ"],
  ["th", "த"],
  ["dh", "த"],
  ["sh", "ஷ"],
  ["ch", "ச"],
  ["kh", "க"],
  ["gh", "க"],
  ["bh", "ப"],
  ["ph", "ப"],
  ["k", "க"],
  ["g", "க"],
  ["c", "ச"],
  ["s", "ச"],
  ["j", "ஜ"],
  ["t", "ட"],
  ["d", "ட"],
  ["n", "ன"],
  ["p", "ப"],
  ["b", "ப"],
  ["m", "ம"],
  ["y", "ய"],
  ["r", "ர"],
  ["l", "ல"],
  ["v", "வ"],
  ["w", "வ"],
  ["h", "ஹ"],
];

const VOWEL_SIGNS: Array<[string, string]> = [
  ["aa", "ா"],
  ["ee", "ீ"],
  ["ii", "ீ"],
  ["oo", "ூ"],
  ["uu", "ூ"],
  ["ai", "ை"],
  ["au", "ௌ"],
  ["a", ""],
  ["i", "ி"],
  ["u", "ு"],
  ["e", "ெ"],
  ["o", "ொ"],
];

const STANDALONE_VOWELS: Array<[string, string]> = [
  ["aa", "ஆ"],
  ["ee", "ஈ"],
  ["ii", "ஈ"],
  ["oo", "ஊ"],
  ["uu", "ஊ"],
  ["ai", "ஐ"],
  ["au", "ஔ"],
  ["a", "அ"],
  ["i", "இ"],
  ["u", "உ"],
  ["e", "எ"],
  ["o", "ஒ"],
];

function matchPrefix(input: string, pos: number, table: Array<[string, string]>): [string, string] | null {
  for (const entry of table) {
    if (input.startsWith(entry[0], pos)) return entry;
  }
  return null;
}

function transliterateWord(rawWord: string): string {
  const lower = rawWord.toLowerCase();
  if (!/^[a-z]+$/.test(lower)) return rawWord;
  if (GLOSSARY[lower]) return GLOSSARY[lower];

  let out = "";
  let i = 0;
  while (i < lower.length) {
    const cons = matchPrefix(lower, i, CONSONANTS);
    if (cons) {
      i += cons[0].length;
      const vowel = matchPrefix(lower, i, VOWEL_SIGNS);
      if (vowel) {
        out += cons[1] + vowel[1];
        i += vowel[0].length;
      } else {
        out += cons[1] + "்";
      }
      continue;
    }

    const soloVowel = matchPrefix(lower, i, STANDALONE_VOWELS);
    if (soloVowel) {
      out += soloVowel[1];
      i += soloVowel[0].length;
      continue;
    }

    // Pass unknown single letter through cleanly
    out += rawWord[i] ?? lower[i];
    i += 1;
  }
  return out;
}

/**
 * Converts Tanglish (Romanized Tamil) text into Tamil script using glossary + phonetic rules.
 * Returns null if input has no Latin letters or contains only short option codes (A/B/C/D).
 */
export function transliterateTanglishToTamil(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < 2 || !/[a-zA-Z]{2,}/.test(trimmed)) return null;
  // Skip bare MCQ shortcut commands like "option b" or single letter "a"
  if (/^(option\s+)?[a-d1-4]$/i.test(trimmed)) return null;

  const converted = trimmed
    .split(/(\s+)/)
    .map((part) => (/\s+/.test(part) ? part : transliterateWord(part)))
    .join("");

  return converted === trimmed ? null : converted;
}

export function hasGlossaryMatch(word: string): boolean {
  return Boolean(GLOSSARY[word.trim().toLowerCase()]);
}
