# External Curriculum Pack Builder

Run this script on a laptop or Google Colab to convert open NCERT / State Board chapters into lightweight, **100% offline JSON packs** you can drop into **Study Tutor → Import** inside the Android APK — with **zero extra APK bloat**.

## Recommended Open-Source Sources (MIT / Apache-2.0 / CC-BY)
- **Textbook Corpora:** `ParthKadam2003/NCERT_Dataset`, `saisriteja/indian-school-textbooks-corpus`
- **Translation:** `AI4Bharat/IndicTrans2` (`ai4bharat/indictrans2-en-indic-dist-200M`)
- **Transliteration (Tanglish / Hinglish / regional):** `AI4Bharat/IndicXlit`

## Quick Start

### 1. Generate a starter template (no ML packages needed)
```bash
python scripts/build_curriculum_pack.py \
  --init-template my_class7_pack.json \
  --subject Science \
  --grade-band "Class 7"
```

### 2. Validate your edited pack against the app's exact schema
```bash
python scripts/build_curriculum_pack.py \
  --input my_class7_pack.json \
  --validate-only
```

### 3. Auto-fill Tamil translations and Tanglish strings (optional Colab/PC step)
```bash
pip install torch transformers IndicTransToolkit ai4bharat-transliteration

python scripts/build_curriculum_pack.py \
  --input my_class7_pack.json \
  --output class7_science_ta.json \
  --target-lang ta \
  --use-indictrans2 \
  --use-indicxlit
```

### 4. Import into the app
Open **Study Tutor** → **Import**, select `class7_science_ta.json`, and all chapters, concepts, flashcards, and misconception-hint quizzes become available offline immediately.
