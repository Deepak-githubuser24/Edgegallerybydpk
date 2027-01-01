import type { CurriculumPack } from "../types/tutor";

/**
 * Verified starter curriculum pack for Class 6–8 Science (Tamil & English).
 * Structured to scale cleanly into SQLite/JSON chapter packs across all 22 scheduled languages.
 */
export const STARTER_SCIENCE_PACK: CurriculumPack = {
  id: "class-6-8-science-basics-v1",
  subject: "Science",
  gradeBand: "Class 6–8",
  version: "1.0.0",
  languages: ["ta", "en"],
  title: {
    en: "Science Basics · Class 6–8",
    ta: "அறிவியல் அடிப்படைகள் · வகுப்பு 6–8",
  },
  chapters: [
    {
      id: "states-water-cycle",
      order: 1,
      gradeLabel: "Class 6",
      estimatedMinutes: 6,
      title: {
        en: "States of Matter & Water Cycle",
        ta: "பொருளின் நிலைகள் மற்றும் நீர் சுழற்சி",
      },
      shortDesc: {
        en: "How solids, liquids, and gases change form to drive rain and clouds.",
        ta: "திடம், திரவம், வாயு ஆகிய நிலை மாற்றங்கள் மழை மற்றும் மேகங்களை எவ்வாறு உருவாக்குகின்றன.",
      },
      concepts: [
        {
          id: "states-of-matter",
          chapterId: "states-water-cycle",
          title: {
            en: "Solids, Liquids & Gases",
            ta: "திடம், திரவம் மற்றும் வாயு",
          },
          summary: {
            en: "Matter exists in three common states. Solids keep their shape, liquids take the container's shape, and gases spread out to fill all available space.",
            ta: "பொருட்கள் மூன்று பொதுவான நிலைகளில் உள்ளன. திடம் தன் வடிவத்தை மாற்றாது; திரவம் ஊற்றிய பாத்திரத்தின் வடிவத்தை எடுக்கும்; வாயு கிடைக்கும் இடம் முழுவதும் பரவும்.",
          },
          analogy: {
            en: "Think of ice in a steel tumbler, drinking water, and the steam rising from a hot rice pot.",
            ta: "குவளையில் உள்ள பனிக்கட்டி திடம், குடிக்கும் நீர் திரவம், சூடான சோற்றுப் பானையிலிருந்து வரும் நீராவி வாயு.",
          },
          keyTerm: {
            en: "Matter — anything with mass that takes up space",
            ta: "பருப்பொருள் — நிறை உள்ளதும் இடத்தை அடைத்துக்கொள்வதும்",
          },
          prerequisiteIds: [],
        },
        {
          id: "evaporation-condensation",
          chapterId: "states-water-cycle",
          title: {
            en: "Evaporation & Condensation",
            ta: "ஆவியாதல் மற்றும் குளிர்ந்து திரவமாதல்",
          },
          summary: {
            en: "Heating turns liquid water into invisible water vapour (evaporation). Cooling turns water vapour back into tiny liquid droplets (condensation).",
            ta: "வெப்பம் நீரைக் கண்ணுக்குத் தெரியாத நீராவியாக மாற்றுகிறது (ஆவியாதல்). குளிர்ச்சி அந்த நீராவியை மீண்டும் சிறிய நீர்த்துளிகளாக மாற்றுகிறது (குளிர்ந்து திரவமாதல்).",
          },
          analogy: {
            en: "Wet clothes dry on a sunny terrace because of evaporation. Drops outside a cold steel water bottle form because of condensation.",
            ta: "வெயிலில் ஈரத் துணி காய்வது ஆவியாதல். குளிர்ந்த தண்ணீர் பாட்டிலின் வெளிப்புறத்தில் நீர்த்துளிகள் படிவது குளிர்ந்து திரவமாதல்.",
          },
          keyTerm: {
            en: "Evaporation = liquid → gas; Condensation = gas → liquid",
            ta: "ஆவியாதல் = திரவம் → வாயு; குளிர்வித்தல் = வாயு → திரவம்",
          },
          prerequisiteIds: ["states-of-matter"],
        },
        {
          id: "water-cycle",
          chapterId: "states-water-cycle",
          title: {
            en: "The Continuous Water Cycle",
            ta: "தொடர்ச்சியான நீர் சுழற்சி",
          },
          summary: {
            en: "Sunlight heats lakes and oceans so water evaporates, rises, cools into clouds, and falls back as rain (precipitation) to refill rivers and groundwater.",
            ta: "சூரிய வெப்பத்தால் ஏரிகள் மற்றும் கடல் நீர் ஆவியாகி மேலே சென்று, குளிர்ந்து மேகங்களாகி, மழையாக (பொழிவு) மீண்டும் ஆறுகளையும் நிலத்தடி நீரையும் நிரப்புகிறது.",
          },
          analogy: {
            en: "Just like a closed pot lid catches rising steam and drops it back into the pot, the sky returns Earth's water as rain.",
            ta: "மூடிய பாத்திரத்தின் மூடியில் நீராவி குளிர்ந்து மீண்டும் உள்ளே சொட்டுவது போல், வானம் பூமியின் நீரை மழையாகத் திருப்பித் தருகிறது.",
          },
          keyTerm: {
            en: "Precipitation — rain, snow, or hail falling from clouds",
            ta: "மழைப்பொழிவு — மேகங்களிலிருந்து மழை அல்லது ஆலங்கட்டி விழுவது",
          },
          prerequisiteIds: ["evaporation-condensation"],
        },
      ],
    },
    {
      id: "plants-photosynthesis",
      order: 2,
      gradeLabel: "Class 7",
      estimatedMinutes: 7,
      title: {
        en: "Plants & Photosynthesis",
        ta: "தாவரங்கள் மற்றும் ஒளிச்சேர்க்கை",
      },
      shortDesc: {
        en: "How green leaves make food using sunlight, water, and air—and move nutrients inside the plant.",
        ta: "பச்சை இலைகள் சூரிய ஒளி, நீர் மற்றும் காற்றைக் கொண்டு எவ்வாறு உணவைத் தயாரிக்கின்றன.",
      },
      concepts: [
        {
          id: "photosynthesis-process",
          chapterId: "plants-photosynthesis",
          title: {
            en: "How Leaves Make Food",
            ta: "இலைகள் உணவு தயாரிக்கும் முறை",
          },
          summary: {
            en: "Green leaves use chlorophyll and sunlight to combine water and carbon dioxide into glucose (food) and release oxygen into the air.",
            ta: "பச்சை இலைகளில் உள்ள பச்சையம் சூரிய ஒளியைப் பயன்படுத்தி, நீரையும் கார்பன் டை ஆக்சைடையும் சேர்த்து உணவாக (குளுக்கோஸ்) மாற்றி ஆக்ஸிஜனை வெளியிடுகிறது.",
          },
          analogy: {
            en: "A green leaf works like a tiny solar kitchen: sunlight is the stove, water and carbon dioxide are ingredients, and glucose is the cooked meal.",
            ta: "பச்சை இலை ஒரு சிறிய சூரிய சமையலறை போன்றது: சூரிய ஒளி அடுப்பு, நீரும் கார்பன் டை ஆக்சைடும் பொருட்கள், குளுக்கோஸ் உணவு.",
          },
          keyTerm: {
            en: "Chlorophyll — green pigment that captures sunlight",
            ta: "பச்சையம் — சூரிய ஒளியை ஈர்க்கும் பச்சை நிறமி",
          },
          prerequisiteIds: ["water-cycle"],
        },
        {
          id: "stomata-gas-exchange",
          chapterId: "plants-photosynthesis",
          title: {
            en: "Stomata & Breathing of Leaves",
            ta: "இலைத்துளைகளும் காற்றுப் பரிமாற்றமும்",
          },
          summary: {
            en: "Tiny pores on the underside of leaves called stomata let carbon dioxide enter, oxygen exit, and extra water escape as vapour (transpiration).",
            ta: "இலைகளின் அடிப்பகுதியில் உள்ள மிகச்சிறிய துளைகளே இலைத்துளைகள். இவற்றின் வழியே கார்பன் டை ஆக்சைடு உள்ளே சென்று ஆக்ஸிஜன் வெளியேறுகிறது.",
          },
          analogy: {
            en: "Stomata are like tiny windows in a house that open to let fresh air in and close when it is too hot to save water.",
            ta: "வீட்டில் காற்று வரத் திறக்கும் சிறிய ஜன்னல்களைப் போல, இலைத்துளைகள் காற்றைப் பரிமாறிக்கொண்டு நீரைக் காக்கின்றன.",
          },
          keyTerm: {
            en: "Transpiration — water vapour leaving through stomata",
            ta: "நீராவிப்போக்கு — இலைத்துளைகள் வழியே நீராவி வெளியேறுவது",
          },
          prerequisiteIds: ["photosynthesis-process"],
        },
        {
          id: "xylem-phloem",
          chapterId: "plants-photosynthesis",
          title: {
            en: "Xylem & Phloem Transport",
            ta: "சைலம் மற்றும் புளோயம் கடத்தல்",
          },
          summary: {
            en: "Xylem tubes carry water and minerals upward from the roots to leaves. Phloem tubes carry prepared food from the leaves to all parts of the plant.",
            ta: "சைலம் குழாய்கள் வேரிலிருந்து நீரையும் கனிமங்களையும் இலைகளுக்குக் கொண்டு செல்கின்றன. புளோயம் இலைகளில் தயாரான உணவைத் தாவரத்தின் எல்லாப் பகுதிகளுக்கும் கொண்டு செல்கிறது.",
          },
          analogy: {
            en: "Xylem is the water pipe going up to the roof tank; phloem is the tiffin carrier bringing cooked food from the kitchen to every room.",
            ta: "சைலம் என்பது நீரை மேல் தொட்டிக்கு கொண்டு செல்லும் குழாய்; புளோயம் என்பது உணவை எல்லா அறைகளுக்கும் கொண்டு செல்லும் சாப்பாட்டுப் பெட்டி.",
          },
          keyTerm: {
            en: "Xylem = water up; Phloem = food all around",
            ta: "சைலம் = நீர் மேலே; புளோயம் = உணவு எங்கும்",
          },
          prerequisiteIds: ["photosynthesis-process"],
        },
      ],
    },
    {
      id: "force-friction",
      order: 3,
      gradeLabel: "Class 8",
      estimatedMinutes: 6,
      title: {
        en: "Force, Friction & Simple Machines",
        ta: "விசை, உராய்வு மற்றும் எளிய எந்திரங்கள்",
      },
      shortDesc: {
        en: "Why moving objects slow down, how grip helps us walk, and how levers multiply effort.",
        ta: "நகரும் பொருட்கள் ஏன் நிற்கின்றன, உராய்வு எவ்வாறு நடக்க உதவுகிறது, நெம்புகோல் வேலையை எவ்வாறு எளிதாக்குகிறது.",
      },
      concepts: [
        {
          id: "force-effects",
          chapterId: "force-friction",
          title: {
            en: "Push, Pull & Effects of Force",
            ta: "தள்ளுதல், இழுத்தல் மற்றும் விசையின் விளைவுகள்",
          },
          summary: {
            en: "A force is a push or pull. It can start motion, stop a moving object, change direction, or change an object's shape.",
            ta: "விசை என்பது ஒரு தள்ளுதல் அல்லது இழுத்தல் ஆகும். இது ஒரு பொருளை நகர்த்தவும், நிறுத்தவும், திசையை மாற்றவும், வடிவத்தை மாற்றவும் முடியும்.",
          },
          analogy: {
            en: "Kicking a stationary football makes it roll, catching it stops it, and squeezing clay changes its shape.",
            ta: "நிற்கும் கால்பந்தை உதைத்தால் நகரும், பிடித்தால் நிற்கும், களிமண்ணை அழுத்தினால் வடிவம் மாறும்.",
          },
          keyTerm: {
            en: "Force — measured in Newtons (N)",
            ta: "விசை — நியூட்டன் (N) என்ற அலகால் அளக்கப்படுகிறது",
          },
          prerequisiteIds: [],
        },
        {
          id: "friction-basics",
          chapterId: "force-friction",
          title: {
            en: "Friction: Helpful Grip & Wear",
            ta: "உராய்வு: உதவும் பிடிப்பும் தேய்மானமும்",
          },
          summary: {
            en: "Friction always opposes motion between two touching surfaces. Rough surfaces create more friction, while oil or ball bearings reduce it.",
            ta: "இரண்டு மேற்பரப்புகள் உராயும்போது இயக்கத்தை எதிர்க்கும் விசையே உராய்வு. சொரசொரப்பான பரப்பில் உராய்வு அதிகம்; எண்ணெய் போட்டால் குறையும்.",
          },
          analogy: {
            en: "Shoe soles have grooves to give grip on muddy roads, while bicycle chains need oil so they move smoothly without heating up.",
            ta: "செருப்பு அடிப்பகுதி வழுக்காமல் இருக்க வரிவரியாக உள்ளது; சைக்கிள் சங்கிலி மென்மையாக ஓட எண்ணெய் போடுகிறோம்.",
          },
          keyTerm: {
            en: "Lubricant — oil or grease that reduces friction",
            ta: "உயவுப்பொருள் — உராய்வைக் குறைக்கும் எண்ணெய் அல்லது கிரீஸ்",
          },
          prerequisiteIds: ["force-effects"],
        },
        {
          id: "simple-machines",
          chapterId: "force-friction",
          title: {
            en: "Levers, Pulleys & Ramps",
            ta: "நெம்புகோல், கப்பி மற்றும் சாய்தளம்",
          },
          summary: {
            en: "Simple machines make work easier by changing the direction of force or letting us use a smaller push over a longer distance.",
            ta: "எளிய எந்திரங்கள் விசையின் திசையை மாற்றியோ, குறைந்த விசையால் அதிக சுமையைத் தூக்கியோ வேலையைச் சுலபமாக்குகின்றன.",
          },
          analogy: {
            en: "Drawing water with a well pulley, cutting cloth with scissors (lever), and rolling a drum up a wooden plank (ramp).",
            ta: "கிணற்றில் கப்பியால் நீர் இறைப்பது, கத்திரிக்கோல் (நெம்புகோல்), மற்றும் மரப்பலகை வழியே பீப்பாயை உருட்டுவது (சாய்தளம்).",
          },
          keyTerm: {
            en: "Fulcrum — fixed turning point of a lever",
            ta: "ஆதாரப்புள்ளி — நெம்புகோல் சுழலும் நிலையான புள்ளி",
          },
          prerequisiteIds: ["force-effects"],
        },
      ],
    },
    {
      id: "electricity-circuits",
      order: 4,
      gradeLabel: "Class 6–7",
      estimatedMinutes: 6,
      title: {
        en: "Electricity & Simple Circuits",
        ta: "மின்சாரம் மற்றும் எளிய மின்சுற்றுகள்",
      },
      shortDesc: {
        en: "How batteries push current through a closed loop and which materials conduct safely.",
        ta: "மின்கலம் எவ்வாறு மூடிய மின்சுற்றில் மின்னோட்டத்தைச் செலுத்துகிறது மற்றும் எந்தப் பொருட்கள் மின்சாரத்தைக் கடத்தும்.",
      },
      concepts: [
        {
          id: "closed-open-circuit",
          chapterId: "electricity-circuits",
          title: {
            en: "Closed vs. Open Circuits",
            ta: "மூடிய மற்றும் திறந்த மின்சுற்றுகள்",
          },
          summary: {
            en: "Electric current only flows through a complete, unbroken path called a closed circuit. A switch opens the path to turn the bulb off safely.",
            ta: "இடைவெளி இல்லாத முழுமையான பாதையான மூடிய மின்சுற்றில் மட்டுமே மின்னோட்டம் பாயும். சுவிட்ச் பாதையைத் திறந்து விளக்கை அணைக்கிறது.",
          },
          analogy: {
            en: "Like a footbridge across a canal: people can cross only when the bridge is down (closed path); raising it stops everyone (open path).",
            ta: "வாய்க்கால் பாலம் போல: பாலம் இணைக்கப்பட்டால் மட்டுமே கடக்க முடியும் (மூடிய சுற்று); திறந்தால் பாதை துண்டிக்கப்படும் (திறந்த சுற்று).",
          },
          keyTerm: {
            en: "Electric Cell — stores chemical energy and supplies voltage",
            ta: "மின்கலம் — வேதியியல் ஆற்றலை மின்சாரமாகத் தருகிறது",
          },
          prerequisiteIds: [],
        },
        {
          id: "conductors-insulators",
          chapterId: "electricity-circuits",
          title: {
            en: "Conductors & Insulators",
            ta: "மின்கடத்திகள் மற்றும் மின்னும் கடத்தாப்பொருட்கள்",
          },
          summary: {
            en: "Conductors like copper, iron, and salt water let electricity pass easily. Insulators like rubber, dry wood, and plastic block current and protect us.",
            ta: "செம்பு, இரும்பு, உப்புநீர் போன்ற மின்கடத்திகள் மின்சாரத்தை எளிதாகக் கடத்தும். ரப்பர், உலர் மரம், பிளாஸ்டிக் போன்ற கடத்தாப்பொருட்கள் மின்சாரத்தைத் தடுத்துப் பாதுகாக்கும்.",
          },
          analogy: {
            en: "Every home wire has copper inside to carry current and plastic coating outside so your hand stays safe.",
            ta: "வீட்டு மின் கம்பியின் உள்ளே மின்சாரத்தைக் கடத்தும் செம்பும், வெளியே கைக்குப் பாதுகாப்பு தரும் பிளாஸ்டிக் உறையும் உள்ளன.",
          },
          keyTerm: {
            en: "Conductor — allows current; Insulator — blocks current",
            ta: "கடத்தி = கடத்தும்; கடத்தாப்பொருள் = தடுக்கும்",
          },
          prerequisiteIds: ["closed-open-circuit"],
        },
        {
          id: "electrical-safety",
          chapterId: "electricity-circuits",
          title: {
            en: "Everyday Electrical Safety",
            ta: "அன்றாட மின்சாரப் பாதுகாப்பு",
          },
          summary: {
            en: "Never touch switches with wet hands because water with salts conducts electricity. Fuses and MCB switches cut off power if current gets dangerously high.",
            ta: "ஈரக் கைகளால் சுவிட்சைத் தொடக் கூடாது; உப்பு கலந்த நீர் மின்சாரத்தைக் கடத்தும். அதிக மின்னோட்டம் வந்தால் உருகு இழை (ஃபியூஸ்) மின்சாரத்தைத் துண்டிக்கும்.",
          },
          analogy: {
            en: "A fuse works like a watchman at the gate: if too much current tries to rush in and overheat the wires, it sacrifices itself to stop a fire.",
            ta: "ஃபியூஸ் ஒரு காவலாளி போல: அதிக மின்சாரம் நுழைந்து கம்பிகள் சூடாகாமல் தடுக்க அதுவே உருகி மின் இணைப்பைத் துண்டிக்கிறது.",
          },
          keyTerm: {
            en: "Fuse / MCB — safety device that breaks an overloaded circuit",
            ta: "ஃபியூஸ் — அதிக சுமையிலிருந்து வீட்டைக் காக்கும் பாதுகாப்புச் சாதனம்",
          },
          prerequisiteIds: ["conductors-insulators"],
        },
      ],
    },
  ],
  flashcards: [
    // Chapter 1: States of Matter & Water Cycle (8 cards)
    {
      id: "fc-m1",
      chapterId: "states-water-cycle",
      conceptId: "states-of-matter",
      front: { en: "Which state of matter keeps its own fixed shape?", ta: "எந்தப் பொருளின் நிலை தன் சொந்த வடிவத்தை மாற்றாமல் வைத்திருக்கும்?" },
      back: { en: "A solid — its particles are packed tightly together.", ta: "திடம் — அதன் துகள்கள் மிக நெருக்கமாக அமைந்துள்ளன." },
      example: { en: "A wooden desk, stone, or ice cube keeps its shape.", ta: "மர மேசை, கல், அல்லது பனிக்கட்டி." },
    },
    {
      id: "fc-m2",
      chapterId: "states-water-cycle",
      conceptId: "states-of-matter",
      front: { en: "Why does milk take the shape of the tumbler?", ta: "பால் ஏன் ஊற்றப்பட்ட குவளையின் வடிவத்தை எடுக்கிறது?" },
      back: { en: "Milk is a liquid; its particles can slide past each other.", ta: "பால் ஒரு திரவம்; அதன் துகள்கள் எளிதில் நகரும் தன்மை கொண்டவை." },
      example: { en: "The same 1 litre of water fits a round pot or a tall bottle.", ta: "ஒரே 1 லிட்டர் நீர் பானைக்கும் பாட்டிலுக்கும் ஏற்ப வடிவம் மாறும்." },
    },
    {
      id: "fc-m3",
      chapterId: "states-water-cycle",
      conceptId: "states-of-matter",
      front: { en: "How does a gas behave inside a closed room?", ta: "மூடிய அறைக்குள் வாயு எவ்வாறு பரவுகிறது?" },
      back: { en: "It spreads in every direction to fill the entire available space.", ta: "அது கிடைக்கும் இடம் முழுவதும் எல்லாத் திசைகளிலும் பரவுகிறது." },
      example: { en: "Smell of incense stick (agarbatti) reaches the whole room.", ta: "ஊதுபத்தியின் மணம் அறை முழுவதும் பரவுகிறது." },
    },
    {
      id: "fc-m4",
      chapterId: "states-water-cycle",
      conceptId: "evaporation-condensation",
      front: { en: "What is evaporation?", ta: "ஆவியாதல் என்றால் என்ன?" },
      back: { en: "The change from liquid water into water vapour (gas) when heated.", ta: "வெப்பத்தால் திரவ நீர் நீராவியாக (வாயுவாக) மாறுவது." },
      example: { en: "Puddles on the road disappear after the sun comes out.", ta: "வெயில் வந்தவுடன் சாலையில் உள்ள மழைநீர் மறைகிறது." },
    },
    {
      id: "fc-m5",
      chapterId: "states-water-cycle",
      conceptId: "evaporation-condensation",
      front: { en: "What is condensation?", ta: "குளிர்ந்து திரவமாதல் என்றால் என்ன?" },
      back: { en: "The change from water vapour (gas) back into liquid droplets when cooled.", ta: "நீராவி குளிர்ந்து மீண்டும் நீர்த்துளிகளாக (திரவமாக) மாறுவது." },
      example: { en: "Tiny water drops appear on the outside of a cold bottle.", ta: "குளிர்ந்த பாட்டிலின் வெளிப்புறத்தில் நீர்த்துளிகள் படிவது." },
    },
    {
      id: "fc-m6",
      chapterId: "states-water-cycle",
      conceptId: "evaporation-condensation",
      front: { en: "Which speeds up drying wet clothes faster: shade or sunny breeze?", ta: "ஈரத் துணி எங்கு விரைவில் காயும்: நிழலா அல்லது வெயிலும் காற்றுமா?" },
      back: { en: "Sunny breeze — both heat and moving air speed up evaporation.", ta: "வெயிலும் காற்றும் — வெப்பமும் காற்றோட்டமும் ஆவியாதலை வேகப்படுத்தும்." },
      example: { en: "Clothes dry slowly on a cool, still rainy day.", ta: "மழை நாளில் காற்றில்லாதபோது துணி மெதுவாகக் காயும்." },
    },
    {
      id: "fc-m7",
      chapterId: "states-water-cycle",
      conceptId: "water-cycle",
      front: { en: "What drives the whole Earth's water cycle?", ta: "பூமியின் நீர் சுழற்சியை இயக்கும் முக்கிய ஆற்றல் எது?" },
      back: { en: "Heat energy from the Sun.", ta: "சூரியனிடமிருந்து கிடைக்கும் வெப்ப ஆற்றல்." },
      example: { en: "Without sunlight, oceans would not evaporate enough to form rain clouds.", ta: "சூரிய ஒளி இல்லையெனில் கடல் நீர் ஆவியாகி மேகமாகாது." },
    },
    {
      id: "fc-m8",
      chapterId: "states-water-cycle",
      conceptId: "water-cycle",
      front: { en: "Name the three main steps of the water cycle in order.", ta: "நீர் சுழற்சியின் மூன்று முக்கியப் படிகளை வரிசையாகக் கூறுக." },
      back: { en: "Evaporation → Condensation (clouds) → Precipitation (rain).", ta: "ஆவியாதல் → குளிர்ந்து மேகமாதல் → மழைப்பொழிவு." },
      example: { en: "River water rises, forms dark clouds, and returns as rain.", ta: "ஆற்று நீர் மேலே சென்று மேகமாகி மழையாகத் திரும்புகிறது." },
    },

    // Chapter 2: Plants & Photosynthesis (8 cards)
    {
      id: "fc-p1",
      chapterId: "plants-photosynthesis",
      conceptId: "photosynthesis-process",
      front: { en: "What are the three main inputs a green leaf needs for photosynthesis?", ta: "ஒளிச்சேர்க்கைக்குப் பச்சை இலைக்குத் தேவையான மூன்று முக்கியப் பொருட்கள் எவை?" },
      back: { en: "Sunlight, water, and carbon dioxide gas.", ta: "சூரிய ஒளி, நீர் மற்றும் கார்பன் டை ஆக்சைடு வாயு." },
      example: { en: "Potted plants kept in a dark cupboard turn pale and weak.", ta: "இருட்டு அறையில் வைத்த செடி வெளிறிப் பலவீனமாகும்." },
    },
    {
      id: "fc-p2",
      chapterId: "plants-photosynthesis",
      conceptId: "photosynthesis-process",
      front: { en: "Why are most leaves green?", ta: "பெரும்பாலான இலைகள் ஏன் பச்சை நிறமாக உள்ளன?" },
      back: { en: "Because they contain chlorophyll, which traps sunlight energy.", ta: "அவற்றில் சூரிய ஒளியை ஈர்க்கும் பச்சையம் (Chlorophyll) உள்ளது." },
      example: { en: "Green stems of desert cactus also make food using chlorophyll.", ta: "கள்ளிச்செடியின் பச்சைத் தண்டும் பச்சையத்தால் உணவு தயாரிக்கும்." },
    },
    {
      id: "fc-p3",
      chapterId: "plants-photosynthesis",
      conceptId: "photosynthesis-process",
      front: { en: "Which useful gas do plants release during photosynthesis?", ta: "ஒளிச்சேர்க்கையின் போது தாவரங்கள் வெளியிடும் பயனுள்ள வாயு எது?" },
      back: { en: "Oxygen — the gas humans and animals need to breathe.", ta: "ஆக்ஸிஜன் — மனிதர்களும் விலங்குகளும் சுவாசிக்கத் தேவையான வாயு." },
      example: { en: "Sitting under a shady tree feels fresh and cool.", ta: "மர நிழலில் அமரும்போது காற்று புத்துணர்ச்சியாக இருக்கும்." },
    },
    {
      id: "fc-p4",
      chapterId: "plants-photosynthesis",
      conceptId: "stomata-gas-exchange",
      front: { en: "What are stomata and where are they mostly found?", ta: "இலைத்துளைகள் என்றால் என்ன? அவை பெரும்பாலும் எங்கு உள்ளன?" },
      back: { en: "Microscopic pores mostly on the underside of leaves for gas exchange.", ta: "இலைகளின் அடிப்பகுதியில் உள்ள காற்றுப் பரிமாற்றத்திற்கான மிகச்சிறிய துளைகள்." },
      example: { en: "They open in daylight to take in carbon dioxide.", ta: "பகல் நேரத்தில் கார்பன் டை ஆக்சைடை உள்ளே இழுக்கத் திறக்கின்றன." },
    },
    {
      id: "fc-p5",
      chapterId: "plants-photosynthesis",
      conceptId: "stomata-gas-exchange",
      front: { en: "What is transpiration in plants?", ta: "தாவரங்களில் நீராவிப்போக்கு என்றால் என்ன?" },
      back: { en: "Loss of extra water as vapour through the stomata of leaves.", ta: "இலைத்துளைகள் வழியாக அதிகப்படியான நீர் நீராவியாக வெளியேறுவது." },
      example: { en: "Tying a clear plastic bag over a green branch collects water drops inside.", ta: "பச்சைக் கிளையில் பிளாஸ்டிக் பை கட்டினால் உள்ளே நீர்த்துளிகள் சேரும்." },
    },
    {
      id: "fc-p6",
      chapterId: "plants-photosynthesis",
      conceptId: "xylem-phloem",
      front: { en: "What does xylem carry inside a plant?", ta: "தாவரத்தின் உள்ளே சைலம் எதைக் கடத்துகிறது?" },
      back: { en: "Water and dissolved minerals upward from the roots to the leaves.", ta: "வேரிலிருந்து நீரையும் கனிமங்களையும் மேலே இலைகளுக்குக் கடத்துகிறது." },
      example: { en: "White flowers placed in coloured water turn tinted along the stem.", ta: "நிறத் தண்ணீரில் வைத்த வெள்ளைப் பூவில் நிறம் மேலே ஏறும்." },
    },
    {
      id: "fc-p7",
      chapterId: "plants-photosynthesis",
      conceptId: "xylem-phloem",
      front: { en: "What is the job of phloem?", ta: "புளோயம் செய்யும் பணி என்ன?" },
      back: { en: "It carries prepared food (glucose) from leaves to roots, stems, and fruits.", ta: "இலைகளில் தயாரான உணவை வேர், தண்டு மற்றும் பழங்களுக்குக் கொண்டு செல்கிறது." },
      example: { en: "Mangoes become sweet because phloem transports sugar from leaves to the fruit.", ta: "இலைகளிலிருந்து சர்க்கரை வருவதால் மாம்பழம் இனிப்பாக மாறுகிறது." },
    },
    {
      id: "fc-p8",
      chapterId: "plants-photosynthesis",
      conceptId: "xylem-phloem",
      front: { en: "Easy memory trick: Xylem vs Phloem?", ta: "சுலப நினைவுக் குறிப்பு: சைலம் vs புளோயம்?" },
      back: { en: "Xylem carries water upward; Phloem carries food ('ph' sounds like 'f' for food).", ta: "சைலம் = நீர் மேலே; புளோயம் = உணவு எல்லாப் பகுதிகளுக்கும்." },
      example: { en: "Roots drink with xylem; fruits eat with phloem.", ta: "வேர் நீர் எடுப்பது சைலம்; பழம் உணவு பெறுவது புளோயம்." },
    },

    // Chapter 3: Force, Friction & Simple Machines (8 cards)
    {
      id: "fc-f1",
      chapterId: "force-friction",
      conceptId: "force-effects",
      front: { en: "What is a simple definition of force?", ta: "விசையின் எளிய வரையறை என்ன?" },
      back: { en: "A push or a pull acting on an object.", ta: "ஒரு பொருளின் மீது செலுத்தப்படும் தள்ளுதல் அல்லது இழுத்தல்." },
      example: { en: "Opening a door by pushing or lifting a bucket by pulling.", ta: "கதவைத் தள்ளித் திறப்பது அல்லது வாளியை இழுத்துத் தூக்குவது." },
    },
    {
      id: "fc-f2",
      chapterId: "force-friction",
      conceptId: "force-effects",
      front: { en: "List three things a force can change.", ta: "விசை மாற்றக்கூடிய மூன்று விஷயங்கள் எவை?" },
      back: { en: "Speed (start/stop), direction of motion, and shape of an object.", ta: "வேகம் (இயக்க/நிறுத்த), இயக்க திசை மற்றும் பொருளின் வடிவம்." },
      example: { en: "A cricket bat changes both speed and direction of the ball.", ta: "மட்டை பந்தின் வேகத்தையும் திசையையும் மாற்றுகிறது." },
    },
    {
      id: "fc-f3",
      chapterId: "force-friction",
      conceptId: "friction-basics",
      front: { en: "In which direction does friction always act?", ta: "உராய்வு விசை எப்போதும் எந்தத் திசையில் செயல்படும்?" },
      back: { en: "Opposite to the direction of motion.", ta: "இயங்கும் திசைக்கு எதிர் திசையில் செயல்படும்." },
      example: { en: "A rolling ball slows down on grass because grass pushes backward.", ta: "புல்லில் உருளும் பந்து எதிர்திசை உராய்வால் மெதுவாக நிற்கிறது." },
    },
    {
      id: "fc-f4",
      chapterId: "force-friction",
      conceptId: "friction-basics",
      front: { en: "Why is it hard to walk on a soapy or wet tile floor?", ta: "சோப்பு நீர் கொட்டிய தரையில் நடப்பது ஏன் கடினமாக உள்ளது?" },
      back: { en: "Water and soap reduce friction, so your feet slip easily.", ta: "நீரும் சோப்பும் உராய்வைக் குறைப்பதால் கால் எளிதில் வழுக்குகிறது." },
      example: { en: "Rough stone floors give stronger grip than smooth wet marble.", ta: "வழவழப்பான ஈரத் தரையை விடச் சொரசொரப்பான தரை நல்ல பிடிப்பு தரும்." },
    },
    {
      id: "fc-f5",
      chapterId: "force-friction",
      conceptId: "friction-basics",
      front: { en: "How do we reduce unwanted friction in machines?", ta: "எந்திரங்களில் தேவையற்ற உராய்வை எவ்வாறு குறைக்கிறோம்?" },
      back: { en: "By using lubricants (oil/grease), smooth surfaces, or ball bearings.", ta: "எண்ணெய்/கிரீஸ் (உயவுப்பொருள்), வழவழப்பான பரப்பு அல்லது பந்துத் தாங்கிகள் மூலம்." },
      example: { en: "A few drops of oil stop a creaking door hinge.", ta: "சில துளி எண்ணெய் விட்டால் கதவுக் கீல் சத்தம் நிற்கும்." },
    },
    {
      id: "fc-f6",
      chapterId: "force-friction",
      conceptId: "simple-machines",
      front: { en: "What is the fixed pivot point of a lever called?", ta: "நெம்புகோலின் நிலையான சுழல் புள்ளி எவ்வாறு அழைக்கப்படுகிறது?" },
      back: { en: "The fulcrum.", ta: "ஆதாரப்புள்ளி (Fulcrum)." },
      example: { en: "The middle screw of a pair of scissors is its fulcrum.", ta: "கத்திரிக்கோலின் நடுவில் உள்ள திருகு அதன் ஆதாரப்புள்ளி." },
    },
    {
      id: "fc-f7",
      chapterId: "force-friction",
      conceptId: "simple-machines",
      front: { en: "How does a fixed pulley help at a village well?", ta: "கிணற்றில் பொருத்தப்பட்ட கப்பி எவ்வாறு உதவுகிறது?" },
      back: { en: "It changes the direction of force so you pull downward instead of lifting straight up.", ta: "விசையின் திசையை மாற்றி, மேலே தூக்குவதற்குப் பதில் கீழே இழுக்க உதவுகிறது." },
      example: { en: "Using your own body weight makes drawing water more comfortable.", ta: "உடல் எடையைப் பயன்படுத்தி எளிதாகத் தண்ணீர் இறைக்கலாம்." },
    },
    {
      id: "fc-f8",
      chapterId: "force-friction",
      conceptId: "simple-machines",
      front: { en: "Why do workers use a wooden ramp to load heavy drums into a lorry?", ta: "கனமான பீப்பாயை லாரியில் ஏற்ற மரச் சாய்தளத்தை ஏன் பயன்படுத்துகிறார்கள்?" },
      back: { en: "A ramp (inclined plane) lets you use less force over a longer slope.", ta: "சாய்தளம் குறைந்த விசையால் நீண்ட தூரம் உருட்டி எளிதில் ஏற்ற உதவுகிறது." },
      example: { en: "Hospital wheelchair ramps work on the exact same principle.", ta: "மருத்துவமனை சக்கர நாற்காலிப் பாதையும் இதே தத்துவத்தில் இயங்குகிறது." },
    },

    // Chapter 4: Electricity & Simple Circuits (8 cards)
    {
      id: "fc-e1",
      chapterId: "electricity-circuits",
      conceptId: "closed-open-circuit",
      front: { en: "When does a bulb light up in a simple circuit?", ta: "எளிய மின்சுற்றில் விளக்கு எப்போது ஒளிரும்?" },
      back: { en: "Only when the circuit is closed (a complete, unbroken loop).", ta: "மின்சுற்று இடைவெளி இல்லாமல் மூடியிருக்கும்போது மட்டுமே." },
      example: { en: "Both ends of the battery must connect properly to the bulb.", ta: "மின்கலத்தின் இரு முனைகளும் விளக்குடன் முழுமையாக இணைய வேண்டும்." },
    },
    {
      id: "fc-e2",
      chapterId: "electricity-circuits",
      conceptId: "closed-open-circuit",
      front: { en: "What does a switch actually do?", ta: "மின் சுவிட்ச் உண்மையில் என்ன செய்கிறது?" },
      back: { en: "It breaks (opens) or completes (closes) the conducting path.", ta: "மின்னோட்டப் பாதையைத் துண்டிக்கவோ அல்லது இணைக்கவோ செய்கிறது." },
      example: { en: "Turning a switch OFF leaves a tiny air gap that stops current.", ta: "சுவிட்சை அணைக்கும்போது காற்று இடைவெளி ஏற்பட்டு மின்னோட்டம் நிற்கிறது." },
    },
    {
      id: "fc-e3",
      chapterId: "electricity-circuits",
      conceptId: "closed-open-circuit",
      front: { en: "How many terminals does a standard torch cell have?", ta: "சாதாரண டார்ச் மின்கலத்திற்கு எத்தனை முனைகள் உள்ளன?" },
      back: { en: "Two: a positive (+) metal cap and a negative (−) flat base.", ta: "இரண்டு: நேர் (+) உலோக மூடி மற்றும் எதிர் (−) தட்டையான அடிப்பகுதி." },
      example: { en: "Always match + and − marks when placing cells in a torch.", ta: "டார்ச்சில் மின்கலம் போடும்போது + மற்றும் − குறிகளைச் சரியாகப் பொருத்தவும்." },
    },
    {
      id: "fc-e4",
      chapterId: "electricity-circuits",
      conceptId: "conductors-insulators",
      front: { en: "Give three examples of good electrical conductors.", ta: "மூன்று நல்ல மின்கடத்திகளுக்கு எடுத்துக்காட்டு தருக." },
      back: { en: "Copper, iron (steel), and aluminium.", ta: "செம்பு, இரும்பு மற்றும் அலுமினியம்." },
      example: { en: "Most metals conduct electricity easily.", ta: "பெரும்பாலான உலோகங்கள் மின்சாரத்தை எளிதில் கடத்தும்." },
    },
    {
      id: "fc-e5",
      chapterId: "electricity-circuits",
      conceptId: "conductors-insulators",
      front: { en: "Give three examples of electrical insulators.", ta: "மூன்று மின் கடத்தாப்பொருட்களுக்கு எடுத்துக்காட்டு தருக." },
      back: { en: "Rubber, plastic, and dry wood.", ta: "ரப்பர், பிளாஸ்டிக் மற்றும் உலர் மரம்." },
      example: { en: "Electricians wear rubber gloves for safety.", ta: "மின் தொழிலாளர்கள் பாதுகாப்பிற்கு ரப்பர் கையுறை அணிவார்கள்." },
    },
    {
      id: "fc-e6",
      chapterId: "electricity-circuits",
      conceptId: "conductors-insulators",
      front: { en: "Why are wires covered with plastic coating?", ta: "மின் கம்பிகள் ஏன் பிளாஸ்டிக் உறையால் மூடப்பட்டுள்ளன?" },
      back: { en: "Plastic is an insulator that stops electricity from shocking us.", ta: "பிளாஸ்டிக் மின்சாரத்தைக் கடத்தாது என்பதால் மின் அதிர்ச்சியிலிருந்து நம்மைக் காக்கிறது." },
      example: { en: "Never use a wire if its plastic cover is peeled or damaged.", ta: "உறை கிழிந்த மின் கம்பியை எப்போதும் பயன்படுத்தக் கூடாது." },
    },
    {
      id: "fc-e7",
      chapterId: "electricity-circuits",
      conceptId: "electrical-safety",
      front: { en: "Why is it dangerous to touch electrical switches with wet hands?", ta: "ஈரக் கைகளால் மின் சுவிட்சைத் தொடுவது ஏன் ஆபத்தானது?" },
      back: { en: "Ordinary tap water has dissolved salts and conducts electricity into our body.", ta: "சாதாரண நீரில் உப்புகள் உள்ளதால் அது மின்சாரத்தை உடலுக்குள் கடத்தும்." },
      example: { en: "Always dry your hands after washing before switching on a fan.", ta: "கை கழுவிய பின் நன்கு துடைத்த பிறகே சுவிட்சைப் போட வேண்டும்." },
    },
    {
      id: "fc-e8",
      chapterId: "electricity-circuits",
      conceptId: "electrical-safety",
      front: { en: "How does a fuse or MCB protect a house?", ta: "ஃபியூஸ் அல்லது MCB வீட்டை எவ்வாறு பாதுகாக்கிறது?" },
      back: { en: "It automatically breaks the circuit if too much current flows.", ta: "அளவுக்கு அதிகமாக மின்சாரம் பாய்ந்தால் தானாகவே மின் இணைப்பைத் துண்டிக்கிறது." },
      example: { en: "This prevents hot wires from starting an electrical fire.", ta: "இதனால் கம்பிகள் சூடாகி தீ விபத்து ஏற்படுவது தடுக்கப்படுகிறது." },
    },
  ],
  questions: [
    // Chapter 1: States of Matter & Water Cycle (7 questions)
    {
      id: "q-m1",
      chapterId: "states-water-cycle",
      conceptId: "states-of-matter",
      difficulty: 1,
      question: {
        en: "Which state of matter has a fixed shape and fixed volume?",
        ta: "எந்தப் பொருளின் நிலை நிலையான வடிவமும் நிலையான கொள்ளளவும் கொண்டது?",
      },
      options: [
        { label: { en: "Solid", ta: "திடம்" } },
        {
          label: { en: "Liquid", ta: "திரவம்" },
          misconceptionHint: {
            en: "Liquids keep their volume, but they flow to take the container's shape.",
            ta: "திரவம் கொள்ளளவை மாற்றாது, ஆனால் பாத்திரத்திற்கு ஏற்ப வடிவம் மாறும்.",
          },
        },
        {
          label: { en: "Gas", ta: "வாயு" },
          misconceptionHint: {
            en: "Gases change both shape and volume to fill the whole space.",
            ta: "வாயு கிடைக்கும் இடம் முழுவதும் பரவி வடிவமும் அளவும் மாறும்.",
          },
        },
        {
          label: { en: "Steam", ta: "நீராவி" },
          misconceptionHint: {
            en: "Steam is water in the gas state, so it spreads freely.",
            ta: "நீராவி என்பது வாயு நிலையில் உள்ள நீர்; அதற்கு நிலையான வடிவம் இல்லை.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "Solids keep both shape and volume because their tiny particles stay tightly packed.",
        ta: "திடப்பொருட்களின் துகள்கள் நெருக்கமாக உள்ளதால் வடிவமும் கொள்ளளவும் மாறாது.",
      },
    },
    {
      id: "q-m2",
      chapterId: "states-water-cycle",
      conceptId: "states-of-matter",
      difficulty: 2,
      question: {
        en: "When perfume or incense smell spreads across a room, which state of matter is carrying the smell?",
        ta: "ஊதுபத்தியின் மணம் அறை முழுவதும் பரவும்போது அது எந்த நிலையில் உள்ளது?",
      },
      options: [
        {
          label: { en: "Solid", ta: "திடம்" },
          misconceptionHint: {
            en: "The stick is solid, but the scent spreading through air is made of gas particles.",
            ta: "குச்சி திடம்; ஆனால் காற்றில் பரவும் மணம் வாயுத் துகள்களால் ஆனது.",
          },
        },
        {
          label: { en: "Liquid", ta: "திரவம்" },
          misconceptionHint: {
            en: "Liquids stay at the bottom of a vessel instead of floating across the room.",
            ta: "திரவம் பாத்திரத்தின் அடியில் தங்கும்; அறை முழுவதும் பறந்து பரவாது.",
          },
        },
        { label: { en: "Gas", ta: "வாயு" } },
        {
          label: { en: "Ice", ta: "பனிக்கட்டி" },
          misconceptionHint: {
            en: "Ice is frozen solid water and cannot travel through air.",
            ta: "பனிக்கட்டி திட நிலை; அது காற்றில் பரவாது.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "Gas particles move freely in all directions, so smells spread quickly across an entire room.",
        ta: "வாயுத் துகள்கள் எல்லாத் திசைகளிலும் சுதந்திரமாக நகர்வதால் மணம் விரைவில் பரவுகிறது.",
      },
    },
    {
      id: "q-m3",
      chapterId: "states-water-cycle",
      conceptId: "evaporation-condensation",
      difficulty: 1,
      question: {
        en: "Water droplets seen outside a cold steel water bottle are formed by:",
        ta: "குளிர்ந்த தண்ணீர் பாட்டிலின் வெளிப்புறத்தில் தோன்றும் நீர்த்துளிகள் எதனால் உருவாகின்றன?",
      },
      options: [
        {
          label: { en: "Evaporation of bottle water", ta: "பாட்டில் நீர் ஆவியாதல்" },
          misconceptionHint: {
            en: "Water cannot leak through solid steel. The drops come from air outside cooling down.",
            ta: "திட உலோகத்தைத் தாண்டி நீர் வராது. வெளிக்காற்றில் உள்ள நீராவி குளிர்வதாலேயே துளிகள் உருவாகின்றன.",
          },
        },
        { label: { en: "Condensation of water vapour in air", ta: "காற்றிலுள்ள நீராவி குளிர்ந்து திரவமாதல்" } },
        {
          label: { en: "Melting of the bottle", ta: "பாட்டில் உருகுதல்" },
          misconceptionHint: {
            en: "Steel melts only at very high temperatures, not in a cool room.",
            ta: "எஃகு மிக அதிக வெப்பத்தில் மட்டுமே உருகும்.",
          },
        },
        {
          label: { en: "Freezing of air", ta: "காற்று உறைதல்" },
          misconceptionHint: {
            en: "Air itself stays gas; only water vapour in the air cools into liquid drops.",
            ta: "காற்று உறையாது; காற்றிலுள்ள நீராவி மட்டுமே நீர்த்துளியாகிறது.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Invisible water vapour in warm room air cools when touching the cold bottle and turns into liquid drops.",
        ta: "காற்றிலுள்ள நீராவி குளிர்ந்த பாட்டிலில் படும்போது குளிர்ந்து நீர்த்துளிகளாக மாறுகிறது.",
      },
    },
    {
      id: "q-m4",
      chapterId: "states-water-cycle",
      conceptId: "evaporation-condensation",
      difficulty: 2,
      question: {
        en: "Which condition makes wet clothes dry the FASTEST?",
        ta: "எந்த நிலையில் ஈரத் துணிகள் மிக வேகமாகக் காயும்?",
      },
      options: [
        {
          label: { en: "Cold, still, rainy day", ta: "குளிர்ந்த, காற்றில்லாத மழை நாள்" },
          misconceptionHint: {
            en: "Moist, cool air slows evaporation down.",
            ta: "ஈரமான குளிர் காற்றில் ஆவியாதல் மிக மெதுவாக நடக்கும்.",
          },
        },
        {
          label: { en: "Folded inside a dark cupboard", ta: "இருட்டு அலமாரியில் மடித்து வைத்தல்" },
          misconceptionHint: {
            en: "Folding traps water inside with no sunlight or airflow.",
            ta: "மடித்து வைத்தால் வெயிலும் காற்றும் படாததால் காயாது.",
          },
        },
        { label: { en: "Spread out in warm sunlight and breeze", ta: "வெயிலும் காற்றும் உள்ள இடத்தில் விரித்துப் போடுதல்" } },
        {
          label: { en: "Bunched up in the shade", ta: "நிழலில் சுருட்டி வைத்தல்" },
          misconceptionHint: {
            en: "Less exposed surface area slows evaporation.",
            ta: "பரப்பளவு குறையும்போது ஆவியாதல் மெதுவாகும்.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "Larger exposed surface area, heat from the Sun, and moving air all speed up evaporation.",
        ta: "அதிகப் பரப்பளவு, சூரிய வெப்பம் மற்றும் காற்று ஆகியவை ஆவியாதலை வேகப்படுத்துகின்றன.",
      },
    },
    {
      id: "q-m5",
      chapterId: "states-water-cycle",
      conceptId: "water-cycle",
      difficulty: 1,
      question: {
        en: "What is the main source of energy that starts the water cycle?",
        ta: "நீர் சுழற்சியைத் தொடங்கும் முக்கிய ஆற்றல் மூலம் எது?",
      },
      options: [
        {
          label: { en: "The Moon", ta: "நிலவு" },
          misconceptionHint: {
            en: "The Moon causes ocean tides, not evaporation into clouds.",
            ta: "நிலவு கடல் அலைகளைக் கட்டுப்படுத்தும்; ஆவியாதலுக்குக் காரணம் அல்ல.",
          },
        },
        { label: { en: "The Sun", ta: "சூரியன்" } },
        {
          label: { en: "Tree roots", ta: "மர வேர்கள்" },
          misconceptionHint: {
            en: "Trees help hold water and release vapour, but the Sun heats the whole ocean.",
            ta: "மரங்கள் உதவுகின்றன; ஆனால் பெருமளவு நீரை ஆவியாக்குவது சூரிய வெப்பமே.",
          },
        },
        {
          label: { en: "Streetlights", ta: "தெருவிளக்குகள்" },
          misconceptionHint: {
            en: "Artificial lights give very tiny heat compared to the Sun.",
            ta: "தெருவிளக்கு வெப்பம் சூரியனுடன் ஒப்பிட மிகக் குறைவு.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Solar heat evaporates huge amounts of water from seas, rivers, and soil to start the cycle.",
        ta: "சூரிய வெப்பம் கடல், ஆறு, மண்ணிலிருந்து நீரை ஆவியாக்கி நீர் சுழற்சியைத் தொடங்குகிறது.",
      },
    },
    {
      id: "q-m6",
      chapterId: "states-water-cycle",
      conceptId: "water-cycle",
      difficulty: 2,
      question: {
        en: "How are clouds formed high in the sky?",
        ta: "வானில் உயரத்தில் மேகங்கள் எவ்வாறு உருவாகின்றன?",
      },
      options: [
        {
          label: { en: "Dust freezes into rock", ta: "தூசி பாறையாக உறைவது" },
          misconceptionHint: {
            en: "Clouds are made of tiny water droplets, not solid rocks.",
            ta: "மேகங்கள் மிகச்சிறிய நீர்த்துளிகளால் ஆனவை; பாறைகள் அல்ல.",
          },
        },
        {
          label: { en: "Water vapour warms up higher", ta: "நீராவி மேலும் சூடாவது" },
          misconceptionHint: {
            en: "High in the sky, air is cooler, which causes condensation.",
            ta: "வானத்தில் மேலே செல்லச் செல்லக் காற்று குளிரும்; சூடாகாது.",
          },
        },
        { label: { en: "Rising water vapour cools and condenses into tiny drops", ta: "மேலே செல்லும் நீராவி குளிர்ந்து சிறிய நீர்த்துளிகளாகிறது" } },
        {
          label: { en: "Smoke from fires stays forever", ta: "நெருப்புப் புகை நிரந்தரமாகத் தங்குவது" },
          misconceptionHint: {
            en: "Rain clouds come from cooled water vapour, not smoke.",
            ta: "மழை மேகங்கள் நீராவியிலிருந்து உருவாகின்றன; புகையிலிருந்து அல்ல.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "As warm water vapour rises into cooler upper air, it condenses around dust specks to form clouds.",
        ta: "வெப்பமான நீராவி உயரமான குளிர் காற்றில் குளிர்ந்து நீர்த்துளிகளாகி மேகங்களை உருவாக்குகிறது.",
      },
    },
    {
      id: "q-m7",
      chapterId: "states-water-cycle",
      conceptId: "water-cycle",
      difficulty: 3,
      question: {
        en: "Which term describes rain, hail, or snow falling back to Earth from clouds?",
        ta: "மேகங்களிலிருந்து மழை, ஆலங்கட்டி அல்லது பனி பூமிக்கு விழுவதை எவ்வாறு அழைக்கிறோம்?",
      },
      options: [
        { label: { en: "Precipitation", ta: "மழைப்பொழிவு (Precipitation)" } },
        {
          label: { en: "Evaporation", ta: "ஆவியாதல்" },
          misconceptionHint: {
            en: "Evaporation moves water upward as gas, not downward as rain.",
            ta: "ஆவியாதல் என்பது நீர் வாயுவாக மேலே செல்வது; கீழே விழுவது அல்ல.",
          },
        },
        {
          label: { en: "Melting", ta: "உருகுதல்" },
          misconceptionHint: {
            en: "Melting turns solid ice into liquid water.",
            ta: "உருகுதல் என்பது பனிக்கட்டி நீராக மாறுவது மட்டுமே.",
          },
        },
        {
          label: { en: "Filtration", ta: "வடிகட்டுதல்" },
          misconceptionHint: {
            en: "Filtration separates dirt from water using a cloth or filter.",
            ta: "வடிகட்டுதல் என்பது நீரிலிருந்து அழுக்கைப் பிரிப்பதாகும்.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "When droplets inside clouds grow too heavy to float, they fall back to Earth as precipitation.",
        ta: "மேகத் துளிகள் கனமாகும்போது அவை மழைப்பொழிவாகப் பூமியில் விழுகின்றன.",
      },
    },

    // Chapter 2: Plants & Photosynthesis (7 questions)
    {
      id: "q-p1",
      chapterId: "plants-photosynthesis",
      conceptId: "photosynthesis-process",
      difficulty: 1,
      question: {
        en: "Which gas do green plants TAKE IN to prepare their food?",
        ta: "பச்சைத் தாவரங்கள் உணவு தயாரிக்க எந்த வாயுவை உள்ளே எடுத்துக்கொள்கின்றன?",
      },
      options: [
        {
          label: { en: "Oxygen", ta: "ஆக்ஸிஜன்" },
          misconceptionHint: {
            en: "Plants release oxygen during photosynthesis; they take in carbon dioxide.",
            ta: "ஒளிச்சேர்க்கையில் தாவரங்கள் ஆக்ஸிஜனை வெளியிடும்; கார்பன் டை ஆக்சைடை உள்ளே எடுக்கும்.",
          },
        },
        { label: { en: "Carbon dioxide", ta: "கார்பன் டை ஆக்சைடு" } },
        {
          label: { en: "Nitrogen gas only", ta: "நைட்ரஜன் வாயு மட்டுமே" },
          misconceptionHint: {
            en: "Plants cannot directly turn air nitrogen into glucose during photosynthesis.",
            ta: "காற்று நைட்ரஜனை நேரடியாக ஒளிச்சேர்க்கையில் பயன்படுத்த முடியாது.",
          },
        },
        {
          label: { en: "Smoke", ta: "புகை" },
          misconceptionHint: {
            en: "Heavy smoke blocks sunlight and harms leaves.",
            ta: "புகை சூரிய ஒளியை மறைத்து இலைகளுக்குத் தீங்கு விளைவிக்கும்.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Leaves combine carbon dioxide from air with water from roots using sunlight to make food.",
        ta: "காற்றிலுள்ள கார்பன் டை ஆக்சைடும் வேரின் நீரும் சூரிய ஒளியால் உணவாக மாறுகின்றன.",
      },
    },
    {
      id: "q-p2",
      chapterId: "plants-photosynthesis",
      conceptId: "photosynthesis-process",
      difficulty: 1,
      question: {
        en: "Which green pigment inside leaves captures sunlight?",
        ta: "இலைகளில் சூரிய ஒளியை ஈர்க்கும் பச்சை நிறமி எது?",
      },
      options: [
        { label: { en: "Chlorophyll", ta: "பச்சையம் (Chlorophyll)" } },
        {
          label: { en: "Haemoglobin", ta: "ஹீமோகுளோபின்" },
          misconceptionHint: {
            en: "Haemoglobin is the red pigment in human blood that carries oxygen.",
            ta: "ஹீமோகுளோபின் மனித இரத்தத்தில் உள்ள சிவப்பு நிறமி.",
          },
        },
        {
          label: { en: "Calcium", ta: "கால்சியம்" },
          misconceptionHint: {
            en: "Calcium helps strengthen bones and teeth.",
            ta: "கால்சியம் எலும்புகளையும் பற்களையும் வலுப்படுத்தும் கனிமம்.",
          },
        },
        {
          label: { en: "Starch", ta: "மாவுச்சத்து" },
          misconceptionHint: {
            en: "Starch is the stored food produced *after* photosynthesis.",
            ta: "மாவுச்சத்து என்பது ஒளிச்சேர்க்கைக்குப் பின் சேமிக்கப்படும் உணவு.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "Chlorophyll absorbs light energy from the Sun and gives leaves their green colour.",
        ta: "பச்சையம் சூரிய ஒளியை உறிஞ்சி இலைகளுக்குப் பச்சை நிறத்தைத் தருகிறது.",
      },
    },
    {
      id: "q-p3",
      chapterId: "plants-photosynthesis",
      conceptId: "photosynthesis-process",
      difficulty: 2,
      question: {
        en: "If a healthy green plant is kept in total darkness for 3 days, what happens to its food-making?",
        ta: "ஆரோக்கியமான செடியை 3 நாட்கள் முழு இருட்டில் வைத்தால் உணவு தயாரிப்பு என்ன ஆகும்?",
      },
      options: [
        {
          label: { en: "It doubles in speed", ta: "இரட்டிப்பு வேகத்தில் நடக்கும்" },
          misconceptionHint: {
            en: "Photosynthesis cannot run without light energy.",
            ta: "சூரிய ஒளி இல்லாமல் ஒளிச்சேர்க்கை நடக்க முடியாது.",
          },
        },
        { label: { en: "Photosynthesis stops until light returns", ta: "ஒளி கிடைக்கும் வரை ஒளிச்சேர்க்கை நின்றுவிடும்" } },
        {
          label: { en: "Roots make sunlight", ta: "வேர்கள் ஒளியை உருவாக்கும்" },
          misconceptionHint: {
            en: "Roots absorb water and minerals; they do not generate light.",
            ta: "வேர்கள் நீரை மட்டுமே உறிஞ்சும்; ஒளியை உருவாக்காது.",
          },
        },
        {
          label: { en: "Leaves turn into flowers", ta: "இலைகள் பூக்களாக மாறும்" },
          misconceptionHint: {
            en: "Lack of light weakens leaves instead of making flowers.",
            ta: "இருட்டு செடியைப் பலவீனமாக்கும்; பூக்கள் உருவாகாது.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Sunlight is the energy source for photosynthesis, so green leaves pause making new food in complete darkness.",
        ta: "சூரிய ஒளியே முக்கிய ஆற்றல் என்பதால் முழு இருட்டில் புதிய உணவு தயாரிப்பு நிற்கிறது.",
      },
    },
    {
      id: "q-p4",
      chapterId: "plants-photosynthesis",
      conceptId: "stomata-gas-exchange",
      difficulty: 1,
      question: {
        en: "Through which tiny openings on leaves do gases enter and exit?",
        ta: "இலைகளில் வாயுக்கள் உள்ளேயும் வெளியேயும் செல்லும் மிகச்சிறிய துளைகள் எவை?",
      },
      options: [
        { label: { en: "Stomata", ta: "இலைத்துளைகள் (Stomata)" } },
        {
          label: { en: "Petals", ta: "பூ இதழ்கள்" },
          misconceptionHint: {
            en: "Petals attract insects for pollination; leaves use stomata for gases.",
            ta: "பூ இதழ்கள் பூச்சிகளை ஈர்க்க உதவும்; வாயுப் பரிமாற்றம் இலைத்துளைகளில் நடக்கும்.",
          },
        },
        {
          label: { en: "Seeds", ta: "விதைகள்" },
          misconceptionHint: {
            en: "Seeds grow into new plants, not leaf gas vents.",
            ta: "விதைகள் புதிய செடியை உருவாக்கும்.",
          },
        },
        {
          label: { en: "Bark", ta: "மரப்பட்டை" },
          misconceptionHint: {
            en: "Thick bark protects the woody trunk.",
            ta: "மரப்பட்டை மரத்தின் தண்டைப் பாதுகாக்கிறது.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "Stomata open and close to exchange carbon dioxide, oxygen, and water vapour.",
        ta: "இலைத்துளைகள் திறந்து மூடி வாயுப் பரிமாற்றத்தையும் நீராவிப்போக்கையும் செய்கின்றன.",
      },
    },
    {
      id: "q-p5",
      chapterId: "plants-photosynthesis",
      conceptId: "stomata-gas-exchange",
      difficulty: 2,
      question: {
        en: "Water drops collect inside a clear plastic bag tied around a leafy branch in sunlight. Why?",
        ta: "வெயிலில் உள்ள இலைக் கிளையில் பிளாஸ்டிக் பை கட்டினால் உள்ளே நீர்த்துளிகள் சேர்வது ஏன்?",
      },
      options: [
        {
          label: { en: "Rain entered the sealed bag", ta: "மழை பைக்குள் புகுந்தது" },
          misconceptionHint: {
            en: "The bag is sealed shut; the water came from inside the leaves.",
            ta: "பை மூடப்பட்டுள்ளது; அந்த நீர் இலையிலிருந்து வெளிவந்ததாகும்.",
          },
        },
        { label: { en: "Transpiration released water vapour through stomata", ta: "இலைத்துளை வழியாக நீராவிப்போக்கு நடந்தது" } },
        {
          label: { en: "Sunlight melted the plastic", ta: "வெயில் பிளாஸ்டிக்கை உருக்கியது" },
          misconceptionHint: {
            en: "Melted plastic wouldn't turn into clear water droplets.",
            ta: "உருகிய பிளாஸ்டிக் நீர்த்துளிகளாக மாறாது.",
          },
        },
        {
          label: { en: "Soil jumped up into the bag", ta: "மண் பைக்குள் வந்தது" },
          misconceptionHint: {
            en: "Only invisible water vapour leaves the leaf pores.",
            ta: "இலைத்துளை வழியே நீராவி மட்டுமே வெளியேறும்.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Leaves release extra water vapour by transpiration, which condenses into drops on the inside of the bag.",
        ta: "இலைகள் வெளியேற்றிய நீராவி பையின் உட்புறத்தில் குளிர்ந்து நீர்த்துளிகளாக மாறுகிறது.",
      },
    },
    {
      id: "q-p6",
      chapterId: "plants-photosynthesis",
      conceptId: "xylem-phloem",
      difficulty: 1,
      question: {
        en: "Which tissue carries water and minerals upward from the roots to the leaves?",
        ta: "வேரிலிருந்து நீரையும் கனிமங்களையும் இலைகளுக்குக் கொண்டு செல்லும் திசு எது?",
      },
      options: [
        { label: { en: "Xylem", ta: "சைலம் (Xylem)" } },
        {
          label: { en: "Phloem", ta: "புளோயம் (Phloem)" },
          misconceptionHint: {
            en: "Phloem carries cooked food from leaves to the rest of the plant, not water from roots.",
            ta: "புளோயம் தயாரான உணவைத்தான் கடத்தும்; வேரிலிருந்து நீரைக் கொண்டு செல்வது சைலம்.",
          },
        },
        {
          label: { en: "Root hair only", ta: "வேர்தூவி மட்டுமே" },
          misconceptionHint: {
            en: "Root hairs absorb water from soil, then xylem pipes move it upward.",
            ta: "வேர்தூவி மண்ணிலிருந்து நீரை உறிஞ்சும்; அதை மேலே கொண்டு செல்வது சைலம்.",
          },
        },
        {
          label: { en: "Flower pollen", ta: "மகரந்தத் தூள்" },
          misconceptionHint: {
            en: "Pollen helps reproduction, not water transport.",
            ta: "மகரந்தம் இனப்பெருக்கத்திற்கு உதவுகிறது.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "Xylem acts like narrow water pipes running from the roots up the stem into every leaf.",
        ta: "சைலம் வேரிலிருந்து தண்டு வழியே இலை வரை செல்லும் நீர் குழாயாகச் செயல்படுகிறது.",
      },
    },
    {
      id: "q-p7",
      chapterId: "plants-photosynthesis",
      conceptId: "xylem-phloem",
      difficulty: 3,
      question: {
        en: "Why does a mango fruit growing on a branch become sweet even though fruits don't make much food themselves?",
        ta: "பழங்கள் தானாக உணவு தயாரிக்காத போதும் மாம்பழம் ஏன் இனிப்பாக மாறுகிறது?",
      },
      options: [
        {
          label: { en: "Sugar comes directly from rainwater", ta: "மழைநீரிலிருந்து நேரடியாகச் சர்க்கரை வருகிறது" },
          misconceptionHint: {
            en: "Rainwater is not sweet; sugar is made inside the green leaves.",
            ta: "மழைநீர் இனிப்பானது அல்ல; சர்க்கரை பச்சை இலைகளில்தான் உருவாகிறது.",
          },
        },
        {
          label: { en: "Xylem pumps sugar upward from stones", ta: "சைலம் கல்லிலிருந்து சர்க்கரையைப் பம்பு செய்கிறது" },
          misconceptionHint: {
            en: "Xylem carries water and minerals, not prepared sugar.",
            ta: "சைலம் நீரையும் கனிமங்களையுமே கடத்தும்.",
          },
        },
        { label: { en: "Phloem transports prepared food from the leaves to the fruit", ta: "புளோயம் இலைகளில் தயாரான உணவைப் பழத்திற்குக் கொண்டு செல்கிறது" } },
        {
          label: { en: "Air turns mango skin into sugar", ta: "காற்று தோலைச் சர்க்கரையாக மாற்றுகிறது" },
          misconceptionHint: {
            en: "Sunlight + leaves produce glucose, then phloem moves it inside.",
            ta: "இலைகளில் உருவாகும் உணவை புளோயம் பழத்திற்கு அனுப்புகிறது.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "Phloem distributes the glucose produced by leaves to fruits, stems, flowers, and roots.",
        ta: "புளோயம் இலைகளில் தயாரான உணவைப் பழங்கள், தண்டு, வேர் ஆகியவற்றிற்குக் கடத்துகிறது.",
      },
    },

    // Chapter 3: Force, Friction & Simple Machines (7 questions)
    {
      id: "q-f1",
      chapterId: "force-friction",
      conceptId: "force-effects",
      difficulty: 1,
      question: {
        en: "Which of these is an example of force changing the SHAPE of an object?",
        ta: "கீழ்க்கண்டவற்றுள் விசை ஒரு பொருளின் வடிவத்தை மாற்றுவதற்கு எடுத்துக்காட்டு எது?",
      },
      options: [
        {
          label: { en: "A car driving at steady speed", ta: "கார் ஒரே வேகத்தில் செல்வது" },
          misconceptionHint: {
            en: "Steady motion does not change the car's shape.",
            ta: "ஒரே வேகத்தில் செல்வதால் காரின் வடிவம் மாறாது.",
          },
        },
        { label: { en: "Rolling wheat dough into a flat chapati", ta: "கோதுமை மாவைச் சப்பாத்தியாக உருட்டுவது" } },
        {
          label: { en: "A book sitting on a table", ta: "மேசையில் இருக்கும் புத்தகம்" },
          misconceptionHint: {
            en: "A resting book keeps the same shape.",
            ta: "ஓய்வில் உள்ள புத்தகத்தின் வடிவம் மாறாது.",
          },
        },
        {
          label: { en: "Ice cooling a glass", ta: "பனிக்கட்டி குவளையைக் குளிர்ப்பது" },
          misconceptionHint: {
            en: "Cooling transfers heat, not a mechanical push changing shape.",
            ta: "இது வெப்ப மாற்றம்; வடிவம் மாற்றும் விசை அல்ல.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Pressing dough with a rolling pin applies a push force that changes its shape.",
        ta: "உருட்டும் குச்சியால் அழுத்தும்போது தள்ளும் விசை மாவின் வடிவத்தை மாற்றுகிறது.",
      },
    },
    {
      id: "q-f2",
      chapterId: "force-friction",
      conceptId: "force-effects",
      difficulty: 2,
      question: {
        en: "What is the standard SI unit used to measure force?",
        ta: "விசையை அளக்கப் பயன்படுத்தப்படும் SI அலகு எது?",
      },
      options: [
        {
          label: { en: "Litre", ta: "லிட்டர்" },
          misconceptionHint: {
            en: "Litre measures liquid volume, not force.",
            ta: "லிட்டர் திரவக் கொள்ளளவை அளக்கும் அலகு.",
          },
        },
        {
          label: { en: "Celsius", ta: "செல்சியஸ்" },
          misconceptionHint: {
            en: "Celsius measures temperature.",
            ta: "செல்சியஸ் வெப்பநிலையை அளக்கும் அலகு.",
          },
        },
        { label: { en: "Newton (N)", ta: "நியூட்டன் (N)" } },
        {
          label: { en: "Metre", ta: "மீட்டர்" },
          misconceptionHint: {
            en: "Metre measures distance or length.",
            ta: "மீட்டர் நீளத்தை அல்லது தூரத்தை அளக்கும்.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "Force is measured in Newtons (N), named after Sir Isaac Newton.",
        ta: "விசை சர் ஐசக் நியூட்டன் பெயரால் நியூட்டன் (N) என்று அளக்கப்படுகிறது.",
      },
    },
    {
      id: "q-f3",
      chapterId: "force-friction",
      conceptId: "friction-basics",
      difficulty: 1,
      question: {
        en: "Why does a bicycle slow down and stop when you stop pedalling on a flat road?",
        ta: "சமதளச் சாலையில் பெடல் மிதிப்பதை நிறுத்தினால் சைக்கிள் ஏன் மெதுவாக நிற்கிறது?",
      },
      options: [
        { label: { en: "Friction opposes the bicycle's motion", ta: "உராய்வு சைக்கிளின் இயக்கத்தை எதிர்க்கிறது" } },
        {
          label: { en: "The Sun pulls the wheel backward", ta: "சூரியன் சக்கரத்தைப் பின்னுக்கு இழுக்கிறது" },
          misconceptionHint: {
            en: "The slowdown happens from tyre-road contact friction and air resistance.",
            ta: "டயருக்கும் சாலைக்கும் இடையிலான உராய்வே சைக்கிளை நிறுத்துகிறது.",
          },
        },
        {
          label: { en: "Rubber turns into iron", ta: "ரப்பர் இரும்பாக மாறுகிறது" },
          misconceptionHint: {
            en: "The tyre material does not change.",
            ta: "டயரின் பொருள் மாறாது.",
          },
        },
        {
          label: { en: "Tyres run out of electricity", ta: "டயரில் மின்சாரம் தீர்ந்துவிட்டது" },
          misconceptionHint: {
            en: "A regular pedal bicycle does not use electricity to roll.",
            ta: "சாதாரண சைக்கிளுக்கு மின்சாரம் தேவையில்லை.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "Friction between the tyres and the road (plus air drag) always pushes opposite to the direction of travel.",
        ta: "டயருக்கும் சாலைக்கும் இடையிலான உராய்வு எப்போதும் இயக்கத்திற்கு எதிராகச் செயல்பட்டு நிறுத்துகிறது.",
      },
    },
    {
      id: "q-f4",
      chapterId: "force-friction",
      conceptId: "friction-basics",
      difficulty: 2,
      question: {
        en: "Why do mechanics put grease or oil inside a bicycle wheel hub?",
        ta: "சைக்கிள் சக்கரத்தின் நடுப்பகுதியில் மெக்கானிக் ஏன் எண்ணெய் அல்லது கிரீஸ் போடுகிறார்?",
      },
      options: [
        {
          label: { en: "To make friction much higher", ta: "உராய்வை மேலும் அதிகரிக்க" },
          misconceptionHint: {
            en: "Oil makes surfaces slippery, so friction goes DOWN, not up.",
            ta: "எண்ணெய் பரப்பை வழவழப்பாக்கும்; இதனால் உராய்வு குறையும்.",
          },
        },
        { label: { en: "To reduce friction so parts spin smoothly with less wear", ta: "உராய்வைக் குறைத்து பாகங்கள் தேயாமல் மென்மையாகச் சுழல" } },
        {
          label: { en: "To make the wheel heavier", ta: "சக்கரத்தைக் கனமாக்க" },
          misconceptionHint: {
            en: "A heavier wheel is harder to pedal; lubrication reduces resistance.",
            ta: "கனம் அதிகமானால் ஓட்டுவது கடினமாகும்; எண்ணெய் உராய்வைக் குறைக்கிறது.",
          },
        },
        {
          label: { en: "To glue the chain stuck", ta: "சங்கிலியை ஒட்டி நிறுத்த" },
          misconceptionHint: {
            en: "Grease lets moving metal parts glide freely.",
            ta: "கிரீஸ் உலோகப் பாகங்களைத் தடையின்றி நகர உதவுகிறது.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Lubricants form a thin slippery layer between metal surfaces, lowering friction, heat, and wear.",
        ta: "உயவுப்பொருள் உலோகங்களுக்கு இடையே மெல்லிய படலமாக நின்று உராய்வையும் தேய்மானத்தையும் குறைக்கிறது.",
      },
    },
    {
      id: "q-f5",
      chapterId: "force-friction",
      conceptId: "friction-basics",
      difficulty: 2,
      question: {
        en: "Which everyday task would become IMPOSSIBLE without friction?",
        ta: "உராய்வு இல்லையென்றால் எந்த அன்றாடச் செயல் செய்யவே முடியாது?",
      },
      options: [
        { label: { en: "Walking steadily or writing with chalk on a board", ta: "நிற்பதும் நடப்பதும், கரும்பலகையில் எழுதுவதும்" } },
        {
          label: { en: "Falling downward in space", ta: "விண்வெளியில் விழுவது" },
          misconceptionHint: {
            en: "Gravity pulls objects down even without friction.",
            ta: "புவியீர்ப்புக்கு உராய்வு தேவையில்லை.",
          },
        },
        {
          label: { en: "Light travelling from the Sun", ta: "சூரிய ஒளி பயணிப்பது" },
          misconceptionHint: {
            en: "Light travels best through empty space with zero friction.",
            ta: "ஒளி வெற்றிடத்தில் எளிதாகப் பயணிக்கும்.",
          },
        },
        {
          label: { en: "Ice melting in heat", ta: "பனிக்கட்டி உருகுவது" },
          misconceptionHint: {
            en: "Melting depends on heat energy, not grip.",
            ta: "உருகுவதற்கு வெப்பம் போதும்; உராய்வு தேவையில்லை.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "Without friction, our shoes would slide hopelessly and chalk could not leave marks on the blackboard.",
        ta: "உராய்வு இல்லையெனில் கால் வழுக்கும்; சாக்பீஸால் பலகையில் எழுதவே முடியாது.",
      },
    },
    {
      id: "q-f6",
      chapterId: "force-friction",
      conceptId: "simple-machines",
      difficulty: 1,
      question: {
        en: "A pair of scissors is an example of which simple machine?",
        ta: "கத்திரிக்கோல் எந்த எளிய எந்திரத்திற்கு எடுத்துக்காட்டு?",
      },
      options: [
        {
          label: { en: "Pulley", ta: "கப்பி" },
          misconceptionHint: {
            en: "A pulley uses a grooved wheel and rope.",
            ta: "கப்பியில் சக்கரமும் கயிறும் இருக்கும்.",
          },
        },
        { label: { en: "Lever", ta: "நெம்புகோல்" } },
        {
          label: { en: "Inclined plane", ta: "சாய்தளம்" },
          misconceptionHint: {
            en: "An inclined plane is a sloping flat ramp.",
            ta: "சாய்தளம் என்பது சாய்ந்த தட்டையான பாதை.",
          },
        },
        {
          label: { en: "Magnet", ta: "காந்தம்" },
          misconceptionHint: {
            en: "Scissors work by turning around a central screw (fulcrum), not magnetism.",
            ta: "கத்திரிக்கோல் நடுத் திருகை (ஆதாரப்புள்ளி) மையமாகக் கொண்டு செயல்படுகிறது.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Scissors act as two levers joined at a central fulcrum screw.",
        ta: "கத்திரிக்கோல் நடு ஆதாரப்புள்ளியில் இணைந்த இரு நெம்புகோல்களாகும்.",
      },
    },
    {
      id: "q-f7",
      chapterId: "force-friction",
      conceptId: "simple-machines",
      difficulty: 2,
      question: {
        en: "How does a wooden ramp help roll a heavy gas cylinder up onto a truck?",
        ta: "கனமான சிலிண்டரை லாரியில் ஏற்ற மரச் சாய்தளம் எவ்வாறு உதவுகிறது?",
      },
      options: [
        {
          label: { en: "It removes gravity completely", ta: "புவியீர்ப்பை முழுவதுமாக நீக்குகிறது" },
          misconceptionHint: {
            en: "Gravity still pulls downward; the ramp simply spreads the effort over a longer slope.",
            ta: "புவியீர்ப்பு எப்போதும் இருக்கும்; சாய்தளம் குறைந்த விசையால் ஏற்ற உதவுகிறது.",
          },
        },
        {
          label: { en: "It makes the cylinder lighter in mass", ta: "சிலிண்டரின் நிறையைக் குறைக்கிறது" },
          misconceptionHint: {
            en: "The cylinder keeps the exact same mass.",
            ta: "பொருளின் நிறை மாறாது.",
          },
        },
        { label: { en: "It lets you apply less force over a longer distance", ta: "குறைந்த விசையை நீண்ட தூரத்திற்குப் பயன்படுத்த உதவுகிறது" } },
        {
          label: { en: "It creates extra friction to freeze it", ta: "உராய்வை அதிகரித்து நிறுத்துகிறது" },
          misconceptionHint: {
            en: "Workers prefer rolling smoothly up, not getting stuck.",
            ta: "பொருளை எளிதில் உருட்டி ஏற்றுவதே சாய்தளத்தின் பயன்.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "An inclined plane trades a gentler push for a slightly longer path, making heavy lifting safer and easier.",
        ta: "சாய்தளம் தூரத்தைச் சற்று அதிகரித்து, தேவையான விசையைக் குறைப்பதால் வேலை சுலபமாகிறது.",
      },
    },

    // Chapter 4: Electricity & Simple Circuits (7 questions)
    {
      id: "q-e1",
      chapterId: "electricity-circuits",
      conceptId: "closed-open-circuit",
      difficulty: 1,
      question: {
        en: "A student connected a bulb to a battery with one wire, but the bulb did NOT glow. What is missing?",
        ta: "மாணவர் ஒரு கம்பியால் மின்கலத்தையும் விளக்கையும் இணைத்தும் விளக்கு எரியவில்லை. என்ன குறைகிறது?",
      },
      options: [
        { label: { en: "A second wire to complete the closed loop", ta: "சுற்றை முழுமையாக்க இரண்டாவது கம்பி" } },
        {
          label: { en: "Painting the bulb yellow", ta: "விளக்கிற்கு மஞ்சள் வண்ணம் பூசுவது" },
          misconceptionHint: {
            en: "Paint cannot make electricity flow; a closed return path is required.",
            ta: "வண்ணம் மின்னோட்டத்தை உருவாக்காது; மூடிய பாதை வேண்டும்.",
          },
        },
        {
          label: { en: "Shaking the battery harder", ta: "மின்கலத்தைப் பலமாகக் குலுக்குவது" },
          misconceptionHint: {
            en: "Shaking does not fix a broken circuit path.",
            ta: "குலுக்குவதால் திறந்த மின்சுற்று சரியாகாது.",
          },
        },
        {
          label: { en: "Putting water on the wire", ta: "கம்பியில் தண்ணீர் ஊற்றுவது" },
          misconceptionHint: {
            en: "Never put water on electrical circuits; connect both terminals cleanly with wires.",
            ta: "மின்சுற்றில் நீர் ஊற்றுவது ஆபத்தானது; இரு முனைகளையும் கம்பியால் இணைக்க வேண்டும்.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "Electricity needs a complete two-way closed loop connecting both the + and − terminals of the cell through the bulb.",
        ta: "மின்கலத்தின் + மற்றும் − இரு முனைகளும் விளக்கு வழியாக முழுமையாக இணைந்தால்தான் மின்சாரம் பாயும்.",
      },
    },
    {
      id: "q-e2",
      chapterId: "electricity-circuits",
      conceptId: "closed-open-circuit",
      difficulty: 1,
      question: {
        en: "When a room fan switch is turned OFF, the circuit is:",
        ta: "மின்விசிறியின் சுவிட்சை அணைக்கும்போது (OFF) அந்த மின்சுற்று:",
      },
      options: [
        {
          label: { en: "Closed", ta: "மூடிய சுற்று" },
          misconceptionHint: {
            en: "A closed circuit lets current flow, keeping the fan running.",
            ta: "மூடிய சுற்றில் மின்சாரம் பாய்ந்து மின்விசிறி ஓடும்.",
          },
        },
        { label: { en: "Open", ta: "திறந்த சுற்று" } },
        {
          label: { en: "Frozen", ta: "உறைந்த சுற்று" },
          misconceptionHint: {
            en: "We call an interrupted electrical path an 'open' circuit.",
            ta: "துண்டிக்கப்பட்ட பாதையைத் 'திறந்த சுற்று' என்றே அழைப்போம்.",
          },
        },
        {
          label: { en: "Overloaded", ta: "அதிக சுமையான சுற்று" },
          misconceptionHint: {
            en: "Overload means too much current, not switched off.",
            ta: "அதிக சுமை என்றால் அளவுக்கு அதிக மின்சாரம் பாய்வதாகும்.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Switching OFF opens a gap inside the switch, breaking the loop so current stops immediately.",
        ta: "சுவிட்சை அணைப்பது பாதையில் இடைவெளியை உருவாக்கி மின்னோட்டத்தை நிறுத்துகிறது.",
      },
    },
    {
      id: "q-e3",
      chapterId: "electricity-circuits",
      conceptId: "conductors-insulators",
      difficulty: 1,
      question: {
        en: "Which object will make the bulb glow when placed in a test circuit gap?",
        ta: "மின்சுற்றின் இடைவெளியில் வைத்தால் எந்தப் பொருள் விளக்கை ஒளிரச் செய்யும்?",
      },
      options: [
        {
          label: { en: "Dry eraser (rubber)", ta: "உலர்ந்த ரப்பர்" },
          misconceptionHint: {
            en: "Rubber is an insulator that blocks current.",
            ta: "ரப்பர் மின்சாரத்தைத் தடுக்கும் கடத்தாப்பொருள்.",
          },
        },
        {
          label: { en: "Plastic scale", ta: "பிளாஸ்டிக் அளவுகோல்" },
          misconceptionHint: {
            en: "Plastic does not conduct electricity.",
            ta: "பிளாஸ்டிக் மின்சாரத்தைக் கடத்தாது.",
          },
        },
        { label: { en: "Iron safety pin", ta: "இரும்பு ஊக்கு (சேப்டி பின்)" } },
        {
          label: { en: "Dry wooden pencil casing", ta: "உலர் மரக் கட்டை" },
          misconceptionHint: {
            en: "Dry wood is an insulator (only the inner graphite core conducts).",
            ta: "உலர் மரம் மின்சாரத்தைக் கடத்தாது.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "Metals like iron and copper are conductors, so they complete the circuit and light the bulb.",
        ta: "இரும்பு மற்றும் செம்பு போன்ற உலோகங்கள் மின்கடத்திகள் என்பதால் விளக்கு எரிகிறது.",
      },
    },
    {
      id: "q-e4",
      chapterId: "electricity-circuits",
      conceptId: "conductors-insulators",
      difficulty: 2,
      question: {
        en: "Why are electrician screwdrivers fitted with plastic or rubber handles?",
        ta: "மின் தொழிலாளரின் திருகுகடப்பியின் கைப்பிடி ஏன் பிளாஸ்டிக் அல்லது ரப்பரால் செய்யப்படுகிறது?",
      },
      options: [
        { label: { en: "They are insulators that prevent electric shock", ta: "அவை மின்சாரத்தைக் கடத்தாததால் மின் அதிர்ச்சியிலிருந்து காக்கும்" } },
        {
          label: { en: "They conduct electricity faster", ta: "மின்சாரத்தை வேகமாகக் கடத்த" },
          misconceptionHint: {
            en: "If the handle conducted electricity, the electrician would get shocked.",
            ta: "கைப்பிடி மின்சாரத்தைக் கடத்தினால் மின் அதிர்ச்சி ஏற்படும்.",
          },
        },
        {
          label: { en: "They act as magnets", ta: "காந்தமாகச் செயல்பட" },
          misconceptionHint: {
            en: "Plastic and rubber are not magnetic.",
            ta: "பிளாஸ்டிக் மற்றும் ரப்பருக்குக் காந்தத்தன்மை இல்லை.",
          },
        },
        {
          label: { en: "To melt near hot wires", ta: "சூடான கம்பிகளில் உருக" },
          misconceptionHint: {
            en: "Safety tools are designed to insulate and stay sturdy.",
            ta: "பாதுகாப்பிற்காக மின்சாரத்தைத் தடுக்கவே இந்த கைப்பிடி உதவுகிறது.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "Plastic and rubber block electric current from reaching the worker's hand through the steel blade.",
        ta: "பிளாஸ்டிக் மற்றும் ரப்பர் மின்னோட்டம் கைக்குப் பரவாமல் தடுக்கின்றன.",
      },
    },
    {
      id: "q-e5",
      chapterId: "electricity-circuits",
      conceptId: "conductors-insulators",
      difficulty: 2,
      question: {
        en: "Which pair contains ONLY electrical insulators?",
        ta: "கீழ்க்கண்டவற்றுள் மின் கடத்தாப்பொருட்களை மட்டுமே கொண்ட இணை எது?",
      },
      options: [
        {
          label: { en: "Copper wire & aluminium foil", ta: "செம்பு கம்பி & அலுமினியத் தாள்" },
          misconceptionHint: {
            en: "Both copper and aluminium are metals (conductors).",
            ta: "செம்பும் அலுமினியமும் உலோகங்கள் — இவை மின்கடத்திகள்.",
          },
        },
        {
          label: { en: "Iron nail & dry wood", ta: "இரும்பு ஆணி & உலர் மரம்" },
          misconceptionHint: {
            en: "Dry wood insulates, but an iron nail conducts electricity.",
            ta: "உலர் மரம் கடத்தாப்பொருள், ஆனால் இரும்பு ஆணி மின்கடத்தி.",
          },
        },
        { label: { en: "Plastic & dry cloth", ta: "பிளாஸ்டிக் & உலர்ந்த துணி" } },
        {
          label: { en: "Steel spoon & salt water", ta: "எஃகு கரண்டி & உப்புநீர்" },
          misconceptionHint: {
            en: "Both steel and salt water allow electric current to flow.",
            ta: "எஃகு கரண்டியும் உப்புநீரும் மின்சாரத்தைக் கடத்தும்.",
          },
        },
      ],
      correctIndex: 2,
      explanation: {
        en: "Neither plastic nor dry cloth lets electric current flow easily.",
        ta: "பிளாஸ்டிக் மற்றும் உலர்ந்த துணி இரண்டும் மின்சாரத்தைத் தடுக்கும் கடத்தாப்பொருட்கள்.",
      },
    },
    {
      id: "q-e6",
      chapterId: "electricity-circuits",
      conceptId: "electrical-safety",
      difficulty: 1,
      question: {
        en: "Why should you NEVER touch a wall switch with wet hands?",
        ta: "ஈரக் கைகளால் சுவர் சுவிட்சை ஏன் தொடவே கூடாது?",
      },
      options: [
        {
          label: { en: "Water turns the switch into a magnet", ta: "நீர் சுவிட்சைக் காந்தமாக மாற்றும்" },
          misconceptionHint: {
            en: "The real danger is electric shock through conducting tap water.",
            ta: "உண்மையான ஆபத்து நீரின் வழியே உடலுக்கு வரும் மின் அதிர்ச்சி.",
          },
        },
        { label: { en: "Tap water contains salts and conducts electricity into the body", ta: "குழாய் நீரில் உள்ள உப்புகள் மின்சாரத்தை உடலுக்குள் கடத்தும்" } },
        {
          label: { en: "It makes the electricity bill zero", ta: "மின் கட்டணம் பூஜ்ஜியமாகும்" },
          misconceptionHint: {
            en: "Water on switches creates a serious safety hazard, not savings.",
            ta: "இது உயிருக்கு ஆபத்தான மின் விபத்தை ஏற்படுத்தும்.",
          },
        },
        {
          label: { en: "Dry hands are stronger conductors", ta: "உலர்ந்த கைகள் அதிகம் மின்சாரம் கடத்தும்" },
          misconceptionHint: {
            en: "Wet skin lowers resistance and lets far more current enter.",
            ta: "ஈரத் தோல் மின்சாரத்தை மிகவும் எளிதாக உள்ளே கடத்தும்.",
          },
        },
      ],
      correctIndex: 1,
      explanation: {
        en: "Ordinary tap water conducts electricity easily, putting you at risk of a severe electric shock.",
        ta: "சாதாரண நீரில் உப்புகள் இருப்பதால் அது மின்சாரத்தைக் கடத்தி மின் அதிர்ச்சியை ஏற்படுத்தும்.",
      },
    },
    {
      id: "q-e7",
      chapterId: "electricity-circuits",
      conceptId: "electrical-safety",
      difficulty: 3,
      question: {
        en: "What is the main safety job of a fuse or MCB at home?",
        ta: "வீட்டில் உள்ள ஃபியூஸ் அல்லது MCB-இன் முக்கியப் பாதுகாப்புப் பணி என்ன?",
      },
      options: [
        { label: { en: "Break the circuit when too much current flows to prevent fires", ta: "அதிக மின்னோட்டம் பாயும்போது இணைப்பைத் துண்டித்து தீ விபத்தைத் தடுத்தல்" } },
        {
          label: { en: "Store extra electricity like a battery", ta: "மின்கலம் போல மின்சாரத்தைச் சேமித்தல்" },
          misconceptionHint: {
            en: "A fuse does not store energy; it cuts power safely on overload.",
            ta: "ஃபியூஸ் மின்சாரத்தைச் சேமிக்காது; அதிக சுமையின்போது துண்டிக்கும்.",
          },
        },
        {
          label: { en: "Make bulbs shine twice as bright", ta: "விளக்குகளை இரட்டிப்புப் பிரகாசமாக எரியச் செய்தல்" },
          misconceptionHint: {
            en: "It monitors safe current limits, not bulb brightness.",
            ta: "இது பாதுகாப்பைக் கண்காணிக்கிறது; பிரகாசத்தை அதிகரிக்காது.",
          },
        },
        {
          label: { en: "Turn AC electricity into water", ta: "மின்சாரத்தை நீராக மாற்றுதல்" },
          misconceptionHint: {
            en: "Fuses only interrupt overloaded wires.",
            ta: "ஃபியூஸ் அதிக சுமை கம்பிகளை மட்டுமே துண்டிக்கும்.",
          },
        },
      ],
      correctIndex: 0,
      explanation: {
        en: "When too many appliances pull excessive current, the fuse melts (or MCB trips) to stop wires from overheating.",
        ta: "அதிக மின்னோட்டம் பாயும்போது ஃபியூஸ் உருகி (அல்லது MCB அணைந்து) கம்பிகள் தீப்பிடிக்காமல் காக்கிறது.",
      },
    },
  ],
};
