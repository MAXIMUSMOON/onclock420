/**
 * 2026 take-home estimate for a wage earner in Bossier City, Louisiana.
 * Federal brackets and standard deduction: IRS Rev. Proc. 2025-32.
 * FICA: Social Security 6.2% up to the 2026 wage base of $184,500, Medicare 1.45%.
 * Louisiana: flat 3% after the 2026 withholding standard deduction
 * ($12,875 single / $25,750 joint or head of household). No parish or city wage tax.
 */

export type Filing = "single" | "married" | "hoh";

type Bracket = { cap: number; rate: number };

const SINGLE: Bracket[] = [
  { cap: 12_400, rate: 0.1 },
  { cap: 50_400, rate: 0.12 },
  { cap: 105_700, rate: 0.22 },
  { cap: 201_775, rate: 0.24 },
  { cap: 256_225, rate: 0.32 },
  { cap: 640_600, rate: 0.35 },
  { cap: Number.POSITIVE_INFINITY, rate: 0.37 },
];

const MARRIED: Bracket[] = [
  { cap: 24_800, rate: 0.1 },
  { cap: 100_800, rate: 0.12 },
  { cap: 211_400, rate: 0.22 },
  { cap: 403_550, rate: 0.24 },
  { cap: 512_450, rate: 0.32 },
  { cap: 768_700, rate: 0.35 },
  { cap: Number.POSITIVE_INFINITY, rate: 0.37 },
];

const HOH: Bracket[] = [
  { cap: 17_700, rate: 0.1 },
  { cap: 67_450, rate: 0.12 },
  { cap: 105_700, rate: 0.22 },
  { cap: 201_750, rate: 0.24 },
  { cap: 256_200, rate: 0.32 },
  { cap: 640_600, rate: 0.35 },
  { cap: Number.POSITIVE_INFINITY, rate: 0.37 },
];

const FED_STD: Record<Filing, number> = {
  single: 16_100,
  married: 32_200,
  hoh: 24_150,
};

const LA_STD: Record<Filing, number> = {
  single: 12_875,
  married: 25_750,
  hoh: 25_750,
};

const SS_WAGE_BASE = 184_500;
const SS_RATE = 0.062;
const MEDICARE_RATE = 0.0145;
const LA_RATE = 0.03;

export type TaxBill = {
  federal: number;
  state: number;
  socialSecurity: number;
  medicare: number;
  total: number;
};

function federalTax(taxable: number, brackets: Bracket[]) {
  if (taxable <= 0) return 0;
  let tax = 0;
  let prev = 0;
  for (const bracket of brackets) {
    const slice = Math.max(0, Math.min(taxable, bracket.cap) - prev);
    tax += slice * bracket.rate;
    if (taxable <= bracket.cap) break;
    prev = bracket.cap;
  }
  return tax;
}

function bracketsFor(filing: Filing) {
  if (filing === "married") return MARRIED;
  if (filing === "hoh") return HOH;
  return SINGLE;
}

export function taxOn(income: number, filing: Filing): TaxBill {
  const wages = Math.max(0, income);
  const federal = federalTax(Math.max(0, wages - FED_STD[filing]), bracketsFor(filing));
  const state = Math.max(0, wages - LA_STD[filing]) * LA_RATE;
  const socialSecurity = Math.min(wages, SS_WAGE_BASE) * SS_RATE;
  const medicare = wages * MEDICARE_RATE;
  return {
    federal,
    state,
    socialSecurity,
    medicare,
    total: federal + state + socialSecurity + medicare,
  };
}

export const FILING_LABEL: Record<Filing, string> = {
  single: "Single",
  married: "Married filing jointly",
  hoh: "Head of household",
};
