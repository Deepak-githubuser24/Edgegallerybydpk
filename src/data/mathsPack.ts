import type { CurriculumPack } from "../types/tutor";

/**
 * Verified Phase 2 starter curriculum pack for Class 6–8 Maths (Tamil, Tanglish & English).
 * Uses everyday village/home examples (dosai, rupee-paisa, farm fence, shop discounts).
 */
export const STARTER_MATHS_PACK: CurriculumPack = {
  id: "class-6-8-maths-basics-v1",
  subject: "Maths",
  gradeBand: "Class 6–8",
  version: "1.0.0",
  languages: ["ta", "en"],
  title: {
    en: "Maths Basics · Class 6–8",
    ta: "கணித அடிப்படைகள் · வகுப்பு 6–8",
    tanglish: "Maths Basics · கணக்கு அடிப்படை",
  },
  chapters: [
    {
      id: "maths-fractions-decimals",
      order: 5,
      gradeLabel: "Class 6",
      estimatedMinutes: 6,
      title: {
        en: "Fractions & Decimals",
        ta: "பின்னங்கள் மற்றும் தசம எண்கள்",
        tanglish: "பின்னங்கள் & தசமம் (Fractions & Decimals)",
      },
      shortDesc: {
        en: "Share equally, compare parts of a whole, and switch between fractions and rupee-paisa decimals.",
        ta: "சமமாகப் பங்கிடுவது, பின்னங்களை ஒப்பிடுவது மற்றும் ரூபாய்-பைசா தசம எண்களாக மாற்றுவது.",
        tanglish: "Samama share panna, fractions compare panna, rupees-paisa decimals convert panna.",
      },
      concepts: [
        {
          id: "math-fraction-meaning",
          chapterId: "maths-fractions-decimals",
          title: {
            en: "Parts of a Whole",
            ta: "முழுப் பொருளின் சம பாகங்கள்",
            tanglish: "Equal Parts · பின்னம் என்றால் என்ன",
          },
          summary: {
            en: "A fraction shows equal parts of one whole. The bottom number (denominator) counts total equal pieces, and the top number (numerator) counts the pieces you take.",
            ta: "பின்னம் என்பது ஒரு முழுப் பொருளின் சமமான பாகங்களைக் குறிக்கிறது. கீழே உள்ள எண் (பகுதி) மொத்த சம பாகங்களையும், மேலே உள்ள எண் (தொகுதி) எடுத்த பாகங்களையும் குறிக்கும்.",
            tanglish: "Oru whole-ai equal parts-a pirikkumbodhu kizh irukkuradhu total parts (denominator), mela irukkuradhu neenga edutha parts (numerator).",
          },
          analogy: {
            en: "Cut one dosa into 4 equal pieces. Eating 1 piece is 1/4, and eating 3 pieces is 3/4.",
            ta: "ஒரு தோசையை 4 சம துண்டுகளாக வெட்டினால், 1 துண்டு சாப்பிட்டால் 1/4, 3 துண்டு சாப்பிட்டால் 3/4.",
            tanglish: "Oru dosai-ai 4 equal pieces-a cut panna, 1 piece = 1/4, 3 pieces = 3/4.",
          },
          keyTerm: {
            en: "Numerator (top) / Denominator (bottom)",
            ta: "தொகுதி (மேல்) / பகுதி (கீழ்)",
            tanglish: "Numerator (தொகுதி) / Denominator (பகுதி)",
          },
          prerequisiteIds: [],
        },
        {
          id: "math-equivalent-fractions",
          chapterId: "maths-fractions-decimals",
          title: {
            en: "Equivalent Fractions & Adding Like Terms",
            ta: "சமபின்னங்கள் மற்றும் ஒரே பகுதி கூட்டல்",
            tanglish: "Same Value Fractions & Addition",
          },
          summary: {
            en: "Multiplying or dividing both top and bottom by the same number keeps the fraction equal (1/2 = 2/4). When denominators match, add only the numerators.",
            ta: "தொகுதி மற்றும் பகுதி இரண்டையும் ஒரே எண்ணால் பெருக்கினால் மதிப்பு மாறாது (1/2 = 2/4). பகுதிகள் சமமாக இருந்தால் தொகுதிகளை மட்டுமே கூட்ட வேண்டும்.",
            tanglish: "Top & bottom-ai ore number-ala multiply panna value maaradhu (1/2 = 2/4). Bottom same irundha top-ai mattum add pannanum.",
          },
          analogy: {
            en: "Half a biscuit packet (1/2) is the exact same amount as 2 quarters (2/4). 1/4 + 2/4 = 3/4 (not 3/8!).",
            ta: "அரை பாக்கெட் பிஸ்கட் (1/2) என்பதும் 2 கால் பாகங்கள் (2/4) என்பதும் சமம். 1/4 + 2/4 = 3/4 (3/8 அல்ல!).",
            tanglish: "Ara dosa (1/2) == rendu kaal dosa (2/4). 1/4 + 2/4 = 3/4 (3/8 illa!).",
          },
          keyTerm: {
            en: "Common Denominator — matching bottom parts before adding",
            ta: "பொதுப் பகுதி — கூட்டலுக்கு முன் கீழ் எண்ணைச் சமமாக்குதல்",
            tanglish: "Common Denominator (பொதுப் பகுதி)",
          },
          prerequisiteIds: ["math-fraction-meaning"],
        },
        {
          id: "math-decimals-money",
          chapterId: "maths-fractions-decimals",
          title: {
            en: "Decimals as Tenths & Hundredths",
            ta: "தசம எண்கள் — பத்து மற்றும் நூற்றுப் பாகங்கள்",
            tanglish: "Decimals & Rupee-Paisa Link",
          },
          summary: {
            en: "The first digit after the decimal point shows tenths (1/10), and the second shows hundredths (1/100). So 1/2 = 0.5 and 1/4 = 0.25.",
            ta: "தசமப் புள்ளிக்குப் பின் முதல் இலக்கம் பத்தில் ஒரு பங்கு (1/10); இரண்டாவது நூற்றில் ஒரு பங்கு (1/100). எனவே 1/2 = 0.5, 1/4 = 0.25.",
            tanglish: "Dot-ku appuram first digit 1/10 (tenths), second digit 1/100 (hundredths). So 1/2 = 0.50, 1/4 = 0.25.",
          },
          analogy: {
            en: "Think of ₹1 = 100 paise. 50 paise is ₹0.50 (half a rupee), and 25 paise is ₹0.25 (quarter rupee).",
            ta: "₹1 = 100 பைசா என நினையுங்கள். 50 பைசா = ₹0.50 (அரை ரூபாய்), 25 பைசா = ₹0.25 (கால் ரூபாய்).",
            tanglish: "₹1 = 100 paise. 50 paise = ₹0.50 (1/2), 25 paise = ₹0.25 (1/4).",
          },
          keyTerm: {
            en: "0.5 = 0.50 (trailing zero after decimal keeps same value)",
            ta: "0.5 = 0.50 (தசமக் கடைசி பூஜ்யம் மதிப்பை மாற்றாது)",
            tanglish: "0.5 = 0.50 (last zero doesn't change value)",
          },
          prerequisiteIds: ["math-fraction-meaning"],
        },
      ],
    },
    {
      id: "maths-perimeter-area",
      order: 6,
      gradeLabel: "Class 6–7",
      estimatedMinutes: 6,
      title: {
        en: "Perimeter & Area",
        ta: "சுற்றளவு மற்றும் பரப்பளவு",
        tanglish: "சுற்றளவு & பரப்பளவு (Perimeter & Area)",
      },
      shortDesc: {
        en: "Measure outer boundary length (fence) vs inner surface space (mat/tiles) for squares and rectangles.",
        ta: "வெளிப்புற வேலி நீளம் (சுற்றளவு) மற்றும் உள்ளே மூடும் இடம் (பரப்பளவு) ஆகியவற்றைக் கணக்கிடுவது.",
        tanglish: "Velila podura fence (perimeter) vs ulla podura mat/tiles (area) difference purinjukalam.",
      },
      concepts: [
        {
          id: "math-perimeter-boundary",
          chapterId: "maths-perimeter-area",
          title: {
            en: "Perimeter — Walking Around the Edge",
            ta: "சுற்றளவு — வெளிப்புற விளிம்பின் மொத்த நீளம்",
            tanglish: "Perimeter · வேலி நீளம்",
          },
          summary: {
            en: "Perimeter is the total distance around the outside edge of a shape. For a rectangle: 2 × (length + breadth). For a square: 4 × side.",
            ta: "சுற்றளவு என்பது ஒரு வடிவத்தின் வெளிப்புற விளிம்பு முழுவதும் உள்ள மொத்த நீளம். செவ்வகம்: 2 × (நீளம் + அகலம்). சதுரம்: 4 × பக்கம்.",
            tanglish: "Shape-oda outside border total length thaan Perimeter. Rectangle = 2 × (l + b). Square = 4 × side.",
          },
          analogy: {
            en: "If you buy wire to put a fence around a rectangular garden, you need the perimeter (measured in metres, not sq. metres).",
            ta: "செவ்வகத் தோட்டத்தைச் சுற்றி வேலி போடக் கம்பி வாங்கும்போது சுற்றளவு தேவை (மீட்டரில் அளப்போம்).",
            tanglish: "Garden-ai suthi fence kambi vaangina adhu Perimeter (unit: m or cm).",
          },
          keyTerm: {
            en: "Units of perimeter: cm, m, km (single length)",
            ta: "சுற்றளவு அலகுகள்: செ.மீ, மீ, கி.மீ",
            tanglish: "Unit: cm / m / km (not sq.m)",
          },
          prerequisiteIds: [],
        },
        {
          id: "math-area-surface",
          chapterId: "maths-perimeter-area",
          title: {
            en: "Area — Space Covered Inside",
            ta: "பரப்பளவு — உள்ளே மூடப்படும் சமதள இடம்",
            tanglish: "Area · தரை இட அளவு",
          },
          summary: {
            en: "Area counts how many unit squares cover the inside surface. For a rectangle: length × breadth. For a square: side × side.",
            ta: "பரப்பளவு என்பது ஒரு வடிவத்தின் உள்ளே எத்தனை சதுர அலகுகள் நிரம்பும் என்பதைக் காட்டும். செவ்வகம்: நீளம் × அகலம். சதுரம்: பக்கம் × பக்கம்.",
            tanglish: "Inside surface-la evlo unit squares fit aagum-nu solradhu Area. Rectangle = l × b. Square = side × side.",
          },
          analogy: {
            en: "Buying floor tiles or painting a wall needs area (measured in square metres, m²).",
            ta: "தரைக்கு டைல்ஸ் வாங்கவோ, சுவருக்குப் பெயிண்ட் அடிக்கவோ பரப்பளவு தேவை (சதுர மீட்டர், m²).",
            tanglish: "Room-ku tiles vaangina / wall paint pannina adhu Area (unit: m² or sq.cm).",
          },
          keyTerm: {
            en: "Units of area: sq.cm (cm²), sq.m (m²)",
            ta: "பரப்பளவு அலகுகள்: ச.செ.மீ (cm²), ச.மீ (m²)",
            tanglish: "Unit: cm² / m² (square units)",
          },
          prerequisiteIds: ["math-perimeter-boundary"],
        },
        {
          id: "math-same-perim-diff-area",
          chapterId: "maths-perimeter-area",
          title: {
            en: "Same Perimeter, Different Area",
            ta: "ஒரே சுற்றளவு, வெவ்வேறு பரப்பளவு",
            tanglish: "Same Fence, Bigger Area!",
          },
          summary: {
            en: "Two shapes can have the exact same perimeter yet very different areas. A square shape holds more area inside than a long, thin rectangle with the same fence.",
            ta: "ஒரே சுற்றளவு கொண்ட இரு வடிவங்களுக்கு வெவ்வேறு பரப்பளவு இருக்கலாம். நீண்ட மெல்லிய செவ்வகத்தைவிட சதுர வடிவம் அதிக இடத்தை உள்ளடக்கும்.",
            tanglish: "Same perimeter irundhaalum area vera vera irukkum. Long thin rectangle-ai vida square-ku area jaasthi!",
          },
          analogy: {
            en: "With 16 m of rope, a 4m × 4m square encloses 16 m², while a 7m × 1m strip encloses only 7 m².",
            ta: "16 மீ கயிற்றில் 4மீ × 4மீ சதுரம் 16 ச.மீ இடம் தரும்; ஆனால் 7மீ × 1மீ நீண்ட துண்டு 7 ச.மீ மட்டுமே தரும்.",
            tanglish: "16 m rope vachu: 4×4 square = 16 m² area, aana 7×1 thin strip = only 7 m²!",
          },
          keyTerm: {
            en: "Perimeter ≠ Area (never confuse fence and floor!)",
            ta: "சுற்றளவு ≠ பரப்பளவு (வேலியையும் தரையையும் குழப்ப வேண்டாம்)",
            tanglish: "Fence (Perimeter) ≠ Floor (Area)",
          },
          prerequisiteIds: ["math-area-surface"],
        },
      ],
    },
    {
      id: "maths-ratio-percent",
      order: 7,
      gradeLabel: "Class 7–8",
      estimatedMinutes: 7,
      title: {
        en: "Ratio, Percentage & Profit",
        ta: "விகிதம், சதவீதம் மற்றும் லாபம்",
        tanglish: "விகிதம், சதவீதம் & லாபம் (Ratio & %)",
      },
      shortDesc: {
        en: "Understand everyday percentages, discounts, exam marks, and shop profit/loss clearly.",
        ta: "அன்றாடச் சதவீதம், தள்ளுபடி, தேர்வு மதிப்பெண் மற்றும் கடை லாபம்/நஷ்டக் கணக்குகள்.",
        tanglish: "Exam marks %, shop discount, profit/loss ellam easy-a calculate pannalam.",
      },
      concepts: [
        {
          id: "math-ratio-basics",
          chapterId: "maths-ratio-percent",
          title: {
            en: "Comparing with Ratios",
            ta: "விகிதம் மூலம் ஒப்பிடுதல்",
            tanglish: "Ratio · ஒப்பீடு",
          },
          summary: {
            en: "A ratio compares two quantities of the same kind (a : b). Always simplify by dividing both sides by their common factor.",
            ta: "விகிதம் (a : b) ஒரே வகையான இரு அளவுகளை ஒப்பிடுகிறது. இரண்டையும் பொதுக் காரணியால் வகுத்து எளிய வடிவில் எழுதலாம்.",
            tanglish: "Ore type rendu numbers-ai compare panradhu Ratio (a : b). Simplify panna both sides-ai common factor-ala divide pannanum.",
          },
          analogy: {
            en: "If tea has 2 cups of milk and 1 cup of water, the milk-to-water ratio is 2 : 1 (order matters!).",
            ta: "டீயில் 2 கப் பால், 1 கப் நீர் என்றால், பால்:நீர் விகிதம் 2 : 1 (வரிசை முக்கியம்!).",
            tanglish: "Tea-la 2 cup milk & 1 cup water irundha milk:water ratio = 2 : 1 (order important!).",
          },
          keyTerm: {
            en: "Ratio order matters: 2:1 is NOT the same as 1:2",
            ta: "விகித வரிசை முக்கியம்: 2:1 ≠ 1:2",
            tanglish: "2:1 ≠ 1:2 (order matters)",
          },
          prerequisiteIds: ["math-fraction-meaning"],
        },
        {
          id: "math-percent-meaning",
          chapterId: "maths-ratio-percent",
          title: {
            en: "Percentage — Out of 100",
            ta: "சதவீதம் — 100-க்கு எத்தனை",
            tanglish: "Percentage · 100-க்கு",
          },
          summary: {
            en: "Percent (%) means 'per hundred'. To convert a fraction into %, multiply by 100. For example, 18/20 = 90% and 1/4 = 25%.",
            ta: "சதவீதம் (%) என்றால் '100-க்கு' என்று பொருள். பின்னத்தைச் சதவீதமாக மாற்ற 100-ஆல் பெருக்கவும் (எ.கா. 18/20 × 100 = 90%).",
            tanglish: "Percent (%) means 'out of 100'. Fraction-ai % maatha × 100 pannunga. Example: 18/20 × 100 = 90%.",
          },
          analogy: {
            en: "10% of any number is just moving the decimal one step left: 10% of ₹200 is ₹20!",
            ta: "எந்த எண்ணின் 10% கண்டுபிடிக்கவும் கடைசிப் பூஜ்யத்தை நீக்கினால் போதும்: ₹200-இல் 10% = ₹20!",
            tanglish: "10% of ₹200 = ₹20 (just remove one zero!). So 20% = ₹40!",
          },
          keyTerm: {
            en: "50% = 1/2 · 25% = 1/4 · 10% = 1/10",
            ta: "50% = 1/2 · 25% = 1/4 · 10% = 1/10",
            tanglish: "50% = 1/2 · 25% = 1/4 · 10% = 1/10",
          },
          prerequisiteIds: ["math-decimals-money"],
        },
        {
          id: "math-profit-loss",
          chapterId: "maths-ratio-percent",
          title: {
            en: "Profit & Loss in Everyday Shops",
            ta: "கடைக் கணக்குகளில் லாபம் மற்றும் நஷ்டம்",
            tanglish: "Profit (லாபம்) & Loss (நஷ்டம்)",
          },
          summary: {
            en: "If Selling Price (SP) > Cost Price (CP), it is a Profit (SP − CP). If SP < CP, it is a Loss (CP − SP). Profit % is always calculated on Cost Price (CP).",
            ta: "விற்ற விலை (SP) > வாங்கிய விலை (CP) எனில் லாபம் (SP − CP). விற்ற விலை < வாங்கிய விலை எனில் நஷ்டம். லாப சதவீதம் எப்போதும் வாங்கிய விலை (CP) மீதே கணக்கிடப்படும்.",
            tanglish: "SP > CP = Profit (லாபம்). SP < CP = Loss (நஷ்டம்). Always divide profit by Cost Price (CP) to find Profit %!",
          },
          analogy: {
            en: "A vendor buys mangoes for ₹100 (CP) and sells them for ₹120 (SP). Profit = ₹20, which is 20% profit.",
            ta: "ஒருவர் ₹100-க்கு மாம்பழம் வாங்கி ₹120-க்கு விற்றால், லாபம் ₹20 (அதாவது 20% லாபம்).",
            tanglish: "₹100-ku mango vaangi (CP) ₹120-ku vithaa (SP), Profit = ₹20 = 20% profit!",
          },
          keyTerm: {
            en: "Profit % = (Profit / CP) × 100",
            ta: "லாப % = (லாபம் / வாங்கிய விலை) × 100",
            tanglish: "Profit % = (Profit / CP) × 100",
          },
          prerequisiteIds: ["math-percent-meaning"],
        },
      ],
    },
  ],
  flashcards: [
    {
      id: "mfc-1",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-fraction-meaning",
      front: { en: "What does the denominator (bottom number) show?", ta: "பின்னத்தின் பகுதி (கீழ் எண்) எதைக் குறிக்கிறது?" },
      back: { en: "The total number of equal parts the whole is divided into.", ta: "ஒரு முழுப் பொருள் எத்தனை சம பாகங்களாகப் பிரிக்கப்பட்டுள்ளது என்பதைக் குறிக்கிறது." },
      example: { en: "In 3/4, the whole dosa is cut into 4 equal pieces.", ta: "3/4 என்பதில் தோசை 4 சம துண்டுகளாக வெட்டப்பட்டுள்ளது." },
    },
    {
      id: "mfc-2",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-fraction-meaning",
      front: { en: "You cut a guava into 6 equal slices and eat 2. What fraction is left?", ta: "கொய்யாவை 6 சம துண்டுகளாக வெட்டி 2 சாப்பிட்டால், மீதி பின்னம் என்ன?" },
      back: { en: "4/6 (which simplifies to 2/3).", ta: "4/6 (சுருக்கினால் 2/3)." },
      example: { en: "6 − 2 = 4 slices left out of 6 total.", ta: "மொத்தம் 6-ல் 2 போனால் 4 துண்டுகள் மீதி." },
    },
    {
      id: "mfc-3",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-equivalent-fractions",
      front: { en: "What is 1/4 + 2/4?", ta: "1/4 + 2/4 என்பதன் மதிப்பு என்ன?" },
      back: { en: "3/4 (add ONLY numerators when denominators match!).", ta: "3/4 (பகுதிகள் சமமானால் தொகுதிகளை மட்டும் கூட்டவும்!)." },
      example: { en: "1 quarter + 2 quarters = 3 quarters, NOT 3/8.", ta: "1 கால் + 2 கால் = 3 கால் (3/8 அல்ல)." },
    },
    {
      id: "mfc-4",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-equivalent-fractions",
      front: { en: "Name two fractions equal to 1/2.", ta: "1/2-க்குச் சமமான இரு பின்னங்களைச் சொல்." },
      back: { en: "2/4 and 3/6 (also 5/10, 50/100).", ta: "2/4 மற்றும் 3/6 (5/10, 50/100 கூட சமம்)." },
      example: { en: "Multiply top and bottom by the same number.", ta: "மேலும் கீழும் ஒரே எண்ணால் பெருக்கவும்." },
    },
    {
      id: "mfc-5",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-decimals-money",
      front: { en: "Write 3/4 as a decimal number.", ta: "3/4-ஐ தசம எண்ணாக எழுது." },
      back: { en: "0.75", ta: "0.75" },
      example: { en: "Three 25-paise coins make ₹0.75.", ta: "மூன்று 25 பைசா நாணயங்கள் = ₹0.75." },
    },
    {
      id: "mfc-6",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-decimals-money",
      front: { en: "Which is larger: 0.5 or 0.35?", ta: "0.5 அல்லது 0.35 — எது பெரியது?" },
      back: { en: "0.5 is larger because 0.5 = 0.50 > 0.35.", ta: "0.5 பெரியது, ஏனெனில் 0.5 = 0.50 > 0.35." },
      example: { en: "₹0.50 (50 paise) is more than ₹0.35 (35 paise).", ta: "50 பைசா என்பது 35 பைசாவைவிட அதிகம்." },
    },
    {
      id: "mfc-7",
      chapterId: "maths-perimeter-area",
      conceptId: "math-perimeter-boundary",
      front: { en: "Formula for the perimeter of a rectangle?", ta: "செவ்வகத்தின் சுற்றளவு சூத்திரம் என்ன?" },
      back: { en: "2 × (length + breadth).", ta: "2 × (நீளம் + அகலம்)." },
      example: { en: "A 5m × 3m garden has perimeter 2 × (5 + 3) = 16 m.", ta: "5மீ × 3மீ தோட்டச் சுற்றளவு = 2 × (5 + 3) = 16 மீ." },
    },
    {
      id: "mfc-8",
      chapterId: "maths-perimeter-area",
      conceptId: "math-perimeter-boundary",
      front: { en: "A square field has side 10 m. How much fence wire is needed?", ta: "10 மீ பக்கமுள்ள சதுர நிலத்திற்கு எவ்வளவு வேலிக் கம்பி தேவை?" },
      back: { en: "40 m (4 × 10 m).", ta: "40 மீ (4 × 10 மீ)." },
      example: { en: "Fence wraps around all 4 equal sides.", ta: "4 சம பக்கங்களையும் சுற்றி வேலி போடுவோம்." },
    },
    {
      id: "mfc-9",
      chapterId: "maths-perimeter-area",
      conceptId: "math-area-surface",
      front: { en: "Formula for the area of a rectangle?", ta: "செவ்வகத்தின் பரப்பளவு சூத்திரம் என்ன?" },
      back: { en: "length × breadth (measured in square units).", ta: "நீளம் × அகலம் (சதுர அலகுகளில்)." },
      example: { en: "A 6m × 4m room has area 24 m².", ta: "6மீ × 4மீ அறையின் பரப்பளவு = 24 ச.மீ." },
    },
    {
      id: "mfc-10",
      chapterId: "maths-perimeter-area",
      conceptId: "math-area-surface",
      front: { en: "Buying tiles for a classroom floor: do you need perimeter or area?", ta: "வகுப்பறைத் தரைக்கு டைல்ஸ் வாங்க சுற்றளவு தேவையா பரப்பளவு தேவையா?" },
      back: { en: "Area (it measures the inside flat space).", ta: "பரப்பளவு (உள்ளே மூடும் இடத்தின் அளவு)." },
      example: { en: "Tiles cover the floor in sq.m (m²).", ta: "டைல்ஸ் தரையைச் சதுர மீட்டரில் மூடும்." },
    },
    {
      id: "mfc-11",
      chapterId: "maths-perimeter-area",
      conceptId: "math-same-perim-diff-area",
      front: { en: "Two fields have perimeter 20 m: 5×5 m vs 8×2 m. Which has more area?", ta: "20 மீ சுற்றளவு கொண்ட 5×5மீ மற்றும் 8×2மீ நிலங்களில் எதற்குப் பரப்பளவு அதிகம்?" },
      back: { en: "The 5×5 m square (25 m² vs 16 m²).", ta: "5×5மீ சதுரம் (25 ச.மீ > 16 ச.மீ)." },
      example: { en: "Among rectangles with same perimeter, the square holds maximum area.", ta: "ஒரே சுற்றளவில் சதுரமே அதிக இடத்தைத் தரும்." },
    },
    {
      id: "mfc-12",
      chapterId: "maths-perimeter-area",
      conceptId: "math-same-perim-diff-area",
      front: { en: "What is the unit of area vs perimeter?", ta: "பரப்பளவு மற்றும் சுற்றளவின் அலகுகள் என்ன?" },
      back: { en: "Perimeter: m or cm. Area: m² (sq.m) or cm² (sq.cm).", ta: "சுற்றளவு: மீ / செ.மீ. பரப்பளவு: ச.மீ (m²) / ச.செ.மீ (cm²)." },
      example: { en: "Always check whether the answer needs a 'square' unit.", ta: "பரப்பளவுக்கு எப்போதும் 'சதுர' அலகு எழுத வேண்டும்." },
    },
    {
      id: "mfc-13",
      chapterId: "maths-ratio-percent",
      conceptId: "math-ratio-basics",
      front: { en: "Simplify the ratio 6 : 9.", ta: "6 : 9 என்ற விகிதத்தை எளிய வடிவில் எழுது." },
      back: { en: "2 : 3 (divide both numbers by 3).", ta: "2 : 3 (இரண்டையும் 3-ஆல் வகுக்கவும்)." },
      example: { en: "6 ÷ 3 = 2 and 9 ÷ 3 = 3.", ta: "6 ÷ 3 = 2, 9 ÷ 3 = 3." },
    },
    {
      id: "mfc-14",
      chapterId: "maths-ratio-percent",
      conceptId: "math-ratio-basics",
      front: { en: "Are 1 : 3 and 3 : 1 the same ratio?", ta: "1 : 3 என்பதும் 3 : 1 என்பதும் ஒன்றா?" },
      back: { en: "No! Order always matters in ratios.", ta: "இல்லை! விகிதத்தில் எண்களின் வரிசை மிக முக்கியம்." },
      example: { en: "1 cup milk : 3 cups water tastes very different from 3 : 1.", ta: "1:3 பால்-நீர் கலவையும் 3:1 கலவையும் வேறுபடும்." },
    },
    {
      id: "mfc-15",
      chapterId: "maths-ratio-percent",
      conceptId: "math-percent-meaning",
      front: { en: "What is 10% of ₹350?", ta: "₹350-இல் 10% எவ்வளவு?" },
      back: { en: "₹35 (divide by 10).", ta: "₹35 (10-ஆல் வகுக்கவும்)." },
      example: { en: "Move the decimal one place left: 350.0 → 35.0.", ta: "தசமப் புள்ளியை ஒரு இடம் இடப்புறம் நகர்த்தவும்." },
    },
    {
      id: "mfc-16",
      chapterId: "maths-ratio-percent",
      conceptId: "math-percent-meaning",
      front: { en: "A student scores 15 out of 20. What percentage is that?", ta: "20-க்கு 15 மதிப்பெண் பெற்றால் எத்தனை சதவீதம்?" },
      back: { en: "75% ((15/20) × 100 = 75%).", ta: "75% ((15/20) × 100 = 75%)." },
      example: { en: "15/20 simplifies to 3/4, which is 75%.", ta: "15/20 = 3/4 = 75%." },
    },
    {
      id: "mfc-17",
      chapterId: "maths-ratio-percent",
      conceptId: "math-profit-loss",
      front: { en: "Cost Price = ₹80, Selling Price = ₹100. Profit or loss? How much?", ta: "வாங்கிய விலை ₹80, விற்ற விலை ₹100. லாபமா நஷ்டமா? எவ்வளவு?" },
      back: { en: "Profit of ₹20 (25% profit on CP ₹80).", ta: "₹20 லாபம் (₹80-க்கு 25% லாபம்)." },
      example: { en: "(20 / 80) × 100 = 25%.", ta: "(20 / 80) × 100 = 25%." },
    },
    {
      id: "mfc-18",
      chapterId: "maths-ratio-percent",
      conceptId: "math-profit-loss",
      front: { en: "Is Profit % divided by Cost Price (CP) or Selling Price (SP)?", ta: "லாப % காண வாங்கிய விலையால் (CP) வகுக்க வேண்டுமா விற்ற விலையால் (SP) வகுக்க வேண்டுமா?" },
      back: { en: "Always Cost Price (CP)!", ta: "எப்போதும் வாங்கிய விலையால் (CP)!" },
      example: { en: "Profit % = (Profit / CP) × 100.", ta: "லாப % = (லாபம் / வாங்கிய விலை) × 100." },
    },
  ],
  questions: [
    {
      id: "mq-1",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-fraction-meaning",
      difficulty: 1,
      question: {
        en: "A roti is cut into 8 equal pieces and you eat 3 pieces. Which fraction shows what you ate?",
        ta: "ஒரு சப்பாத்தி 8 சம துண்டுகளாக வெட்டப்பட்டு அதில் 3 சாப்பிட்டால், அதன் பின்னம் என்ன?",
      },
      options: [
        { label: { en: "3/8", ta: "3/8" } },
        {
          label: { en: "8/3", ta: "8/3" },
          misconceptionHint: {
            en: "Total equal pieces (8) always go on the bottom (denominator).",
            ta: "மொத்த சம துண்டுகள் (8) எப்போதும் கீழே (பகுதி) தான் வர வேண்டும்.",
          },
        },
        {
          label: { en: "5/8", ta: "5/8" },
          misconceptionHint: {
            en: "5/8 is the part LEFT over, not the 3 pieces eaten.",
            ta: "5/8 என்பது மீதமுள்ள பகுதி; சாப்பிட்டது 3/8.",
          },
        },
        {
          label: { en: "3/5", ta: "3/5" },
          misconceptionHint: {
            en: "The bottom number must be ALL 8 pieces, not just the 5 left.",
            ta: "கீழ் எண் மொத்த 8 துண்டுகளாக இருக்க வேண்டும் (மீதி 5 அல்ல).",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "3 eaten pieces over 8 total equal pieces gives 3/8.",
        ta: "மொத்தம் 8 சம துண்டுகளில் 3 சாப்பிட்டதால் 3/8.",
      },
    },
    {
      id: "mq-2",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-equivalent-fractions",
      difficulty: 1,
      question: {
        en: "What is 1/5 + 2/5?",
        ta: "1/5 + 2/5 என்பதன் மதிப்பு என்ன?",
      },
      options: [
        {
          label: { en: "3/10", ta: "3/10" },
          misconceptionHint: {
            en: "Never add denominators when they already match — keep 5 on the bottom!",
            ta: "பகுதிகள் சமமாக இருக்கும்போது கீழ் எண்களைக் கூட்டக் கூடாது; 5 அப்படியே இருக்க வேண்டும்!",
          },
        },
        { label: { en: "3/5", ta: "3/5" } },
        {
          label: { en: "2/5", ta: "2/5" },
          misconceptionHint: {
            en: "Add both numerators: 1 + 2 = 3.",
            ta: "இரு தொகுதிகளையும் கூட்டவும்: 1 + 2 = 3.",
          },
        },
        {
          label: { en: "1/2", ta: "1/2" },
          misconceptionHint: {
            en: "3/5 is 0.6, which is slightly more than 1/2 (0.5).",
            ta: "3/5 என்பது 0.6; 1/2 (0.5) விட அதிகம்.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Same denominator (5), so add tops only: (1 + 2)/5 = 3/5.",
        ta: "பகுதி சமம் (5); தொகுதியை மட்டும் கூட்டினால் (1+2)/5 = 3/5.",
      },
    },
    {
      id: "mq-3",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-decimals-money",
      difficulty: 2,
      question: {
        en: "Which decimal is GREATER?",
        ta: "எந்தத் தசம எண் பெரியது?",
      },
      options: [
        {
          label: { en: "0.45", ta: "0.45" },
          misconceptionHint: {
            en: "Don't compare 45 vs 5! Compare place values: 0.5 = 0.50, and 50 paise > 45 paise.",
            ta: "45 மற்றும் 5 என ஒப்பிடாதீர்கள்! 0.5 = 0.50 (50 பைசா > 45 பைசா).",
          },
        },
        {
          label: { en: "0.09", ta: "0.09" },
          misconceptionHint: {
            en: "0.09 is only 9 paise — much less than 0.5 (50 paise).",
            ta: "0.09 என்பது 9 பைசா மட்டுமே; 0.5 (50 பைசா) விட மிகவும் சிறியது.",
          },
        },
        { label: { en: "0.5", ta: "0.5" } },
        {
          label: { en: "0.499", ta: "0.499" },
          misconceptionHint: {
            en: "0.500 is still larger than 0.499 in the tenths place (5 > 4).",
            ta: "பத்தாம் இடத்தில் 5 > 4 என்பதால் 0.500 > 0.499.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "0.5 equals 0.500, which is larger than 0.499, 0.45, and 0.09.",
        ta: "0.5 = 0.500 என்பதால் மற்ற அனைத்தையும்விடப் பெரியது.",
      },
    },
    {
      id: "mq-4",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-fraction-meaning",
      difficulty: 2,
      question: {
        en: "Which fraction is bigger: 1/3 or 1/6?",
        ta: "1/3 மற்றும் 1/6 இவற்றில் எது பெரியது?",
      },
      options: [
        { label: { en: "1/3", ta: "1/3" } },
        {
          label: { en: "1/6", ta: "1/6" },
          misconceptionHint: {
            en: "More cuts make SMALLER pieces! Sharing a cake with 3 friends gives bigger slices than 6.",
            ta: "அதிகத் துண்டுகள் போட்டால் ஒவ்வொரு துண்டும் சிறிதாகும்! 6 பேரைவிட 3 பேருக்குப் பங்கிடும்போது பெரிய துண்டு கிடைக்கும்.",
          },
        },
        {
          label: { en: "Both are equal", ta: "இரண்டும் சமம்" },
          misconceptionHint: {
            en: "1/3 is actually twice as big as 1/6 (1/3 = 2/6).",
            ta: "1/3 என்பது 1/6-ஐ விட இருமடங்கு பெரியது (1/3 = 2/6).",
          },
        },
        {
          label: { en: "Cannot compare", ta: "ஒப்பிட முடியாது" },
          misconceptionHint: {
            en: "Convert 1/3 to 2/6 to compare easily.",
            ta: "1/3-ஐ 2/6 என மாற்றினால் எளிதாக ஒப்பிடலாம்.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "1/3 equals 2/6, which is bigger than 1/6.",
        ta: "1/3 = 2/6 என்பதால் 1/6-ஐ விடப் பெரியது.",
      },
    },
    {
      id: "mq-5",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-equivalent-fractions",
      difficulty: 2,
      question: {
        en: "Which fraction is equal to 3/4?",
        ta: "3/4-க்குச் சமமான பின்னம் எது?",
      },
      options: [
        {
          label: { en: "6/4", ta: "6/4" },
          misconceptionHint: {
            en: "You doubled only the top! Multiply BOTH top and bottom by 2.",
            ta: "மேல் எண்ணை மட்டும் பெருக்கினீர்கள்! மேலும் கீழும் இரண்டையும் 2-ஆல் பெருக்க வேண்டும்.",
          },
        },
        {
          label: { en: "4/5", ta: "4/5" },
          misconceptionHint: {
            en: "Adding 1 to top and bottom changes the fraction value!",
            ta: "மேலும் கீழும் 1 கூட்டினால் மதிப்பு மாறிவிடும்; பெருக்க மட்டுமே வேண்டும்.",
          },
        },
        { label: { en: "9/12", ta: "9/12" } },
        {
          label: { en: "3/8", ta: "3/8" },
          misconceptionHint: {
            en: "3/8 is only half of 3/4.",
            ta: "3/8 என்பது 3/4-இல் பாதி மட்டுமே.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "Multiply both 3 and 4 by 3: (3×3)/(4×3) = 9/12.",
        ta: "3 மற்றும் 4 இரண்டையும் 3-ஆல் பெருக்கினால் 9/12 கிடைக்கும்.",
      },
    },
    {
      id: "mq-6",
      chapterId: "maths-fractions-decimals",
      conceptId: "math-decimals-money",
      difficulty: 1,
      question: {
        en: "How do you write 75 paise in rupees?",
        ta: "75 பைசாவை ரூபாயில் எப்படி எழுதுவோம்?",
      },
      options: [
        {
          label: { en: "₹7.5", ta: "₹7.5" },
          misconceptionHint: {
            en: "₹7.5 means 7 rupees 50 paise! Since 100 paise = ₹1, divide 75 by 100.",
            ta: "₹7.5 என்றால் 7 ரூபாய் 50 பைசா! 75-ஐ 100-ஆல் வகுக்க வேண்டும்.",
          },
        },
        { label: { en: "₹0.75", ta: "₹0.75" } },
        {
          label: { en: "₹0.075", ta: "₹0.075" },
          misconceptionHint: {
            en: "That divides by 1000, not 100.",
            ta: "அது 1000-ஆல் வகுத்ததாகிவிடும்; 100 பைசா மட்டுமே ₹1.",
          },
        },
        {
          label: { en: "₹75.0", ta: "₹75.0" },
          misconceptionHint: {
            en: "75 paise is less than ₹1.",
            ta: "75 பைசா ₹1-ஐ விடக் குறைவு.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "75 / 100 = 0.75, so 75 paise = ₹0.75.",
        ta: "75 / 100 = 0.75 என்பதால் 75 பைசா = ₹0.75.",
      },
    },
    {
      id: "mq-7",
      chapterId: "maths-perimeter-area",
      conceptId: "math-perimeter-boundary",
      difficulty: 1,
      question: {
        en: "A rectangular vegetable patch is 8 m long and 4 m wide. How much fence is needed all around?",
        ta: "8 மீ நீளமும் 4 மீ அகலமும் உள்ள செவ்வகக் காய்கறித் தோட்டத்தைச் சுற்றி எவ்வளவு வேலி தேவை?",
      },
      options: [
        {
          label: { en: "12 m", ta: "12 மீ" },
          misconceptionHint: {
            en: "12 m covers only two sides! A rectangle has 4 sides, so double it.",
            ta: "12 மீ என்பது இரு பக்கங்கள் மட்டுமே! 4 பக்கங்களுக்கும் இருமடங்காக்கவும்.",
          },
        },
        {
          label: { en: "32 m", ta: "32 மீ" },
          misconceptionHint: {
            en: "8 × 4 = 32 is the AREA (inside space), not the fence perimeter.",
            ta: "8 × 4 = 32 என்பது பரப்பளவு; வேலி நீளம் அல்ல.",
          },
        },
        { label: { en: "24 m", ta: "24 மீ" } },
        {
          label: { en: "16 m", ta: "16 மீ" },
          misconceptionHint: {
            en: "Check: 2 × (8 + 4) = 2 × 12 = 24 m.",
            ta: "2 × (8 + 4) = 2 × 12 = 24 மீ என மீண்டும் கணக்கிடுங்கள்.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "Perimeter = 2 × (8 + 4) = 2 × 12 = 24 m.",
        ta: "சுற்றளவு = 2 × (8 + 4) = 24 மீ.",
      },
    },
    {
      id: "mq-8",
      chapterId: "maths-perimeter-area",
      conceptId: "math-area-surface",
      difficulty: 1,
      question: {
        en: "What is the area of a square tile of side 6 cm?",
        ta: "6 செ.மீ பக்கமுள்ள ஒரு சதுர டைலின் பரப்பளவு என்ன?",
      },
      options: [
        {
          label: { en: "24 cm²", ta: "24 ச.செ.மீ" },
          misconceptionHint: {
            en: "4 × 6 = 24 is the PERIMETER! Area multiplies side × side.",
            ta: "4 × 6 = 24 என்பது சுற்றளவு! பரப்பளவு = பக்கம் × பக்கம்.",
          },
        },
        { label: { en: "36 cm²", ta: "36 ச.செ.மீ" } },
        {
          label: { en: "12 cm²", ta: "12 ச.செ.மீ" },
          misconceptionHint: {
            en: "Multiply 6 × 6, don't add 6 + 6.",
            ta: "6 + 6 அல்ல; 6 × 6 = 36 எனப் பெருக்க வேண்டும்.",
          },
        },
        {
          label: { en: "36 cm", ta: "36 செ.மீ" },
          misconceptionHint: {
            en: "Area always uses SQUARE units (cm²), not cm.",
            ta: "பரப்பளவுக்கு எப்போதும் சதுர அலகு (cm²) தான் எழுத வேண்டும்.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Area of square = 6 cm × 6 cm = 36 cm².",
        ta: "சதுரத்தின் பரப்பளவு = 6 × 6 = 36 ச.செ.மீ.",
      },
    },
    {
      id: "mq-9",
      chapterId: "maths-perimeter-area",
      conceptId: "math-same-perim-diff-area",
      difficulty: 2,
      question: {
        en: "With 16 m of rope, which shape encloses the BIGGEST area?",
        ta: "16 மீ கயிற்றால் எந்த வடிவம் அதிகப் பரப்பளவை மூடும்?",
      },
      options: [
        {
          label: { en: "7 m × 1 m rectangle", ta: "7 மீ × 1 மீ செவ்வகம்" },
          misconceptionHint: {
            en: "7 × 1 = only 7 m² area.",
            ta: "7 × 1 = 7 ச.மீ மட்டுமே.",
          },
        },
        {
          label: { en: "6 m × 2 m rectangle", ta: "6 மீ × 2 மீ செவ்வகம்" },
          misconceptionHint: {
            en: "6 × 2 = 12 m² — smaller than the square.",
            ta: "6 × 2 = 12 ச.மீ — சதுரத்தைவிடக் குறைவு.",
          },
        },
        {
          label: { en: "5 m × 3 m rectangle", ta: "5 மீ × 3 மீ செவ்வகம்" },
          misconceptionHint: {
            en: "5 × 3 = 15 m² — close, but 4×4 gives 16 m²!",
            ta: "5 × 3 = 15 ச.மீ; 4×4 சதுரம் 16 ச.மீ தரும்!",
          },
        },
        { label: { en: "4 m × 4 m square", ta: "4 மீ × 4 மீ சதுரம்" } },
      ],
      correctIndex: 3,
      explanation: {
        en: "A 4×4 square gives 16 m², the largest area for a 16 m perimeter.",
        ta: "16 மீ சுற்றளவில் 4×4 சதுரம் 16 ச.மீ என அதிகபட்சப் பரப்பளவைத் தருகிறது.",
      },
    },
    {
      id: "mq-10",
      chapterId: "maths-perimeter-area",
      conceptId: "math-perimeter-boundary",
      difficulty: 2,
      question: {
        en: "A square playground has perimeter 100 m. What is the length of one side?",
        ta: "ஒரு சதுர விளையாட்டு மைதானத்தின் சுற்றளவு 100 மீ என்றால், ஒரு பக்கத்தின் நீளம் என்ன?",
      },
      options: [
        { label: { en: "25 m", ta: "25 மீ" } },
        {
          label: { en: "50 m", ta: "50 மீ" },
          misconceptionHint: {
            en: "A square has 4 equal sides, not 2! Divide 100 by 4.",
            ta: "சதுரத்திற்கு 4 சம பக்கங்கள்! 100-ஐ 4-ஆல் வகுக்க வேண்டும்.",
          },
        },
        {
          label: { en: "10 m", ta: "10 மீ" },
          misconceptionHint: {
            en: "10 × 10 = 100 is for AREA, not perimeter.",
            ta: "10 × 10 = 100 என்பது பரப்பளவுக்குத்தான்.",
          },
        },
        {
          label: { en: "400 m", ta: "400 மீ" },
          misconceptionHint: {
            en: "Don't multiply by 4 — divide the total perimeter by 4.",
            ta: "பெருக்கக் கூடாது; 100-ஐ 4-ஆல் வகுக்க வேண்டும்.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "One side = perimeter ÷ 4 = 100 ÷ 4 = 25 m.",
        ta: "ஒரு பக்கம் = 100 ÷ 4 = 25 மீ.",
      },
    },
    {
      id: "mq-11",
      chapterId: "maths-perimeter-area",
      conceptId: "math-area-surface",
      difficulty: 2,
      question: {
        en: "A mat is 3 m long and 2 m wide. How many 1 m × 1 m squares fit inside?",
        ta: "3 மீ × 2 மீ பாய்க்குள் எத்தனை 1 மீ × 1 மீ சதுரங்கள் பொருந்தும்?",
      },
      options: [
        {
          label: { en: "5", ta: "5" },
          misconceptionHint: {
            en: "Don't add 3 + 2 — multiply rows × columns!",
            ta: "3 + 2 எனக் கூட்டாமல் 3 × 2 எனப் பெருக்க வேண்டும்!",
          },
        },
        { label: { en: "6", ta: "6" } },
        {
          label: { en: "10", ta: "10" },
          misconceptionHint: {
            en: "10 is the perimeter around the mat, not the area inside.",
            ta: "10 என்பது சுற்றளவு; உள்ளே பொருந்தும் சதுரங்கள் 6.",
          },
        },
        {
          label: { en: "12", ta: "12" },
          misconceptionHint: {
            en: "2 rows of 3 squares = 6 squares.",
            ta: "2 வரிசை × 3 சதுரம் = 6 சதுரங்கள் மட்டுமே.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Area = 3 × 2 = 6 unit squares.",
        ta: "பரப்பளவு = 3 × 2 = 6 சதுர அலகுகள்.",
      },
    },
    {
      id: "mq-12",
      chapterId: "maths-perimeter-area",
      conceptId: "math-same-perim-diff-area",
      difficulty: 3,
      question: {
        en: "True or false: If two gardens have the same area, they MUST have the same perimeter.",
        ta: "சரியா தவறா: இரு தோட்டங்களுக்கு ஒரே பரப்பளவு இருந்தால் சுற்றளவும் கட்டாயம் ஒன்றாக இருக்கும்.",
      },
      options: [
        {
          label: { en: "True, always equal", ta: "சரி, எப்போதும் சமம்" },
          misconceptionHint: {
            en: "Test an example! 4×4 (area 16) has perimeter 16, while 8×2 (area 16) has perimeter 20!",
            ta: "சோதித்துப் பாருங்கள்! 4×4 (பரப்பளவு 16) சுற்றளவு 16; ஆனால் 8×2 (பரப்பளவு 16) சுற்றளவு 20!",
          },
        },
        { label: { en: "False — shapes can differ", ta: "தவறு — சுற்றளவு மாறுபடலாம்" } },
        {
          label: { en: "True only for rectangles", ta: "செவ்வகங்களுக்கு மட்டும் சரி" },
          misconceptionHint: {
            en: "8×2 and 4×4 both have area 16 but different perimeters (20 vs 16).",
            ta: "8×2 மற்றும் 4×4 ஆகிய இரண்டின் பரப்பளவும் 16 ஆனால் சுற்றளவு வேறு!",
          },
        },
        {
          label: { en: "Cannot be tested", ta: "சோதிக்க முடியாது" },
          misconceptionHint: {
            en: "You can test easily with simple numbers like 16.",
            ta: "16 போன்ற எளிய எண்ணைக் கொண்டே சோதிக்கலாம்.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "False: 4×4 and 8×2 both have area 16 m², yet perimeters are 16 m and 20 m.",
        ta: "தவறு: 4×4 மற்றும் 8×2 இரண்டின் பரப்பளவும் 16 ச.மீ; ஆனால் சுற்றளவுகள் 16 மீ மற்றும் 20 மீ.",
      },
    },
    {
      id: "mq-13",
      chapterId: "maths-ratio-percent",
      conceptId: "math-ratio-basics",
      difficulty: 1,
      question: {
        en: "A class has 12 girls and 18 boys. What is the ratio of girls to boys in simplest form?",
        ta: "ஒரு வகுப்பில் 12 மாணவிகளும் 18 மாணவர்களும் உள்ளனர். மாணவிகள் : மாணவர்கள் விகிதம் என்ன?",
      },
      options: [
        {
          label: { en: "3 : 2", ta: "3 : 2" },
          misconceptionHint: {
            en: "Check the order! Girls (12) come first, boys (18) second.",
            ta: "வரிசையைப் பாருங்கள்! மாணவிகள் (12) முதலில், மாணவர்கள் (18) இரண்டாவதாக வர வேண்டும்.",
          },
        },
        { label: { en: "2 : 3", ta: "2 : 3" } },
        {
          label: { en: "1 : 2", ta: "1 : 2" },
          misconceptionHint: {
            en: "Divide both 12 and 18 by 6: 12÷6 = 2, 18÷6 = 3.",
            ta: "12 மற்றும் 18 இரண்டையும் 6-ஆல் வகுக்கவும்: 2 : 3.",
          },
        },
        {
          label: { en: "12 : 30", ta: "12 : 30" },
          misconceptionHint: {
            en: "That compares girls to the total class (30), not to boys (18).",
            ta: "அது மொத்த வகுப்புடன் (30) ஒப்பிட்டது; மாணவர்கள் எண்ணிக்கை 18.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "12 : 18 divided by 6 gives 2 : 3.",
        ta: "12 : 18 என்பதை 6-ஆல் வகுத்தால் 2 : 3 கிடைக்கும்.",
      },
    },
    {
      id: "mq-14",
      chapterId: "maths-ratio-percent",
      conceptId: "math-percent-meaning",
      difficulty: 1,
      question: {
        en: "A ₹200 school bag has a 10% discount. How much money do you save?",
        ta: "₹200 பள்ளிப் பைக்கு 10% தள்ளுபடி என்றால், எவ்வளவு ரூபாய் குறையும்?",
      },
      options: [
        {
          label: { en: "₹10", ta: "₹10" },
          misconceptionHint: {
            en: "10% is ₹10 out of ₹100! For ₹200, it is double: ₹20.",
            ta: "₹100-க்குத்தான் ₹10! ₹200-க்கு இருமடங்கு = ₹20.",
          },
        },
        { label: { en: "₹20", ta: "₹20" } },
        {
          label: { en: "₹180", ta: "₹180" },
          misconceptionHint: {
            en: "₹180 is the FINAL price you pay; the discount saved is ₹20.",
            ta: "₹180 என்பது நீங்கள் கட்டும் விலை; குறையும் தள்ளுபடி ₹20.",
          },
        },
        {
          label: { en: "₹2", ta: "₹2" },
          misconceptionHint: {
            en: "₹2 is 1% of ₹200; 10% is ten times larger (₹20).",
            ta: "₹2 என்பது 1% மட்டுமே; 10% என்றால் ₹20.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "10% of ₹200 = (10/100) × 200 = ₹20 saved.",
        ta: "₹200-இல் 10% = ₹20 தள்ளுபடி.",
      },
    },
    {
      id: "mq-15",
      chapterId: "maths-ratio-percent",
      conceptId: "math-profit-loss",
      difficulty: 2,
      question: {
        en: "A shopkeeper buys a notebook for ₹40 and sells it for ₹50. What is the PROFIT percentage?",
        ta: "ஒரு கடைக்காரர் ₹40-க்கு நோட்டு வாங்கி ₹50-க்கு விற்றால், லாப சதவீதம் என்ன?",
      },
      options: [
        {
          label: { en: "10%", ta: "10%" },
          misconceptionHint: {
            en: "₹10 is the profit in RUPEES, not %! Divide ₹10 by Cost Price ₹40 × 100.",
            ta: "₹10 என்பது ரூபாய் லாபம் மட்டுமே, சதவீதம் அல்ல! (10/40) × 100 = 25%.",
          },
        },
        {
          label: { en: "20%", ta: "20%" },
          misconceptionHint: {
            en: "You divided by SP (₹50) instead of Cost Price CP (₹40)!",
            ta: "விற்ற விலையால் (₹50) வகுத்துவிட்டீர்கள்! வாங்கிய விலையால் (₹40) வகுக்க வேண்டும்.",
          },
        },
        { label: { en: "25%", ta: "25%" } },
        {
          label: { en: "50%", ta: "50%" },
          misconceptionHint: {
            en: "Profit is ₹10 out of ₹40 = 1/4 = 25%.",
            ta: "₹40-க்கு ₹10 லாபம் என்பது கால் பங்கு = 25%.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "Profit = ₹10. Profit % = (10 / 40) × 100 = 25%.",
        ta: "லாபம் = ₹10. லாப % = (10 / 40) × 100 = 25%.",
      },
    },
    {
      id: "mq-16",
      chapterId: "maths-ratio-percent",
      conceptId: "math-percent-meaning",
      difficulty: 2,
      question: {
        en: "Anu scored 36 out of 50 in Science. What is her percentage?",
        ta: "அனு அறிவியலில் 50-க்கு 36 மதிப்பெண் எடுத்தால், சதவீதம் என்ன?",
      },
      options: [
        {
          label: { en: "36%", ta: "36%" },
          misconceptionHint: {
            en: "36 is out of 50, not out of 100! Double it to get out of 100.",
            ta: "36 என்பது 50-க்குத்தான்! 100-க்கு மாற்ற இருமடங்காக்க வேண்டும்.",
          },
        },
        { label: { en: "72%", ta: "72%" } },
        {
          label: { en: "86%", ta: "86%" },
          misconceptionHint: {
            en: "Don't add 50 to 36 — multiply 36/50 × 100 = 72%.",
            ta: "36 + 50 அல்ல; (36/50) × 100 = 72%.",
          },
        },
        {
          label: { en: "18%", ta: "18%" },
          misconceptionHint: {
            en: "Don't halve 36 — multiply by 2 because 50 × 2 = 100.",
            ta: "பாதி ஆக்காமல் 2-ஆல் பெருக்கவும் (50×2 = 100).",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "(36 / 50) × 100 = 36 × 2 = 72%.",
        ta: "(36 / 50) × 100 = 72%.",
      },
    },
    {
      id: "mq-17",
      chapterId: "maths-ratio-percent",
      conceptId: "math-ratio-basics",
      difficulty: 2,
      question: {
        en: "If ₹100 is shared in the ratio 2 : 3 between Ravi and Meena, how much does Meena get?",
        ta: "₹100-ஐ ரவிக்கும் மீனாவுக்கும் 2 : 3 விகிதத்தில் பங்கிட்டால், மீனாவுக்கு எவ்வளவு கிடைக்கும்?",
      },
      options: [
        {
          label: { en: "₹40", ta: "₹40" },
          misconceptionHint: {
            en: "₹40 is Ravi's 2 parts; Meena gets 3 parts out of 5.",
            ta: "₹40 ரவியின் 2 பங்குகள்; மீனாவுக்கு 5-ல் 3 பங்கு = ₹60.",
          },
        },
        {
          label: { en: "₹50", ta: "₹50" },
          misconceptionHint: {
            en: "₹50 would be an equal 1 : 1 split, not 2 : 3.",
            ta: "₹50 என்பது சமப் பங்கு (1:1); 2:3 அல்ல.",
          },
        },
        { label: { en: "₹60", ta: "₹60" } },
        {
          label: { en: "₹30", ta: "₹30" },
          misconceptionHint: {
            en: "Total parts = 2 + 3 = 5. One part = 100÷5 = ₹20, so 3 parts = ₹60.",
            ta: "மொத்தப் பங்கு 2+3=5; 1 பங்கு = ₹20, எனவே 3 பங்கு = ₹60.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "Total parts = 5. Each part = ₹100 ÷ 5 = ₹20. Meena gets 3 × ₹20 = ₹60.",
        ta: "மொத்தப் பங்கு 5; 1 பங்கு = ₹20. மீனாவுக்கு 3 × ₹20 = ₹60.",
      },
    },
    {
      id: "mq-18",
      chapterId: "maths-ratio-percent",
      conceptId: "math-profit-loss",
      difficulty: 1,
      question: {
        en: "You buy a pen for ₹15 and sell it for ₹12. What happened?",
        ta: "₹15-க்கு வாங்கிய பேனாவை ₹12-க்கு விற்றால் என்ன நடந்தது?",
      },
      options: [
        {
          label: { en: "Profit of ₹3", ta: "₹3 லாபம்" },
          misconceptionHint: {
            en: "Selling Price (₹12) is less than Cost Price (₹15), so it is a LOSS.",
            ta: "விற்ற விலை (₹12) வாங்கிய விலையைவிட (₹15) குறைவு, எனவே நஷ்டம்!",
          },
        },
        { label: { en: "Loss of ₹3", ta: "₹3 நஷ்டம்" } },
        {
          label: { en: "No profit, no loss", ta: "லாபமும் இல்லை நஷ்டமும் இல்லை" },
          misconceptionHint: {
            en: "No profit/loss only happens when SP = CP.",
            ta: "வாங்கிய விலையும் விற்ற விலையும் சமமாக இருந்தால்தான் நஷ்டமில்லை.",
          },
        },
        {
          label: { en: "Loss of ₹12", ta: "₹12 நஷ்டம்" },
          misconceptionHint: {
            en: "Loss is the difference: ₹15 − ₹12 = ₹3.",
            ta: "நஷ்டம் = வாங்கிய விலை − விற்ற விலை = 15 − 12 = ₹3.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "SP (₹12) < CP (₹15), so Loss = ₹15 − ₹12 = ₹3.",
        ta: "விற்ற விலை < வாங்கிய விலை; நஷ்டம் = 15 − 12 = ₹3.",
      },
    },
  ],
};
