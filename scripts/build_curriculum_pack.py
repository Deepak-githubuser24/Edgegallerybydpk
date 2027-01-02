#!/usr/bin/env python3
"""External Curriculum Pack Builder for Indic Voice Study Tutor.

Converts NCERT / State Board JSON or Hugging Face datasets (such as
ParthKadam2003/NCERT_Dataset or saisriteja/indian-school-textbooks-corpus)
into validated offline CurriculumPack JSON files compatible with the app's
Import button.

Optional open-source enrichment (runs on your laptop or Google Colab, zero APK bloat):
  - AI4Bharat/IndicTrans2 (MIT) for high-quality English -> Indic translation
  - AI4Bharat/IndicXlit (MIT) for Romanized Tanglish/Hinglish aliases

Examples:
  # 1. Validate & compile a local draft JSON into a ready-to-import pack (no GPU needed)
  python scripts/build_curriculum_pack.py --input draft_chapter.json --output pack_ta.json

  # 2. Generate a starter template JSON you can fill with NCERT chapters
  python scripts/build_curriculum_pack.py --init-template template_pack.json --subject Science --grade-band "Class 7"

  # 3. Enrich with AI4Bharat/IndicTrans2 + IndicXlit (requires optional ML packages)
  python scripts/build_curriculum_pack.py --input draft_chapter.json --output pack_ta.json \\
      --target-lang ta --use-indictrans2 --use-indicxlit
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

LANG_CODES = {
    "ta": "tam_Taml",
    "hi": "hin_Deva",
    "te": "tel_Telu",
    "kn": "kan_Knda",
    "ml": "mal_Mlym",
}

TEMPLATE_PACK: dict[str, Any] = {
    "id": "custom-ncert-pack-v1",
    "subject": "Science",
    "gradeBand": "Class 7",
    "version": "1.0.0",
    "languages": ["en", "ta"],
    "title": {
        "en": "Class 7 Science · Starter Imported Pack",
        "ta": "வகுப்பு 7 அறிவியல் · இறக்குமதி தொகுப்பு",
        "tanglish": "Class 7 Science · Imported starter pack",
    },
    "chapters": [
        {
            "id": "custom-heat-temperature",
            "order": 1,
            "gradeLabel": "Class 7 · Ch 4",
            "estimatedMinutes": 8,
            "title": {
                "en": "Heat and Temperature",
                "ta": "வெப்பம் மற்றும் வெப்பநிலை",
                "tanglish": "Heat (வெப்பம்) & Temperature",
            },
            "shortDesc": {
                "en": "Learn how heat flows from hot objects to cold ones and how thermometers measure temperature.",
                "ta": "வெப்பம் சூடான பொருளிலிருந்து குளிர்ந்த பொருளுக்கு எவ்வாறு பரவுகிறது என்பதை அறியவும்.",
                "tanglish": "Hot object-லிருந்து cold object-க்கு heat எப்படி flow ஆகுதுனு கத்துக்கலாம்.",
            },
            "concepts": [
                {
                    "id": "heat-conduction",
                    "chapterId": "custom-heat-temperature",
                    "title": {
                        "en": "Conduction",
                        "ta": "வெப்பக் கடத்தல்",
                        "tanglish": "Conduction (வெப்பக் கடத்தல்)",
                    },
                    "summary": {
                        "en": "Heat travels through solid materials like metal spoons from the hot end to the cold end.",
                        "ta": "உலோகக் கரண்டி போன்ற திடப்பொருட்களின் வழியாக வெப்பம் சூடான முனையிலிருந்து குளிர்ந்த முனைக்கு பரவும்.",
                        "tanglish": "Metal spoon மாதிரி solid-ல hot end-லிருந்து cold end-க்கு heat travel ஆகுறது conduction.",
                    },
                    "analogy": {
                        "en": "Like passing a water bucket from hand to hand in a straight line without walking.",
                        "ta": "நடக்காமல் நேர்கோட்டில் நின்று ஒருவர் கையிலிருந்து மற்றொருவர் கைக்கு வாளி கொடுப்பது போல.",
                        "tanglish": "Line-ல நின்னு water bucket-ஐ கைக்கு கை pass பண்றது மாதிரி!",
                    },
                    "keyTerm": {
                        "en": "Conductor",
                        "ta": "வெப்பக் கடத்தி",
                        "tanglish": "Conductor (கடத்தி)",
                    },
                    "prerequisiteIds": [],
                }
            ],
        }
    ],
    "flashcards": [
        {
            "id": "fc-heat-1",
            "chapterId": "custom-heat-temperature",
            "conceptId": "heat-conduction",
            "front": {
                "en": "How does a metal spoon handle get hot in boiling soup?",
                "ta": "கொதிக்கும் சூப்பில் வைத்த உலோகக் கரண்டியின் கைப்பிடி எப்படிச் சூடாகிறது?",
                "tanglish": "Boiling soup-ல வச்ச metal spoon handle எப்படி hot ஆகுது?",
            },
            "back": {
                "en": "By conduction through the solid metal.",
                "ta": "திட உலோகத்தின் வழியாக வெப்பக் கடத்தல் மூலம்.",
                "tanglish": "Solid metal வழியா conduction நடக்குறதால!",
            },
            "example": {
                "en": "Steel ladles heat up faster than wooden spoons.",
                "ta": "மரக் கரண்டியை விட எஃகு கரண்டி விரைவாகச் சூடாகும்.",
                "tanglish": "Wooden spoon-ஐ விட steel ladle சீக்கிரம் heat ஆகும்.",
            },
        }
    ],
    "questions": [
        {
            "id": "q-heat-1",
            "chapterId": "custom-heat-temperature",
            "conceptId": "heat-conduction",
            "difficulty": 1,
            "question": {
                "en": "Which material transfers heat fastest by conduction?",
                "ta": "வெப்பக் கடத்தல் மூலம் வெப்பத்தை மிக வேகமாகக் கடத்தும் பொருள் எது?",
                "tanglish": "Conduction வழியா heat-ஐ fastest-ஆ pass பண்ற material எது?",
            },
            "options": [
                {
                    "label": {"en": "Copper rod", "ta": "செம்பு கம்பி", "tanglish": "Copper rod (செம்பு)"},
                },
                {
                    "label": {"en": "Wooden stick", "ta": "மரக்குச்சி", "tanglish": "Wooden stick (மரம்)"},
                    "misconceptionHint": {
                        "en": "Wood is an insulator; it blocks heat flow.",
                        "ta": "மரம் வெப்பம் கடத்தாப் பொருள்; அது வெப்பத்தைக் கடத்தாது.",
                    },
                },
                {
                    "label": {"en": "Plastic ruler", "ta": "பிளாஸ்டிக் அளவுகோல்", "tanglish": "Plastic ruler"},
                    "misconceptionHint": {
                        "en": "Plastic does not conduct heat well, which is why cooker handles use it.",
                        "ta": "பிளாஸ்டிக் வெப்பத்தைக் கடத்தாது; அதனாலேயே குக்கர் கைப்பிடிகளில் பயன்படுகிறது.",
                    },
                },
                {
                    "label": {"en": "Cotton cloth", "ta": "பருத்தித் துணி", "tanglish": "Cotton cloth (துணி)"},
                    "misconceptionHint": {
                        "en": "Cotton traps air and keeps heat from moving.",
                        "ta": "பருத்தித் துணி காற்றை அடைத்து வெப்பம் பரவுவதைத் தடுக்கிறது.",
                    },
                },
            ],
            "correctIndex": 0,
            "explanation": {
                "en": "Metals such as copper are good conductors of heat.",
                "ta": "செம்பு போன்ற உலோகங்கள் சிறந்த வெப்பக் கடத்திகள் ஆகும்.",
                "tanglish": "Copper மாதிரி metals heat-ஐ super fast-ஆ conduct பண்ணும்.",
            },
        }
    ],
}


def validate_pack(pack: Any) -> tuple[bool, list[str]]:
    """Mirrors src/utils/tutorEngine.ts -> validateCurriculumPack()."""
    errors: list[str] = []
    if not isinstance(pack, dict):
        return False, ["Pack root must be a JSON object."]

    if not isinstance(pack.get("id"), str) or not pack["id"].strip():
        errors.append("Missing non-empty string field: 'id'.")

    chapters = pack.get("chapters")
    if not isinstance(chapters, list) or len(chapters) == 0:
        errors.append("'chapters' must be a non-empty list.")
        chapters = []

    if not isinstance(pack.get("flashcards"), list):
        errors.append("'flashcards' must be a list.")

    questions = pack.get("questions")
    if not isinstance(questions, list):
        errors.append("'questions' must be a list.")
        questions = []

    chapter_ids: set[str] = set()
    concept_ids: set[str] = set()
    for idx, ch in enumerate(chapters):
        if not isinstance(ch, dict):
            errors.append(f"chapters[{idx}] must be an object.")
            continue
        ch_id = ch.get("id")
        concepts = ch.get("concepts")
        if not isinstance(ch_id, str) or not ch_id.strip():
            errors.append(f"chapters[{idx}] missing 'id'.")
        else:
            chapter_ids.add(ch_id)
        if not isinstance(concepts, list) or len(concepts) == 0:
            errors.append(f"chapters[{idx}] must include at least one concept.")
        else:
            for cidx, concept in enumerate(concepts):
                if isinstance(concept, dict) and isinstance(concept.get("id"), str):
                    concept_ids.add(concept["id"])
                else:
                    errors.append(f"chapters[{idx}].concepts[{cidx}] missing 'id'.")

    for idx, q in enumerate(questions):
        if not isinstance(q, dict):
            errors.append(f"questions[{idx}] must be an object.")
            continue
        opts = q.get("options")
        correct = q.get("correctIndex")
        if not isinstance(q.get("id"), str) or not q["id"].strip():
            errors.append(f"questions[{idx}] missing 'id'.")
        if not isinstance(opts, list) or len(opts) != 4:
            errors.append(f"questions[{idx}] must have exactly 4 options.")
        if not isinstance(correct, int) or correct < 0 or correct > 3:
            errors.append(f"questions[{idx}].correctIndex must be an integer 0..3.")
        if q.get("chapterId") and q["chapterId"] not in chapter_ids:
            errors.append(f"questions[{idx}].chapterId '{q['chapterId']}' not found in chapters.")
        if q.get("conceptId") and q["conceptId"] not in concept_ids:
            errors.append(f"questions[{idx}].conceptId '{q['conceptId']}' not found in concepts.")

    return len(errors) == 0, errors


def maybe_load_indictrans2(target_lang: str):
    """Lazily loads AI4Bharat/IndicTrans2 only when --use-indictrans2 is passed."""
    try:
        import torch  # type: ignore
        from transformers import AutoModelForSeq2SeqLM, AutoTokenizer  # type: ignore
        from IndicTransToolkit import IndicProcessor  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "IndicTrans2 extras not installed. Run: pip install torch transformers IndicTransToolkit"
        ) from exc

    tgt_code = LANG_CODES[target_lang]
    model_name = "ai4bharat/indictrans2-en-indic-dist-200M"
    print(f"Loading {model_name} for eng_Latn -> {tgt_code}...")
    tokenizer = AutoTokenizer.from_pretrained(model_name, trust_remote_code=True)
    model = AutoModelForSeq2SeqLM.from_pretrained(model_name, trust_remote_code=True)
    ip = IndicProcessor(inference=True)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = model.to(device)

    def translate(text: str) -> str:
        batch = ip.preprocess_batch([text], src_lang="eng_Latn", tgt_lang=tgt_code)
        inputs = tokenizer(batch, padding=True, truncation=True, return_tensors="pt").to(device)
        with torch.no_grad():
            outputs = model.generate(**inputs, max_length=256, num_beams=4)
        decoded = tokenizer.batch_decode(outputs, skip_special_tokens=True)
        return ip.postprocess_batch(decoded, lang=tgt_code)[0]

    return translate


def maybe_load_indicxlit(target_lang: str):
    """Lazily loads AI4Bharat/IndicXlit (MIT) for generating Tanglish/romanized hints."""
    try:
        from ai4bharat.transliteration import XlitEngine  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "IndicXlit not installed. Run: pip install ai4bharat-transliteration"
        ) from exc

    print(f"Loading AI4Bharat XlitEngine for '{target_lang}'...")
    engine = XlitEngine(src_script_type="indic", beam_width=4, rescore=False)

    def to_roman(text: str) -> str:
        result = engine.translit_sentence(text, target_lang)
        return result if isinstance(result, str) else text

    return to_roman


def enrich_bilingual_node(node: Any, translate_fn, roman_fn, target_lang: str) -> None:
    """Recursively populates missing target-language translations and Tanglish strings."""
    if isinstance(node, list):
        for item in node:
            enrich_bilingual_node(item, translate_fn, roman_fn, target_lang)
        return
    if not isinstance(node, dict):
        return

    if "en" in node and isinstance(node["en"], str):
        if translate_fn and (not node.get(target_lang) or not str(node[target_lang]).strip()):
            node[target_lang] = translate_fn(node["en"])
        if roman_fn and target_lang == "ta" and not node.get("tanglish") and node.get("ta"):
            roman = roman_fn(str(node["ta"]))
            node["tanglish"] = f"{roman} ({node['en']})" if len(node["en"]) <= 28 else roman
        return

    for val in node.values():
        enrich_bilingual_node(val, translate_fn, roman_fn, target_lang)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Build and validate offline CurriculumPack JSON files for Indic Voice Study Tutor."
    )
    parser.add_argument("--init-template", type=Path, help="Write a starter template JSON and exit.")
    parser.add_argument("--subject", default="Science", help="Subject label when using --init-template.")
    parser.add_argument("--grade-band", default="Class 7", help="Grade band when using --init-template.")
    parser.add_argument("--input", type=Path, help="Input draft JSON pack file.")
    parser.add_argument("--output", type=Path, help="Output validated CurriculumPack JSON file.")
    parser.add_argument("--target-lang", choices=list(LANG_CODES.keys()), default="ta")
    parser.add_argument("--use-indictrans2", action="store_true", help="Fill missing translations via AI4Bharat/IndicTrans2.")
    parser.add_argument("--use-indicxlit", action="store_true", help="Fill missing Tanglish lines via AI4Bharat/IndicXlit.")
    parser.add_argument("--validate-only", action="store_true", help="Validate --input without writing output.")
    args = parser.parse_args()

    if args.init_template:
        pack = json.loads(json.dumps(TEMPLATE_PACK))
        pack["subject"] = args.subject
        pack["gradeBand"] = args.grade_band
        args.init_template.parent.mkdir(parents=True, exist_ok=True)
        args.init_template.write_text(json.dumps(pack, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote starter template pack to {args.init_template}")
        return 0

    if not args.input:
        parser.error("Provide --input <path> or --init-template <path>.")

    try:
        pack = json.loads(args.input.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"ERROR: Could not read JSON from {args.input}: {exc}", file=sys.stderr)
        return 1

    translate_fn = maybe_load_indictrans2(args.target_lang) if args.use_indictrans2 else None
    roman_fn = maybe_load_indicxlit(args.target_lang) if args.use_indicxlit else None

    if translate_fn or roman_fn:
        enrich_bilingual_node(pack, translate_fn, roman_fn, args.target_lang)

    ok, errors = validate_pack(pack)
    if not ok:
        print("VALIDATION FAILED:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 2

    ch_count = len(pack["chapters"])
    concept_count = sum(len(ch.get("concepts", [])) for ch in pack["chapters"])
    fc_count = len(pack["flashcards"])
    q_count = len(pack["questions"])
    print(f"VALID PACK: {pack['id']} ({ch_count} chapters, {concept_count} concepts, {fc_count} flashcards, {q_count} questions)")

    if args.validate_only:
        return 0

    out_path = args.output or args.input.with_name(f"{args.input.stem}.validated.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(pack, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved validated pack to {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
