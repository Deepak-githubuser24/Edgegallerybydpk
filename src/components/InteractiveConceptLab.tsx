import { FlaskConical, Lightbulb, Power } from "lucide-react";
import { useState } from "react";
import type { TutorDisplayLanguage } from "../types/tutor";
import { MathFormula } from "./MathFormula";

interface InteractiveConceptLabProps {
  chapterId: string;
  language: TutorDisplayLanguage;
}

const CIRCUIT_MATERIALS = [
  { id: "copper", conductor: true, en: "Copper wire", ta: "செம்புக் கம்பி", tanglish: "Copper kambi (Conductor)" },
  { id: "iron", conductor: true, en: "Iron nail", ta: "இரும்பு ஆணி", tanglish: "Irumbu aani (Conductor)" },
  { id: "saltwater", conductor: true, en: "Salt water", ta: "உப்புத் தண்ணீர்", tanglish: "Uppu thanni (Conductor)" },
  { id: "rubber", conductor: false, en: "Rubber eraser", ta: "ரப்பர்", tanglish: "Rubber (Insulator)" },
  { id: "plastic", conductor: false, en: "Plastic scale", ta: "பிளாஸ்டிக்", tanglish: "Plastic (Insulator)" },
] as const;

export function InteractiveConceptLab({ chapterId, language }: InteractiveConceptLabProps) {
  if (chapterId === "states-water-cycle") return <StatesOfMatterLab language={language} />;
  if (chapterId === "electricity-circuits") return <CircuitLab language={language} />;
  if (chapterId === "maths-fractions-decimals") return <FractionBarLab language={language} />;
  if (chapterId === "maths-perimeter-area") return <PerimeterAreaLab language={language} />;
  return null;
}

function LabShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#D8E2F2] bg-[#F8FBFF] p-4 sm:p-5 dark:border-[#24344D] dark:bg-[#0F1724]">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A73E8] dark:text-[#7BB4FF]">
            <FlaskConical className="h-3.5 w-3.5" />
            <span>{title}</span>
          </p>
          <p className="mt-0.5 text-xs text-[#4B5563] dark:text-[#9AA5B4]">{subtitle}</p>
        </div>
        <span className="shrink-0 font-mono text-[11px] text-[#6B7280] dark:text-[#8B949E]">
          Offline Lab
        </span>
      </div>
      {children}
    </section>
  );
}

function StatesOfMatterLab({ language }: { language: TutorDisplayLanguage }) {
  const [tempC, setTempC] = useState(25);
  const stateKey = tempC <= 0 ? "solid" : tempC >= 100 ? "gas" : "liquid";
  const label =
    stateKey === "solid"
      ? language === "en"
        ? "Solid (Ice)"
        : language === "ta"
          ? "திடம் (பனிக்கட்டி)"
          : "Solid · திடம் (Ice)"
      : stateKey === "gas"
        ? language === "en"
          ? "Gas (Steam)"
          : language === "ta"
            ? "வாயு (நீராவி)"
            : "Gas · வாயு (Neeravi)"
        : language === "en"
          ? "Liquid (Water)"
          : language === "ta"
            ? "திரவம் (நீர்)"
            : "Liquid · திரவம் (Neer)";

  const note =
    stateKey === "solid"
      ? language === "en"
        ? "Particles are packed tightly in fixed rows — fixed shape and volume."
        : "துகள்கள் மிக நெருக்கமாக அடுக்கப்பட்டுள்ளன — நிலையான வடிவம் உண்டு."
      : stateKey === "gas"
        ? language === "en"
          ? "High heat gives particles energy to spread freely everywhere."
          : "வெப்பம் அதிகமானால் துகள்கள் இடைவெளியுடன் சுதந்திரமாகப் பரவும்."
        : language === "en"
          ? "Particles slide past each other — flows and takes the container's shape."
          : "துகள்கள் ஒன்றையொன்று நகரும் — பாத்திரத்தின் வடிவத்தைப் பெறும்.";

  // Deterministic particle layouts for Solid (tight grid), Liquid (lower cluster), Gas (wide spread)
  const positions =
    stateKey === "solid"
      ? [
          [70, 52], [94, 52], [118, 52], [142, 52],
          [70, 76], [94, 76], [118, 76], [142, 76],
          [70, 100], [94, 100], [118, 100], [142, 100],
        ]
      : stateKey === "liquid"
        ? [
            [40, 84], [68, 78], [96, 86], [124, 76], [152, 84], [180, 79],
            [52, 102], [82, 100], [110, 104], [138, 99], [166, 103], [192, 98],
          ]
        : [
            [36, 26], [88, 18], [148, 28], [192, 22],
            [62, 54], [124, 48], [176, 62], [32, 78],
            [92, 88], [156, 84], [118, 104], [188, 98],
          ];

  const dotColor = stateKey === "solid" ? "#2563EB" : stateKey === "liquid" ? "#0284C7" : "#64748B";

  return (
    <LabShell
      title={language === "en" ? "Try It: States of Matter" : "Try It · பொருளின் நிலைகள்"}
      subtitle={
        language === "en"
          ? "Slide the temperature from ice (−10°C) to boiling steam (120°C)."
          : "வெப்பநிலையை மாற்றித் துகள்களின் இடைவெளியைப் பாருங்கள்."
      }
    >
      <div className="grid items-center gap-4 sm:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-[#E4E7EC] bg-white p-2 dark:border-[#242B37] dark:bg-[#141922]">
          <svg viewBox="0 0 220 120" className="h-32 w-full" role="img" aria-label={`Particles in ${label}`}>
            <rect x="8" y="8" width="204" height="104" rx="8" fill="none" stroke="currentColor" className="text-[#CBD5E1] dark:text-[#334155]" strokeWidth="1.5" />
            {positions.map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={stateKey === "gas" ? 6 : 8}
                fill={dotColor}
                opacity={stateKey === "gas" ? 0.78 : 0.92}
                style={{ transition: "cx 260ms ease, cy 260ms ease, r 260ms ease" }}
              />
            ))}
          </svg>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#111827] dark:text-[#F8FAFC]">{label}</span>
            <span className="font-mono tabular-nums text-[#1A73E8] dark:text-[#7BB4FF]">{tempC}°C</span>
          </div>
          <input
            type="range"
            min={-10}
            max={120}
            value={tempC}
            aria-label="Water temperature in Celsius"
            onChange={(e) => setTempC(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-[#1A73E8]"
          />
          <div className="flex justify-between font-mono text-[10.5px] text-[#6B7280] tabular-nums dark:text-[#8B949E]">
            <button type="button" onClick={() => setTempC(-5)} className="hover:text-[#1A73E8]">−5°C Ice</button>
            <button type="button" onClick={() => setTempC(25)} className="hover:text-[#1A73E8]">25°C Water</button>
            <button type="button" onClick={() => setTempC(110)} className="hover:text-[#1A73E8]">110°C Steam</button>
          </div>
          <p className="text-xs leading-relaxed text-[#374151] dark:text-[#CBD5E1]">{note}</p>
        </div>
      </div>
    </LabShell>
  );
}

function CircuitLab({ language }: { language: TutorDisplayLanguage }) {
  const [switchClosed, setSwitchClosed] = useState(true);
  const [materialId, setMaterialId] = useState<string>("copper");
  const material = CIRCUIT_MATERIALS.find((m) => m.id === materialId) ?? CIRCUIT_MATERIALS[0];
  const bulbOn = switchClosed && material.conductor;

  return (
    <LabShell
      title={language === "en" ? "Try It: Simple Circuit Tester" : "Try It · மின்சுற்று சோதனை"}
      subtitle={
        language === "en"
          ? "Close the switch and swap materials to test conductors vs. insulators."
          : "சுவிட்சை இயக்கி, எந்தப் பொருள் மின்சாரத்தைக் கடத்துகிறது எனச் சோதியுங்கள்."
      }
    >
      <div className="grid items-center gap-4 sm:grid-cols-2">
        <div className="flex flex-col items-center justify-center rounded-lg border border-[#E4E7EC] bg-white p-4 dark:border-[#242B37] dark:bg-[#141922]">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full border-2 transition-all ${
              bulbOn
                ? "border-[#F59E0B] bg-[#FEF3C7] text-[#D97706] shadow-[0_0_28px_rgba(245,158,11,0.55)]"
                : "border-[#CBD5E1] bg-[#F1F5F9] text-[#64748B] dark:border-[#334155] dark:bg-[#1B222E] dark:text-[#8B949E]"
            }`}
          >
            <Lightbulb className="h-8 w-8" />
          </div>
          <p className="mt-2.5 text-xs font-semibold text-[#111827] dark:text-[#F8FAFC]">
            {bulbOn
              ? language === "en"
                ? "Bulb ON — closed circuit!"
                : "பல்ப் எரிகிறது! (Closed circuit)"
              : !switchClosed
                ? language === "en"
                  ? "Bulb OFF — switch is open"
                  : "பல்ப் அணைந்துள்ளது (Switch open)"
                : language === "en"
                  ? "Bulb OFF — insulator blocks current"
                  : "பல்ப் எரியவில்லை (Insulator)"}
          </p>
          <button
            type="button"
            onClick={() => setSwitchClosed((s) => !s)}
            className={`mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
              switchClosed
                ? "bg-[#0F9D58] text-white"
                : "border border-[#D0D5DD] bg-white text-[#344054] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            <span>{switchClosed ? "Switch: CLOSED" : "Switch: OPEN"}</span>
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]">
            {language === "en" ? "Place material in the gap:" : "இடைவெளியில் வைக்கும் பொருள்:"}
          </p>
          <div className="grid gap-1.5">
            {CIRCUIT_MATERIALS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={materialId === item.id}
                onClick={() => setMaterialId(item.id)}
                className={`flex min-h-[38px] items-center justify-between rounded-lg border px-3 text-xs font-medium transition-colors ${
                  materialId === item.id
                    ? "border-[#1A73E8] bg-[#E8F0FE] text-[#1A73E8] dark:border-[#5EA2FF] dark:bg-[#16233B] dark:text-[#7BB4FF]"
                    : "border-[#E4E7EC] bg-white text-[#374151] hover:bg-[#F9FAFB] dark:border-[#242B37] dark:bg-[#141922] dark:text-[#CBD5E1]"
                }`}
              >
                <span>{language === "en" ? item.en : language === "ta" ? item.ta : item.tanglish}</span>
                <span className="font-mono text-[10.5px]">
                  {item.conductor ? "Passes" : "Blocks"}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </LabShell>
  );
}

function FractionBarLab({ language }: { language: TutorDisplayLanguage }) {
  const [den, setDen] = useState(4);
  const [num, setNum] = useState(3);
  const safeNum = Math.min(num, den);
  const decimal = safeNum / den;
  const paise = Math.round(decimal * 100);

  return (
    <LabShell
      title={language === "en" ? "Try It: Fraction & Rupee Bar" : "Try It · பின்னம் & தசமப் பட்டை"}
      subtitle={
        language === "en"
          ? "See how equal parts connect fractions, decimals, and ₹1 = 100 paise."
          : "சம துண்டுகளை மாற்றி பின்னம், தசமம் மற்றும் ரூபாய்-பைசாவை ஒப்பிடுங்கள்."
      }
    >
      <div className="space-y-3">
        <div
          className="grid gap-1 rounded-lg border border-[#E4E7EC] bg-white p-2 dark:border-[#242B37] dark:bg-[#141922]"
          style={{ gridTemplateColumns: `repeat(${den}, minmax(0, 1fr))` }}
          aria-label={`${safeNum} of ${den} equal parts shaded`}
        >
          {Array.from({ length: den }).map((_, i) => (
            <div
              key={i}
              className={`h-12 rounded-md border transition-colors ${
                i < safeNum
                  ? "border-[#1557B0] bg-[#1A73E8] dark:border-[#5EA2FF] dark:bg-[#3B82F6]"
                  : "border-[#E4E7EC] bg-[#F1F5F9] dark:border-[#2D3748] dark:bg-[#1B222E]"
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-2.5 text-sm dark:bg-[#141922]">
          <MathFormula
            latex={`\\frac{${safeNum}}{${den}} = ${decimal.toFixed(2)} = ${paise}\\%`}
            className="font-medium text-[#111827] dark:text-[#F8FAFC]"
          />
          <span className="font-mono text-xs tabular-nums text-[#1A73E8] dark:text-[#7BB4FF]">
            ₹{decimal.toFixed(2)} ({paise} paise)
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-[#4B5563] dark:text-[#9AA5B4]">
            <span className="flex justify-between font-medium">
              <span>Top (Numerator / தொகுதி)</span>
              <span className="font-mono tabular-nums">{safeNum}</span>
            </span>
            <input
              type="range"
              min={0}
              max={den}
              value={safeNum}
              onChange={(e) => setNum(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[#1A73E8]"
            />
          </label>
          <label className="space-y-1 text-xs text-[#4B5563] dark:text-[#9AA5B4]">
            <span className="flex justify-between font-medium">
              <span>Bottom (Total parts / பகுதி)</span>
              <span className="font-mono tabular-nums">{den}</span>
            </span>
            <input
              type="range"
              min={2}
              max={10}
              value={den}
              onChange={(e) => {
                const nextDen = Number(e.target.value);
                setDen(nextDen);
                setNum((n) => Math.min(n, nextDen));
              }}
              className="h-2 w-full cursor-pointer accent-[#1A73E8]"
            />
          </label>
        </div>
      </div>
    </LabShell>
  );
}

function PerimeterAreaLab({ language }: { language: TutorDisplayLanguage }) {
  const [length, setLength] = useState(5);
  const [breadth, setBreadth] = useState(3);
  const perimeter = 2 * (length + breadth);
  const area = length * breadth;

  return (
    <LabShell
      title={language === "en" ? "Try It: Fence (Perimeter) vs Tiles (Area)" : "Try It · வேலி vs டைல்ஸ்"}
      subtitle={
        language === "en"
          ? "Notice how the orange border is perimeter (m) and the blue squares are area (m²)."
          : "சுற்றியுள்ள ஆரஞ்சு வேலி = சுற்றளவு (மீ), உள்ளே உள்ள சதுரங்கள் = பரப்பளவு (ச.மீ)."
      }
    >
      <div className="grid items-center gap-4 sm:grid-cols-2">
        <div className="flex min-h-[156px] items-center justify-center rounded-lg border border-[#E4E7EC] bg-white p-3 dark:border-[#242B37] dark:bg-[#141922]">
          <div
            className="grid gap-[2px] border-[3px] border-[#D97706] bg-[#FEF3C7] p-[2px] dark:border-[#F59E0B] dark:bg-[#2E2210]"
            style={{
              gridTemplateColumns: `repeat(${length}, 18px)`,
              gridTemplateRows: `repeat(${breadth}, 18px)`,
            }}
            aria-label={`${length} by ${breadth} tile grid`}
          >
            {Array.from({ length: area }).map((_, i) => (
              <div key={i} className="rounded-[2px] bg-[#1A73E8]/85 dark:bg-[#5EA2FF]/80" />
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5 rounded-lg bg-white p-3 text-xs dark:bg-[#141922]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-[#B45309] dark:text-[#FCD34D]">Perimeter (Fence)</span>
              <MathFormula latex={`2(${length}+${breadth}) = ${perimeter}\\text{ m}`} className="text-[#111827] dark:text-[#F8FAFC]" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-[#1A73E8] dark:text-[#7BB4FF]">Area (Tiles)</span>
              <MathFormula latex={`${length} \\times ${breadth} = ${area}\\text{ m}^2`} className="text-[#111827] dark:text-[#F8FAFC]" />
            </div>
          </div>

          <label className="block space-y-1 text-xs text-[#4B5563] dark:text-[#9AA5B4]">
            <span className="flex justify-between font-medium">
              <span>Length (நீளம்)</span>
              <span className="font-mono tabular-nums">{length} m</span>
            </span>
            <input
              type="range"
              min={1}
              max={8}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[#1A73E8]"
            />
          </label>
          <label className="block space-y-1 text-xs text-[#4B5563] dark:text-[#9AA5B4]">
            <span className="flex justify-between font-medium">
              <span>Breadth (அகலம்)</span>
              <span className="font-mono tabular-nums">{breadth} m</span>
            </span>
            <input
              type="range"
              min={1}
              max={6}
              value={breadth}
              onChange={(e) => setBreadth(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[#1A73E8]"
            />
          </label>
        </div>
      </div>
    </LabShell>
  );
}
