// Pure-TypeScript deterministic STEM engines for ExamGhost:
// 1. Significant Figures & Scientific Notation (BigInt exact decimal arithmetic)
// 2. Exact Rational RREF Matrix & Linear System Solver (BigInt fractions)
// 3. Shared Boolean AST Parser & Truth Table Generator
// 4. 2–6 Variable Karnaugh Map Solver (Quine-McCluskey + Dominance + Branch-and-Bound)
// 5. Curve Fitting & Residual Regression (Centered Householder QR + Damped Gauss-Newton)
//
// IMPORTANT: tsconfig.json targets ES2017 — always use BigInt(...) constructor, never BigInt suffix literals.

export interface StemErrorResult {
    ok: false;
    error: string;
}

const BIGINT_ZERO = BigInt(0);
const BIGINT_ONE = BigInt(1);
const BIGINT_TWO = BigInt(2);
const BIGINT_TEN = BigInt(10);

function absBigInt(n: bigint): bigint {
    return n < BIGINT_ZERO ? -n : n;
}

function gcdBigInt(a: bigint, b: bigint): bigint {
    let x = absBigInt(a);
    let y = absBigInt(b);
    while (y !== BIGINT_ZERO) {
        const t = x % y;
        x = y;
        y = t;
    }
    return x === BIGINT_ZERO ? BIGINT_ONE : x;
}

function pow10BigInt(exp: number): bigint {
    if (exp <= 0) return BIGINT_ONE;
    return BIGINT_TEN ** BigInt(exp);
}

const SUPERSCRIPT_DIGITS: Record<string, string> = {
    '-': '⁻',
    '+': '',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
};

const REVERSE_SUPERSCRIPTS: Record<string, string> = {
    '⁻': '-',
    '−': '-',
    '⁺': '+',
    '⁰': '0',
    '¹': '1',
    '²': '2',
    '³': '3',
    '⁴': '4',
    '⁵': '5',
    '⁶': '6',
    '⁷': '7',
    '⁸': '8',
    '⁹': '9',
};

const SUBSCRIPT_DIGITS = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

function toSuperscript(n: number): string {
    return String(n)
        .split('')
        .map((ch) => SUPERSCRIPT_DIGITS[ch] ?? ch)
        .join('');
}

function toSubscript(n: number): string {
    return String(n)
        .split('')
        .map((ch) => SUBSCRIPT_DIGITS[Number(ch)] ?? ch)
        .join('');
}

// ============================================================================
// SECTION A — SIGNIFICANT FIGURES & SCIENTIFIC NOTATION ENGINE
// ============================================================================

export type SigFigRoundingMode = 'half-up' | 'half-even';
export type SigFigDigitRole =
    | 'nonzero'
    | 'captive-zero'
    | 'leading-zero'
    | 'trailing-zero-decimal'
    | 'trailing-zero-ambiguous'
    | 'zero-placeholder';

export interface SigFigDigitToken {
    char: string;
    role: SigFigDigitRole;
    significant: boolean;
}

export interface ParsedMeasurement {
    raw: string;
    normalizedInput: string;
    sign: 1 | -1;
    /** Exact integer significand without sign; value = sign * coeff * 10^exp10 */
    coeff: bigint;
    exp10: number;
    hasDecimalPoint: boolean;
    isZero: boolean;
    isExact: boolean;
    sigFigs: number;
    /** Power of 10 of the least significant digit (-Infinity if isExact) */
    leastSigExp10: number;
    /** Decimal places (>= 0 if leastSigExp10 < 0, else 0) */
    decimalPlaces: number;
    digits: SigFigDigitToken[];
    formatted: {
        decimal: string;
        eNotation: string;
        scientificUnicode: string;
        latex: string;
    };
}

export interface SigFigInspectionResult {
    ok: true;
    parsed: ParsedMeasurement;
    rounded?: ParsedMeasurement;
    targetSigFigs?: number;
    ambiguityWarning?: string;
}

export type SigFigBinaryOp = '+' | '-' | '*' | '/';

export interface SigFigStep {
    expression: string;
    rawValue: string;
    ruleApplied: 'add-sub-decimal-places' | 'mul-div-sig-figs' | 'exact-constant';
    limitingConstraint: string;
    resultSigFigs: number;
    resultLeastSigExp10: number;
    formatted: ParsedMeasurement['formatted'];
}

export interface SigFigCalculationResult {
    ok: true;
    mode: 'binary' | 'expression';
    unroundedDecimal: string;
    unroundedENotation: string;
    finalResult: ParsedMeasurement;
    ruleUsed: 'add-sub' | 'mul-div' | 'mixed';
    ruleExplanation: string;
    steps: SigFigStep[];
    ambiguityWarning?: string;
}

function normalizeSigFigInputString(raw: string): string {
    let s = raw.trim().replace(/\u2212/g, '-');
    // Convert Unicode superscript powers after ×10 or *10 or x10
    s = s.replace(
        /\s*(?:×|\*|x)\s*10\s*\^?\s*\{?\s*([⁻⁺−+-]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+|[+-]?\d+)\s*\}?$/i,
        (_m, expPart: string) => {
            const converted = expPart
                .split('')
                .map((ch) => REVERSE_SUPERSCRIPTS[ch] ?? ch)
                .join('');
            return `e${converted}`;
        }
    );
    // Strip valid thousands commas in integer part (e.g. 1,200 or 12,345.67)
    if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d*)?(?:[eE][+-]?\d+)?$/.test(s)) {
        s = s.replace(/,/g, '');
    }
    return s;
}

function formatMeasurementStrings(
    sign: 1 | -1,
    coeff: bigint,
    exp10: number,
    sigFigs: number,
    leastSigExp10: number,
    isZero: boolean
): ParsedMeasurement['formatted'] {
    const signStr = isZero || sign === 1 ? '' : '-';

    if (isZero) {
        const dp = Number.isFinite(leastSigExp10) && leastSigExp10 < 0 ? Math.min(-leastSigExp10, 5000) : 0;
        const zeroMantissa = dp > 0 ? `0.${'0'.repeat(dp)}` : '0';
        const eExp = Number.isFinite(leastSigExp10) ? leastSigExp10 + Math.max(0, dp) : 0;
        // For e.g. 0.00 -> 0.00e0; for plain 0 -> 0e0
        return {
            decimal: zeroMantissa,
            eNotation: `${zeroMantissa}e${eExp}`,
            scientificUnicode: `${zeroMantissa} × 10${toSuperscript(eExp)}`,
            latex: `${zeroMantissa} \\times 10^{${eExp}}`,
        };
    }

    const digits = coeff.toString();
    const len = digits.length;
    // Scientific exponent: value = coeff * 10^exp10 = (d0.d1...) * 10^(exp10 + len - 1)
    // For exact constants (sigFigs === Infinity), strip insignificant trailing zeros from scientific mantissa.
    const dropTrailing = Math.max(0, leastSigExp10 - exp10);
    const sigDigitsLen = Math.max(1, len - dropTrailing);
    const sigDigits = !Number.isFinite(sigFigs)
        ? digits.replace(/0+$/, '') || '0'
        : digits.slice(0, sigDigitsLen);
    const sciExp = exp10 + len - 1;

    const sciMantissa =
        sigDigits.length === 1 ? sigDigits : `${sigDigits[0]}.${sigDigits.slice(1)}`;
    const eNotation = `${signStr}${sciMantissa}e${sciExp}`;
    const scientificUnicode = `${signStr}${sciMantissa} × 10${toSuperscript(sciExp)}`;
    const latex = `${signStr}${sciMantissa} \\times 10^{${sciExp}}`;

    // Decimal representation:
    // Exact value = sign * digits * 10^exp10, and we also respect leastSigExp10 when decimal point is needed.
    let decimal: string;
    if (exp10 >= 0) {
        const fullInt = `${digits}${'0'.repeat(exp10)}`;
        // If leastSigExp10 === 0 and last digit is '0' and sigFigs > non-trailing, show trailing '.' to preserve sig figs
        if (leastSigExp10 === 0 && fullInt.endsWith('0') && sigFigs === fullInt.length) {
            decimal = `${signStr}${fullInt}.`;
        } else {
            decimal = `${signStr}${fullInt}`;
        }
    } else {
        const fracLen = -exp10;
        if (len <= fracLen) {
            decimal = `${signStr}0.${'0'.repeat(fracLen - len)}${digits}`;
        } else {
            const splitAt = len - fracLen;
            decimal = `${signStr}${digits.slice(0, splitAt)}.${digits.slice(splitAt)}`;
        }
    }

    return {
        decimal,
        eNotation,
        scientificUnicode,
        latex,
    };
}

function buildMeasurementFromScaled(
    raw: string,
    normalizedInput: string,
    sign: 1 | -1,
    coeff: bigint,
    exp10: number,
    hasDecimalPoint: boolean,
    isExact: boolean,
    sigFigsOverride?: number,
    leastSigExp10Override?: number
): ParsedMeasurement {
    const isZero = coeff === BIGINT_ZERO;
    const effectiveSign: 1 | -1 = isZero ? 1 : sign;

    if (isZero) {
        const leastExp = isExact
            ? -Infinity
            : leastSigExp10Override !== undefined
              ? leastSigExp10Override
              : exp10;
        const sf = isExact ? Infinity : 1;
        const dp =
            isExact || !Number.isFinite(leastExp)
                ? 0
                : Math.max(0, -leastExp);
        const totalDigits = isExact ? 1 : dp > 0 ? Math.min(dp + 1, 5000) : 1;
        const digits: SigFigDigitToken[] = [];
        for (let i = 0; i < totalDigits; i++) {
            const isLast = i === totalDigits - 1;
            digits.push({
                char: '0',
                role: isLast ? 'zero-placeholder' : 'leading-zero',
                significant: isExact ? false : isLast,
            });
        }
        return {
            raw,
            normalizedInput,
            sign: 1,
            coeff: BIGINT_ZERO,
            exp10: !isExact && Number.isFinite(leastExp) ? leastExp : 0,
            hasDecimalPoint: !isExact && (dp > 0 || hasDecimalPoint),
            isZero: true,
            isExact,
            sigFigs: sf,
            leastSigExp10: leastExp,
            decimalPlaces: dp,
            digits,
            formatted: formatMeasurementStrings(1, BIGINT_ZERO, exp10, sf, leastExp, true),
        };
    }

    const digitStr = coeff.toString();
    const len = digitStr.length;
    let firstNonZero = 0;
    while (firstNonZero < len && digitStr[firstNonZero] === '0') firstNonZero++;
    let lastNonZero = len - 1;
    while (lastNonZero >= 0 && digitStr[lastNonZero] === '0') lastNonZero--;

    const computedLeastExp =
        leastSigExp10Override !== undefined
            ? leastSigExp10Override
            : isExact
              ? -Infinity
              : hasDecimalPoint
                ? exp10
                : exp10 + (len - 1 - lastNonZero);

    const computedSigFigs =
        sigFigsOverride !== undefined
            ? sigFigsOverride
            : isExact
              ? Infinity
              : hasDecimalPoint
                ? len - firstNonZero
                : lastNonZero - firstNonZero + 1;

    const decimalPlaces = isExact
        ? Infinity
        : Number.isFinite(computedLeastExp) && computedLeastExp < 0
          ? -computedLeastExp
          : 0;

    // Build digit breakdown from formatted decimal or mantissa
    const digits: SigFigDigitToken[] = [];
    for (let i = 0; i < len; i++) {
        const ch = digitStr[i];
        const powerOf10 = exp10 + (len - 1 - i);
        if (i < firstNonZero) {
            digits.push({ char: ch, role: 'leading-zero', significant: false });
        } else if (i <= lastNonZero) {
            digits.push({
                char: ch,
                role: ch === '0' ? 'captive-zero' : 'nonzero',
                significant: true,
            });
        } else if (powerOf10 >= computedLeastExp) {
            digits.push({
                char: ch,
                role: 'trailing-zero-decimal',
                significant: true,
            });
        } else {
            digits.push({
                char: ch,
                role: 'trailing-zero-ambiguous',
                significant: false,
            });
        }
    }

    return {
        raw,
        normalizedInput,
        sign: effectiveSign,
        coeff,
        exp10,
        hasDecimalPoint,
        isZero: false,
        isExact,
        sigFigs: computedSigFigs,
        leastSigExp10: computedLeastExp,
        decimalPlaces,
        digits,
        formatted: formatMeasurementStrings(
            effectiveSign,
            coeff,
            exp10,
            computedSigFigs,
            computedLeastExp,
            false
        ),
    };
}

export function parseSigFigNumber(
    raw: string,
    options?: { isExact?: boolean }
): { ok: true; value: ParsedMeasurement } | StemErrorResult {
    const isExact = Boolean(options?.isExact);
    if (!raw || !raw.trim()) {
        return { ok: false, error: 'Please enter a valid number or measurement.' };
    }
    const normalized = normalizeSigFigInputString(raw);
    const match = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(normalized);
    if (!match) {
        return {
            ok: false,
            error: `Invalid number "${raw.trim()}". Use standard decimals (0.00450) or e-notation (1.23e-4).`,
        };
    }

    const signChar = match[1];
    const intPart = match[2] ?? '';
    const fracAfterInt = match[3] ?? '';
    const fracLeadingDot = match[4] ?? '';
    const fracPart = match[3] !== undefined ? fracAfterInt : fracLeadingDot;
    const hasDecimalPoint = normalized.includes('.');
    const explicitExp = match[5] !== undefined ? Number(match[5]) : 0;

    if (!Number.isSafeInteger(explicitExp) || Math.abs(explicitExp) > 1000) {
        return {
            ok: false,
            error: `Exponent out of supported range (|exp| <= 1000) in "${raw.trim()}".`,
        };
    }

    const sign: 1 | -1 = signChar === '-' ? -1 : 1;
    const allDigits = `${intPart}${fracPart}`;
    if (allDigits.length === 0) {
        return { ok: false, error: `Invalid number "${raw.trim()}".` };
    }

    const exp10 = explicitExp - fracPart.length;

    let firstNonZero = 0;
    while (firstNonZero < allDigits.length && allDigits[firstNonZero] === '0') {
        firstNonZero++;
    }

    if (firstNonZero === allDigits.length) {
        // Pure zero
        const leastExp = isExact ? -Infinity : exp10;
        const dp = isExact ? 0 : Math.max(0, -leastExp);
        const digits: SigFigDigitToken[] = [];
        for (let i = 0; i < allDigits.length; i++) {
            const isLast = i === allDigits.length - 1;
            digits.push({
                char: '0',
                role: isLast ? 'zero-placeholder' : 'leading-zero',
                significant: isExact ? false : isLast,
            });
        }
        const formattedZero = formatMeasurementStrings(
            1,
            BIGINT_ZERO,
            exp10,
            isExact ? Infinity : 1,
            leastExp,
            true
        );
        return {
            ok: true,
            value: {
                raw,
                normalizedInput: normalized,
                sign: 1,
                coeff: BIGINT_ZERO,
                exp10: isExact ? 0 : exp10,
                hasDecimalPoint: isExact ? false : hasDecimalPoint,
                isZero: true,
                isExact,
                sigFigs: isExact ? Infinity : 1,
                leastSigExp10: leastExp,
                decimalPlaces: dp,
                digits,
                formatted: formattedZero,
            },
        };
    }

    let lastNonZero = allDigits.length - 1;
    while (lastNonZero >= 0 && allDigits[lastNonZero] === '0') {
        lastNonZero--;
    }

    const lastSigIdx = hasDecimalPoint ? allDigits.length - 1 : lastNonZero;
    const sigFigs = isExact ? Infinity : lastSigIdx - firstNonZero + 1;
    const leastSigExp10 = isExact ? -Infinity : exp10 + (allDigits.length - 1 - lastSigIdx);
    const decimalPlaces = isExact ? Infinity : Math.max(0, -leastSigExp10);

    const digits: SigFigDigitToken[] = [];
    for (let i = 0; i < allDigits.length; i++) {
        const ch = allDigits[i];
        if (i < firstNonZero) {
            digits.push({ char: ch, role: 'leading-zero', significant: false });
        } else if (i <= lastNonZero) {
            digits.push({
                char: ch,
                role: ch === '0' ? 'captive-zero' : 'nonzero',
                significant: true,
            });
        } else if (hasDecimalPoint) {
            digits.push({ char: ch, role: 'trailing-zero-decimal', significant: true });
        } else {
            digits.push({ char: ch, role: 'trailing-zero-ambiguous', significant: false });
        }
    }

    const coeff = BigInt(allDigits.slice(firstNonZero));
    const formatted = formatMeasurementStrings(
        sign,
        coeff,
        exp10,
        sigFigs,
        leastSigExp10,
        false
    );

    return {
        ok: true,
        value: {
            raw,
            normalizedInput: normalized,
            sign,
            coeff,
            exp10,
            hasDecimalPoint,
            isZero: false,
            isExact,
            sigFigs,
            leastSigExp10,
            decimalPlaces,
            digits,
            formatted,
        },
    };
}

interface ExactRationalScalar {
    sign: 1 | -1;
    num: bigint; // non-negative numerator
    den: bigint; // positive denominator
}

function measurementToScalar(m: ParsedMeasurement): ExactRationalScalar {
    if (m.coeff === BIGINT_ZERO) {
        return { sign: 1, num: BIGINT_ZERO, den: BIGINT_ONE };
    }
    if (m.exp10 >= 0) {
        return {
            sign: m.sign,
            num: m.coeff * pow10BigInt(m.exp10),
            den: BIGINT_ONE,
        };
    }
    return {
        sign: m.sign,
        num: m.coeff,
        den: pow10BigInt(-m.exp10),
    };
}

function addScalars(a: ExactRationalScalar, b: ExactRationalScalar): ExactRationalScalar {
    const sa = a.sign === 1 ? a.num : -a.num;
    const sb = b.sign === 1 ? b.num : -b.num;
    const rawNum = sa * b.den + sb * a.den;
    const rawDen = a.den * b.den;
    if (rawNum === BIGINT_ZERO) {
        return { sign: 1, num: BIGINT_ZERO, den: BIGINT_ONE };
    }
    const sign: 1 | -1 = rawNum < BIGINT_ZERO ? -1 : 1;
    const absN = absBigInt(rawNum);
    const g = gcdBigInt(absN, rawDen);
    return { sign, num: absN / g, den: rawDen / g };
}

function mulScalars(a: ExactRationalScalar, b: ExactRationalScalar): ExactRationalScalar {
    if (a.num === BIGINT_ZERO || b.num === BIGINT_ZERO) {
        return { sign: 1, num: BIGINT_ZERO, den: BIGINT_ONE };
    }
    const sign: 1 | -1 = a.sign === b.sign ? 1 : -1;
    const rawN = a.num * b.num;
    const rawD = a.den * b.den;
    const g = gcdBigInt(rawN, rawD);
    return { sign, num: rawN / g, den: rawD / g };
}

function divScalars(a: ExactRationalScalar, b: ExactRationalScalar): ExactRationalScalar {
    if (a.num === BIGINT_ZERO) {
        return { sign: 1, num: BIGINT_ZERO, den: BIGINT_ONE };
    }
    const sign: 1 | -1 = a.sign === b.sign ? 1 : -1;
    const rawN = a.num * b.den;
    const rawD = a.den * b.num;
    const g = gcdBigInt(rawN, rawD);
    return { sign, num: rawN / g, den: rawD / g };
}

function scalarSciExp10(num: bigint, den: bigint): number {
    if (num >= den) {
        return (num / den).toString().length - 1;
    }
    let k = Math.max(1, den.toString().length - num.toString().length);
    while (num * pow10BigInt(k) < den) {
        k++;
    }
    return -k;
}

function roundPositiveRatioToExp10(
    num: bigint,
    den: bigint,
    targetExp10: number,
    mode: SigFigRoundingMode
): bigint {
    if (num === BIGINT_ZERO) return BIGINT_ZERO;
    const scaledNum = targetExp10 < 0 ? num * pow10BigInt(-targetExp10) : num;
    const scaledDen = targetExp10 > 0 ? den * pow10BigInt(targetExp10) : den;
    const q = scaledNum / scaledDen;
    const rem = scaledNum % scaledDen;
    const twiceRem = rem * BIGINT_TWO;
    if (twiceRem > scaledDen) {
        return q + BIGINT_ONE;
    }
    if (twiceRem < scaledDen) {
        return q;
    }
    // Exact halfway tie
    if (mode === 'half-up') {
        return q + BIGINT_ONE;
    }
    return q % BIGINT_TWO === BIGINT_ZERO ? q : q + BIGINT_ONE;
}

function roundScalarToLeastExp10(
    scalar: ExactRationalScalar,
    targetLeastExp10: number,
    mode: SigFigRoundingMode
): ParsedMeasurement {
    if (!Number.isFinite(targetLeastExp10)) {
        // Exact result (including exact zero)
        return formatExactScalarAsMeasurement(scalar);
    }

    if (scalar.num === BIGINT_ZERO) {
        return buildMeasurementFromScaled(
            '0',
            '0',
            1,
            BIGINT_ZERO,
            targetLeastExp10,
            targetLeastExp10 < 0,
            false,
            1,
            targetLeastExp10
        );
    }

    const roundedCoeff = roundPositiveRatioToExp10(scalar.num, scalar.den, targetLeastExp10, mode);
    if (roundedCoeff === BIGINT_ZERO) {
        return buildMeasurementFromScaled(
            '0',
            '0',
            1,
            BIGINT_ZERO,
            targetLeastExp10,
            targetLeastExp10 < 0,
            false,
            1,
            targetLeastExp10
        );
    }

    const sigFigs = roundedCoeff.toString().length;
    const hasDecimal = targetLeastExp10 < 0;
    return buildMeasurementFromScaled(
        '',
        '',
        scalar.sign,
        roundedCoeff,
        targetLeastExp10,
        hasDecimal,
        false,
        sigFigs,
        targetLeastExp10
    );
}

function roundScalarToSigFigs(
    scalar: ExactRationalScalar,
    targetSigFigs: number,
    mode: SigFigRoundingMode
): ParsedMeasurement {
    if (!Number.isFinite(targetSigFigs)) {
        return formatExactScalarAsMeasurement(scalar);
    }
    if (scalar.num === BIGINT_ZERO) {
        const exp = -(targetSigFigs - 1);
        return buildMeasurementFromScaled(
            '0',
            '0',
            1,
            BIGINT_ZERO,
            exp,
            exp < 0,
            false,
            1,
            exp
        );
    }

    const sciExp = scalarSciExp10(scalar.num, scalar.den);
    let leastExp = sciExp - targetSigFigs + 1;
    let roundedCoeff = roundPositiveRatioToExp10(scalar.num, scalar.den, leastExp, mode);
    const threshold = pow10BigInt(targetSigFigs);
    if (roundedCoeff >= threshold) {
        roundedCoeff = roundedCoeff / BIGINT_TEN;
        leastExp += 1;
    }

    return buildMeasurementFromScaled(
        '',
        '',
        scalar.sign,
        roundedCoeff,
        leastExp,
        leastExp < 0,
        false,
        targetSigFigs,
        leastExp
    );
}

function tryExtractExactTerminatingDecimal(
    scalar: ExactRationalScalar,
    maxFracDigits = 60
): { exactInt: bigint; fracLen: number } | null {
    if (scalar.num === BIGINT_ZERO) {
        return { exactInt: BIGINT_ZERO, fracLen: 0 };
    }
    let d = scalar.den;
    let pow2 = 0;
    let pow5 = 0;
    while (d % BIGINT_TWO === BIGINT_ZERO) {
        d /= BIGINT_TWO;
        pow2++;
    }
    while (d % BigInt(5) === BIGINT_ZERO) {
        d /= BigInt(5);
        pow5++;
    }
    const fracLen = Math.max(pow2, pow5);
    if (d !== BIGINT_ONE || fracLen > maxFracDigits) {
        return null;
    }
    const factor =
        pow2 < fracLen
            ? BIGINT_TWO ** BigInt(fracLen - pow2)
            : BigInt(5) ** BigInt(fracLen - pow5);
    return {
        exactInt: scalar.num * factor,
        fracLen,
    };
}

function formatExactScalarAsMeasurement(scalar: ExactRationalScalar): ParsedMeasurement {
    if (scalar.num === BIGINT_ZERO) {
        return buildMeasurementFromScaled('0', '0', 1, BIGINT_ZERO, 0, false, true);
    }
    const exact = tryExtractExactTerminatingDecimal(scalar, 60);
    if (exact) {
        const digitsLen = exact.exactInt.toString().length;
        if (digitsLen <= 60 && Math.max(digitsLen, exact.fracLen) <= 60) {
            return buildMeasurementFromScaled(
                '',
                '',
                scalar.sign,
                exact.exactInt,
                -exact.fracLen,
                exact.fracLen > 0,
                true,
                Infinity,
                -Infinity
            );
        }
    }
    const sciExp = scalarSciExp10(scalar.num, scalar.den);
    let leastExp = sciExp - 11;
    let coeff = roundPositiveRatioToExp10(scalar.num, scalar.den, leastExp, 'half-up');
    while (leastExp < 0 && coeff > BIGINT_ZERO && coeff % BIGINT_TEN === BIGINT_ZERO) {
        coeff /= BIGINT_TEN;
        leastExp += 1;
    }
    return buildMeasurementFromScaled(
        '',
        '',
        scalar.sign,
        coeff,
        leastExp,
        leastExp < 0,
        true,
        Infinity,
        -Infinity
    );
}

function formatUnroundedScalar(scalar: ExactRationalScalar): { decimal: string; eNotation: string } {
    if (scalar.num === BIGINT_ZERO) {
        return { decimal: '0', eNotation: '0e0' };
    }
    const signStr = scalar.sign === -1 ? '-' : '';
    const exact = tryExtractExactTerminatingDecimal(scalar, 60);

    if (exact) {
        const { exactInt, fracLen } = exact;
        const digits = exactInt.toString();
        let decimal: string;
        if (fracLen === 0) {
            decimal = `${signStr}${digits}`;
        } else if (digits.length <= fracLen) {
            decimal = `${signStr}0.${'0'.repeat(fracLen - digits.length)}${digits}`.replace(
                /\.?0+$/,
                ''
            );
        } else {
            const split = digits.length - fracLen;
            decimal = `${signStr}${digits.slice(0, split)}.${digits.slice(split)}`.replace(
                /\.?0+$/,
                ''
            );
        }
        const sciExp = scalarSciExp10(scalar.num, scalar.den);
        const trimmedDigits = digits.replace(/0+$/, '');
        const eMant =
            trimmedDigits.length <= 1
                ? trimmedDigits
                : `${trimmedDigits[0]}.${trimmedDigits.slice(1)}`;
        return { decimal, eNotation: `${signStr}${eMant}e${sciExp}` };
    }

    // Repeating decimal: format to 14 significant digits
    const sciExp = scalarSciExp10(scalar.num, scalar.den);
    const leastExp = sciExp - 13;
    const approx = roundPositiveRatioToExp10(scalar.num, scalar.den, leastExp, 'half-up');
    const formatted = formatMeasurementStrings(
        scalar.sign,
        approx,
        leastExp,
        14,
        leastExp,
        false
    );
    return {
        decimal: `${formatted.decimal}…`,
        eNotation: `${formatted.eNotation}…`,
    };
}

function checkAmbiguityWarning(m: ParsedMeasurement): string | undefined {
    if (m.isZero || m.isExact || !Number.isFinite(m.sigFigs)) return undefined;
    const dec = m.formatted.decimal;
    const reparsed = parseSigFigNumber(dec);
    if (!reparsed.ok) return undefined;
    if (
        reparsed.value.sigFigs !== m.sigFigs ||
        reparsed.value.leastSigExp10 !== m.leastSigExp10
    ) {
        return `Plain decimal "${dec}" shows ${reparsed.value.sigFigs} sig fig${reparsed.value.sigFigs === 1 ? '' : 's'} instead of ${m.sigFigs}. Use "${m.formatted.eNotation}" (WebAssign) or "${m.formatted.scientificUnicode}" to preserve precision.`;
    }
    return undefined;
}

export function roundMeasurementToSigFigs(
    measurement: ParsedMeasurement,
    targetSigFigs: number,
    roundingMode: SigFigRoundingMode = 'half-up'
): SigFigInspectionResult | StemErrorResult {
    if (!Number.isInteger(targetSigFigs) || targetSigFigs < 1 || targetSigFigs > 18) {
        return {
            ok: false,
            error: 'Target significant figures must be a whole number between 1 and 18.',
        };
    }
    const scalar = measurementToScalar(measurement);
    const rounded = roundScalarToSigFigs(scalar, targetSigFigs, roundingMode);
    const ambiguityWarning = checkAmbiguityWarning(rounded);
    return {
        ok: true,
        parsed: measurement,
        rounded,
        targetSigFigs,
        ambiguityWarning,
    };
}

export function roundMeasurementToExp10(
    measurement: ParsedMeasurement,
    targetLeastExp10: number,
    roundingMode: SigFigRoundingMode = 'half-up'
): ParsedMeasurement {
    const scalar = measurementToScalar(measurement);
    return roundScalarToLeastExp10(scalar, targetLeastExp10, roundingMode);
}

export function inspectSigFig(
    raw: string,
    options?: { roundToSigFigs?: number; roundingMode?: SigFigRoundingMode }
): SigFigInspectionResult | StemErrorResult {
    const parsedRes = parseSigFigNumber(raw);
    if (!parsedRes.ok) return parsedRes;
    const parsed = parsedRes.value;

    if (options?.roundToSigFigs !== undefined) {
        return roundMeasurementToSigFigs(
            parsed,
            options.roundToSigFigs,
            options.roundingMode ?? 'half-up'
        );
    }

    return {
        ok: true,
        parsed,
        ambiguityWarning: checkAmbiguityWarning(parsed),
    };
}

export function evaluateSigFigBinary(
    leftRaw: string,
    op: SigFigBinaryOp,
    rightRaw: string,
    options?: {
        leftExact?: boolean;
        rightExact?: boolean;
        roundingMode?: SigFigRoundingMode;
    }
): SigFigCalculationResult | StemErrorResult {
    const leftRes = parseSigFigNumber(leftRaw, { isExact: options?.leftExact });
    if (!leftRes.ok) return leftRes;
    const rightRes = parseSigFigNumber(rightRaw, { isExact: options?.rightExact });
    if (!rightRes.ok) return rightRes;

    const a = leftRes.value;
    const b = rightRes.value;
    const mode = options?.roundingMode ?? 'half-up';

    if (op === '/' && b.isZero) {
        return { ok: false, error: 'Division by zero is undefined.' };
    }

    const sa = measurementToScalar(a);
    const sb = measurementToScalar(b);

    let resultScalar: ExactRationalScalar;
    if (op === '+') resultScalar = addScalars(sa, sb);
    else if (op === '-') resultScalar = addScalars(sa, { sign: sb.sign === 1 ? -1 : 1, num: sb.num, den: sb.den });
    else if (op === '*') resultScalar = mulScalars(sa, sb);
    else resultScalar = divScalars(sa, sb);

    const unrounded = formatUnroundedScalar(resultScalar);
    const opSymbol = op === '*' ? '×' : op === '/' ? '÷' : op;

    if (op === '+' || op === '-') {
        const targetExp = Math.max(a.leastSigExp10, b.leastSigExp10);
        const finalResult = roundScalarToLeastExp10(resultScalar, targetExp, mode);
        const limitingConstraint =
            a.isExact && b.isExact
                ? 'Both inputs are exact constants.'
                : `Align to least precise decimal place (10^${targetExp}, ${Math.max(0, -targetExp)} decimal places).`;
        const step: SigFigStep = {
            expression: `${a.normalizedInput} ${opSymbol} ${b.normalizedInput}`,
            rawValue: unrounded.decimal,
            ruleApplied: a.isExact && b.isExact ? 'exact-constant' : 'add-sub-decimal-places',
            limitingConstraint,
            resultSigFigs: finalResult.sigFigs,
            resultLeastSigExp10: finalResult.leastSigExp10,
            formatted: finalResult.formatted,
        };
        return {
            ok: true,
            mode: 'binary',
            unroundedDecimal: unrounded.decimal,
            unroundedENotation: unrounded.eNotation,
            finalResult,
            ruleUsed: 'add-sub',
            ruleExplanation: `Addition/subtraction keeps the fewest decimal places (least significant position 10^${Number.isFinite(targetExp) ? targetExp : 0}).`,
            steps: [step],
            ambiguityWarning: checkAmbiguityWarning(finalResult),
        };
    }

    const targetSigFigs = Math.min(a.sigFigs, b.sigFigs);
    const finalResult = roundScalarToSigFigs(resultScalar, targetSigFigs, mode);
    const limitingConstraint =
        a.isExact && b.isExact
            ? 'Both inputs are exact constants.'
            : `Limited by fewest significant figures (${targetSigFigs} sig fig${targetSigFigs === 1 ? '' : 's'}).`;
    const step: SigFigStep = {
        expression: `${a.normalizedInput} ${opSymbol} ${b.normalizedInput}`,
        rawValue: unrounded.decimal,
        ruleApplied: a.isExact && b.isExact ? 'exact-constant' : 'mul-div-sig-figs',
        limitingConstraint,
        resultSigFigs: finalResult.sigFigs,
        resultLeastSigExp10: finalResult.leastSigExp10,
        formatted: finalResult.formatted,
    };

    return {
        ok: true,
        mode: 'binary',
        unroundedDecimal: unrounded.decimal,
        unroundedENotation: unrounded.eNotation,
        finalResult,
        ruleUsed: 'mul-div',
        ruleExplanation: `Multiplication/division keeps the fewest significant figures (${Number.isFinite(targetSigFigs) ? targetSigFigs : 'exact'}).`,
        steps: [step],
        ambiguityWarning: checkAmbiguityWarning(finalResult),
    };
}

interface SigFigExprNodeValue {
    scalar: ExactRationalScalar;
    sigFigs: number;
    leastSigExp10: number;
    isExact: boolean;
    lastRule: 'add-sub' | 'mul-div' | 'exact';
}

export function evaluateSigFigExpression(
    expression: string,
    options?: { roundingMode?: SigFigRoundingMode }
): SigFigCalculationResult | StemErrorResult {
    const mode = options?.roundingMode ?? 'half-up';
    const raw = expression.trim().replace(/\u2212/g, '-');
    if (!raw) {
        return { ok: false, error: 'Enter an arithmetic expression such as (12.45 + 0.308) * 2.1.' };
    }

    type ExprToken =
        | { kind: 'num'; raw: string; pos: number }
        | { kind: 'op'; value: '+' | '-' | '*' | '/'; pos: number }
        | { kind: 'lparen'; pos: number }
        | { kind: 'rparen'; pos: number };

    const tokens: ExprToken[] = [];
    let i = 0;
    while (i < raw.length) {
        const ch = raw[i];
        if (/\s/.test(ch)) {
            i++;
            continue;
        }
        if (ch === '(') {
            tokens.push({ kind: 'lparen', pos: i + 1 });
            i++;
            continue;
        }
        if (ch === ')') {
            tokens.push({ kind: 'rparen', pos: i + 1 });
            i++;
            continue;
        }
        if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '×' || ch === '÷') {
            // Check unary +/- before number or '('
            const prev = tokens[tokens.length - 1];
            const isUnaryPos = !prev || prev.kind === 'op' || prev.kind === 'lparen';
            if ((ch === '+' || ch === '-') && isUnaryPos && i + 1 < raw.length && /[\d.]/.test(raw[i + 1])) {
                // Consume as signed number token
            } else {
                const mapped: '+' | '-' | '*' | '/' =
                    ch === '×' ? '*' : ch === '÷' ? '/' : (ch as '+' | '-' | '*' | '/');
                tokens.push({ kind: 'op', value: mapped, pos: i + 1 });
                i++;
                continue;
            }
        }

        // Parse number literal (including commas and e-notation)
        const numMatch = /^([+-]?(?:\d[\d,]*(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)/.exec(raw.slice(i));
        if (!numMatch) {
            return {
                ok: false,
                error: `Unexpected character "${ch}" at position ${i + 1}.`,
            };
        }
        tokens.push({ kind: 'num', raw: numMatch[1], pos: i + 1 });
        i += numMatch[1].length;
    }

    if (tokens.length === 0) {
        return { ok: false, error: 'Expression contains no numbers.' };
    }

    let cursor = 0;
    const steps: SigFigStep[] = [];
    let usedAddSub = false;
    let usedMulDiv = false;

    function peekAddSub(): { kind: 'op'; value: '+' | '-'; pos: number } | null {
        const tok = tokens[cursor];
        if (tok && tok.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
            return { kind: 'op', value: tok.value, pos: tok.pos };
        }
        return null;
    }

    function peekMulDiv(): { kind: 'op'; value: '*' | '/'; pos: number } | null {
        const tok = tokens[cursor];
        if (tok && tok.kind === 'op' && (tok.value === '*' || tok.value === '/')) {
            return { kind: 'op', value: tok.value, pos: tok.pos };
        }
        return null;
    }

    function parseExpr(): SigFigExprNodeValue | StemErrorResult {
        const first = parseTerm();
        if ('ok' in first) return first;
        let left: SigFigExprNodeValue = first;

        let opTok = peekAddSub();
        while (opTok !== null) {
            cursor++;
            const right = parseTerm();
            if ('ok' in right) return right;

            usedAddSub = true;
            const rhsScalar =
                opTok.value === '+'
                    ? right.scalar
                    : {
                          sign: (right.scalar.sign === 1 ? -1 : 1) as 1 | -1,
                          num: right.scalar.num,
                          den: right.scalar.den,
                      };
            const sumScalar = addScalars(left.scalar, rhsScalar);
            const targetExp = Math.max(left.leastSigExp10, right.leastSigExp10);
            const isExact: boolean = left.isExact && right.isExact;
            const roundedPreview = roundScalarToLeastExp10(sumScalar, targetExp, mode);
            const sciExp =
                sumScalar.num === BIGINT_ZERO ? 0 : scalarSciExp10(sumScalar.num, sumScalar.den);
            const effSigFigs: number = isExact
                ? Infinity
                : sumScalar.num === BIGINT_ZERO
                  ? 1
                  : Math.max(1, sciExp - targetExp + 1);

            steps.push({
                expression: `${formatUnroundedScalar(left.scalar).decimal} ${opTok.value} ${formatUnroundedScalar(right.scalar).decimal}`,
                rawValue: formatUnroundedScalar(sumScalar).decimal,
                ruleApplied: isExact ? 'exact-constant' : 'add-sub-decimal-places',
                limitingConstraint: `Keep precision to 10^${Number.isFinite(targetExp) ? targetExp : 0} (carry full precision to next step).`,
                resultSigFigs: effSigFigs,
                resultLeastSigExp10: targetExp,
                formatted: roundedPreview.formatted,
            });

            left = {
                scalar: sumScalar,
                sigFigs: effSigFigs,
                leastSigExp10: targetExp,
                isExact,
                lastRule: isExact ? 'exact' : 'add-sub',
            };
            opTok = peekAddSub();
        }

        return left;
    }

    function parseTerm(): SigFigExprNodeValue | StemErrorResult {
        const first = parseUnary();
        if ('ok' in first) return first;
        let left: SigFigExprNodeValue = first;

        let opTok = peekMulDiv();
        while (opTok !== null) {
            cursor++;
            const right = parseUnary();
            if ('ok' in right) return right;

            if (opTok.value === '/' && right.scalar.num === BIGINT_ZERO) {
                return { ok: false, error: `Division by zero near position ${opTok.pos}.` };
            }

            usedMulDiv = true;
            const prodScalar: ExactRationalScalar =
                opTok.value === '*'
                    ? mulScalars(left.scalar, right.scalar)
                    : divScalars(left.scalar, right.scalar);
            const targetSf = Math.min(left.sigFigs, right.sigFigs);
            const isExact: boolean = left.isExact && right.isExact;
            const roundedPreview = roundScalarToSigFigs(prodScalar, targetSf, mode);
            const sciExp =
                prodScalar.num === BIGINT_ZERO ? 0 : scalarSciExp10(prodScalar.num, prodScalar.den);
            const effLeastExp: number = isExact ? -Infinity : sciExp - targetSf + 1;

            steps.push({
                expression: `${formatUnroundedScalar(left.scalar).decimal} ${opTok.value === '*' ? '×' : '÷'} ${formatUnroundedScalar(right.scalar).decimal}`,
                rawValue: formatUnroundedScalar(prodScalar).decimal,
                ruleApplied: isExact ? 'exact-constant' : 'mul-div-sig-figs',
                limitingConstraint: `Keep ${Number.isFinite(targetSf) ? targetSf : 'exact'} sig fig${targetSf === 1 ? '' : 's'} (carry full precision to next step).`,
                resultSigFigs: targetSf,
                resultLeastSigExp10: effLeastExp,
                formatted: roundedPreview.formatted,
            });

            left = {
                scalar: prodScalar,
                sigFigs: targetSf,
                leastSigExp10: effLeastExp,
                isExact,
                lastRule: isExact ? 'exact' : 'mul-div',
            };
            opTok = peekMulDiv();
        }

        return left;
    }

    function parseUnary(): SigFigExprNodeValue | StemErrorResult {
        const tok = tokens[cursor];
        if (!tok) {
            return { ok: false, error: 'Unexpected end of expression.' };
        }
        if (tok.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
            cursor++;
            const inner = parseUnary();
            if ('ok' in inner) return inner;
            if (tok.value === '-' && inner.scalar.num !== BIGINT_ZERO) {
                return {
                    ...inner,
                    scalar: {
                        ...inner.scalar,
                        sign: inner.scalar.sign === 1 ? -1 : 1,
                    },
                };
            }
            return inner;
        }
        return parsePrimary();
    }

    function parsePrimary(): SigFigExprNodeValue | StemErrorResult {
        const tok = tokens[cursor];
        if (!tok) {
            return { ok: false, error: 'Unexpected end of expression.' };
        }
        if (tok.kind === 'lparen') {
            cursor++;
            const inner = parseExpr();
            if ('ok' in inner) return inner;
            const closeTok = tokens[cursor];
            if (!closeTok || closeTok.kind !== 'rparen') {
                return { ok: false, error: `Missing closing ")" for "(" at position ${tok.pos}.` };
            }
            cursor++;
            return inner;
        }
        if (tok.kind === 'num') {
            cursor++;
            const parsed = parseSigFigNumber(tok.raw);
            if (!parsed.ok) return parsed;
            const m = parsed.value;
            return {
                scalar: measurementToScalar(m),
                sigFigs: m.sigFigs,
                leastSigExp10: m.leastSigExp10,
                isExact: m.isExact,
                lastRule: 'exact',
            };
        }
        return { ok: false, error: `Unexpected token at position ${tok.pos}.` };
    }

    const evalRes = parseExpr();
    if ('ok' in evalRes) return evalRes;
    if (cursor < tokens.length) {
        return {
            ok: false,
            error: `Unexpected token near position ${tokens[cursor].pos}.`,
        };
    }

    const unrounded = formatUnroundedScalar(evalRes.scalar);
    const finalResult =
        evalRes.lastRule === 'add-sub'
            ? roundScalarToLeastExp10(evalRes.scalar, evalRes.leastSigExp10, mode)
            : roundScalarToSigFigs(evalRes.scalar, evalRes.sigFigs, mode);

    const ruleUsed: 'add-sub' | 'mul-div' | 'mixed' =
        usedAddSub && usedMulDiv ? 'mixed' : usedAddSub ? 'add-sub' : 'mul-div';

    const ruleExplanation =
        ruleUsed === 'mixed'
            ? 'Mixed operations carry full unrounded precision between intermediate steps and round once at the final step (IUPAC convention).'
            : ruleUsed === 'add-sub'
              ? 'Addition/subtraction aligns to the least precise decimal place.'
              : 'Multiplication/division retains the fewest significant figures.';

    return {
        ok: true,
        mode: 'expression',
        unroundedDecimal: unrounded.decimal,
        unroundedENotation: unrounded.eNotation,
        finalResult,
        ruleUsed,
        ruleExplanation,
        steps,
        ambiguityWarning: checkAmbiguityWarning(finalResult),
    };
}

// ============================================================================
// SECTION B — EXACT RATIONAL RREF MATRIX ENGINE
// ============================================================================

export interface Rational {
    num: bigint;
    den: bigint;
}

export interface RrefStep {
    stepNumber: number;
    operationType: 'initial' | 'swap' | 'scale' | 'eliminate';
    operationText: string;
    operationLatex: string;
    pivotRow: number | null;
    pivotCol: number | null;
    targetRow: number | null;
    matrix: Rational[][];
    formattedMatrix: string[][];
}

export interface RrefResult {
    ok: true;
    rows: number;
    cols: number;
    isAugmented: boolean;
    initialMatrix: Rational[][];
    rrefMatrix: Rational[][];
    formattedRref: string[][];
    steps: RrefStep[];
    pivotCols: number[];
    freeCols: number[];
    rank: number;
    coefficientRank: number;
    nullity: number;
    systemStatus?: 'unique' | 'infinite' | 'inconsistent';
    solutionSummary?: string[];
    latex: {
        initial: string;
        rref: string;
        rrefPmatrix: string;
    };
}

export function makeRational(num: bigint, den: bigint = BIGINT_ONE): Rational {
    if (den === BIGINT_ZERO) {
        throw new Error('Division by zero in Rational denominator.');
    }
    if (num === BIGINT_ZERO) {
        return { num: BIGINT_ZERO, den: BIGINT_ONE };
    }
    const sign = den < BIGINT_ZERO ? -BIGINT_ONE : BIGINT_ONE;
    const sNum = num * sign;
    const sDen = absBigInt(den);
    const g = gcdBigInt(sNum, sDen);
    return {
        num: sNum / g,
        den: sDen / g,
    };
}

function addRational(a: Rational, b: Rational): Rational {
    return makeRational(a.num * b.den + b.num * a.den, a.den * b.den);
}

function subRational(a: Rational, b: Rational): Rational {
    return makeRational(a.num * b.den - b.num * a.den, a.den * b.den);
}

function mulRational(a: Rational, b: Rational): Rational {
    if (a.num === BIGINT_ZERO || b.num === BIGINT_ZERO) {
        return { num: BIGINT_ZERO, den: BIGINT_ONE };
    }
    return makeRational(a.num * b.num, a.den * b.den);
}

function divRational(a: Rational, b: Rational): Rational {
    if (b.num === BIGINT_ZERO) {
        throw new Error('Division by zero.');
    }
    return makeRational(a.num * b.den, a.den * b.num);
}

export function parseRational(raw: string): { ok: true; value: Rational } | StemErrorResult {
    const cleaned = raw.trim().replace(/\u2212/g, '-');
    if (!cleaned) {
        return { ok: false, error: 'Cell is empty.' };
    }

    if (cleaned.includes('/')) {
        const parts = cleaned.split('/');
        if (parts.length !== 2) {
            return { ok: false, error: `Invalid fraction "${raw.trim()}".` };
        }
        const nRes = parseDecimalOrIntToRational(parts[0].trim());
        const dRes = parseDecimalOrIntToRational(parts[1].trim());
        if (!nRes.ok) return nRes;
        if (!dRes.ok) return dRes;
        if (dRes.value.num === BIGINT_ZERO) {
            return { ok: false, error: `Division by zero in "${raw.trim()}".` };
        }
        return { ok: true, value: divRational(nRes.value, dRes.value) };
    }

    return parseDecimalOrIntToRational(cleaned);
}

function parseDecimalOrIntToRational(cleaned: string): { ok: true; value: Rational } | StemErrorResult {
    const match = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(cleaned);
    if (!match) {
        return { ok: false, error: `Invalid number "${cleaned}".` };
    }
    const sign = match[1] === '-' ? -BIGINT_ONE : BIGINT_ONE;
    const intPart = match[2] ?? '';
    const fracPart = match[3] !== undefined ? match[3] : match[4] ?? '';
    const explicitExp = match[5] !== undefined ? Number(match[5]) : 0;
    if (!Number.isSafeInteger(explicitExp) || Math.abs(explicitExp) > 200) {
        return { ok: false, error: `Exponent out of range in "${cleaned}".` };
    }
    const digits = `${intPart}${fracPart}`;
    const coeff = BigInt(digits);
    const exp10 = explicitExp - fracPart.length;
    if (coeff === BIGINT_ZERO) {
        return { ok: true, value: makeRational(BIGINT_ZERO) };
    }
    if (exp10 >= 0) {
        return { ok: true, value: makeRational(sign * coeff * pow10BigInt(exp10), BIGINT_ONE) };
    }
    return { ok: true, value: makeRational(sign * coeff, pow10BigInt(-exp10)) };
}

export function formatRational(r: Rational): string {
    if (r.num === BIGINT_ZERO) return '0';
    if (r.den === BIGINT_ONE) return r.num.toString();
    return `${r.num.toString()}/${r.den.toString()}`;
}

export function formatRationalLatex(r: Rational): string {
    if (r.num === BIGINT_ZERO) return '0';
    if (r.den === BIGINT_ONE) return r.num.toString();
    const neg = r.num < BIGINT_ZERO;
    const absN = absBigInt(r.num).toString();
    return `${neg ? '-' : ''}\\frac{${absN}}{${r.den.toString()}}`;
}

function formatMatrixGrid(mat: Rational[][]): string[][] {
    return mat.map((row) => row.map((cell) => formatRational(cell)));
}

function cloneRationalMatrix(mat: Rational[][]): Rational[][] {
    return mat.map((row) => row.map((cell) => ({ num: cell.num, den: cell.den })));
}

function matrixToLatex(
    mat: Rational[][],
    isAugmented: boolean,
    env: 'bmatrix' | 'pmatrix'
): string {
    const cols = mat[0]?.length ?? 0;
    const body = mat
        .map((row) => row.map((cell) => formatRationalLatex(cell)).join(' & '))
        .join(' \\\\\n  ');

    if (isAugmented && cols >= 2) {
        const colSpec = `${'c'.repeat(cols - 1)}|c`;
        const open = env === 'pmatrix' ? '\\left(' : '\\left[';
        const close = env === 'pmatrix' ? '\\right)' : '\\right]';
        return `${open}\\begin{array}{${colSpec}}\n  ${body}\n\\end{array}${close}`;
    }

    return `\\begin{${env}}\n  ${body}\n\\end{${env}}`;
}

export function parseMatrixText(
    rawText: string
): { ok: true; matrix: string[][]; rows: number; cols: number } | StemErrorResult {
    let text = rawText.trim();
    if (!text) {
        return { ok: false, error: 'Paste matrix rows first (e.g. 2, 1, -1, 8).' };
    }

    // Strip common LaTeX matrix wrappers
    text = text
        .replace(/\\left\s*[\[(]/g, '')
        .replace(/\\right\s*[\])]/g, '')
        .replace(/\\begin\{(?:bmatrix|pmatrix|matrix|vmatrix|array)\}(?:\{[^}]*\})?/g, '')
        .replace(/\\end\{(?:bmatrix|pmatrix|matrix|vmatrix|array)\}/g, '')
        .trim();

    // Check Python/MATLAB style nested brackets [[1,2],[3,4]]
    const isBracketRows = text.startsWith('[') && text.endsWith(']') && text.includes('],');
    if (isBracketRows) {
        text = text.slice(1, -1).replace(/\],\s*\[/g, '\n');
    } else if (text.startsWith('[') && text.endsWith(']')) {
        text = text.slice(1, -1);
    }

    // Split rows by newline, '\\\\', or ';' (when ';' separates rows)
    const rawLines = text
        .replace(/\\\\/g, '\n')
        .replace(/;/g, '\n')
        .split(/\r?\n/)
        .map((l) => l.trim().replace(/^\[|\]$/g, '').trim())
        .filter((l) => l.length > 0);

    if (rawLines.length === 0) {
        return { ok: false, error: 'No matrix rows found.' };
    }

    const matrix: string[][] = [];
    let expectedCols = -1;

    for (let r = 0; r < rawLines.length; r++) {
        const line = rawLines[r];
        const cells = (
            line.includes('&')
                ? line.split('&')
                : line.includes(',')
                  ? line.split(',')
                  : line.split(/\s+/)
        )
            .map((c) => c.trim())
            .filter((c) => c.length > 0);

        if (cells.length === 0) {
            return { ok: false, error: `Row ${r + 1} is empty.` };
        }
        if (expectedCols === -1) {
            expectedCols = cells.length;
        } else if (cells.length !== expectedCols) {
            return {
                ok: false,
                error: `Ragged matrix: row 1 has ${expectedCols} columns, but row ${r + 1} has ${cells.length}.`,
            };
        }
        matrix.push(cells);
    }

    if (matrix.length > 8 || expectedCols > 9) {
        return {
            ok: false,
            error: `Matrix size ${matrix.length}×${expectedCols} exceeds maximum supported dimensions (8 rows × 9 columns).`,
        };
    }

    return { ok: true, matrix, rows: matrix.length, cols: expectedCols };
}

export function computeRref(
    rawGrid: string[][],
    options?: { isAugmented?: boolean }
): RrefResult | StemErrorResult {
    const isAugmented = options?.isAugmented ?? true;
    const rows = rawGrid.length;
    const cols = rawGrid[0]?.length ?? 0;

    if (rows < 1 || rows > 8 || cols < 1 || cols > 9) {
        return {
            ok: false,
            error: 'Matrix dimensions must be between 1×1 and 8×9.',
        };
    }

    const initialMatrix: Rational[][] = [];
    for (let r = 0; r < rows; r++) {
        if (rawGrid[r].length !== cols) {
            return {
                ok: false,
                error: `Row ${r + 1} has ${rawGrid[r].length} columns (expected ${cols}).`,
            };
        }
        const parsedRow: Rational[] = [];
        for (let c = 0; c < cols; c++) {
            const cellRes = parseRational(rawGrid[r][c] ?? '');
            if (!cellRes.ok) {
                return {
                    ok: false,
                    error: `Row ${r + 1}, Col ${c + 1}: ${cellRes.error}`,
                };
            }
            parsedRow.push(cellRes.value);
        }
        initialMatrix.push(parsedRow);
    }

    const mat = cloneRationalMatrix(initialMatrix);
    const steps: RrefStep[] = [
        {
            stepNumber: 0,
            operationType: 'initial',
            operationText: 'Initial matrix',
            operationLatex: '\\text{Initial matrix}',
            pivotRow: null,
            pivotCol: null,
            targetRow: null,
            matrix: cloneRationalMatrix(mat),
            formattedMatrix: formatMatrixGrid(mat),
        },
    ];

    const pivotCols: number[] = [];
    let lead = 0;
    let r = 0;

    while (r < rows && lead < cols) {
        let i = r;
        while (i < rows && mat[i][lead].num === BIGINT_ZERO) {
            i++;
        }
        if (i === rows) {
            lead++;
            continue;
        }

        if (i !== r) {
            const tmp = mat[r];
            mat[r] = mat[i];
            mat[i] = tmp;
            steps.push({
                stepNumber: steps.length,
                operationType: 'swap',
                operationText: `R${toSubscript(r + 1)} ↔ R${toSubscript(i + 1)}`,
                operationLatex: `R_{${r + 1}} \\leftrightarrow R_{${i + 1}}`,
                pivotRow: r,
                pivotCol: lead,
                targetRow: i,
                matrix: cloneRationalMatrix(mat),
                formattedMatrix: formatMatrixGrid(mat),
            });
        }

        const pivotVal = mat[r][lead];
        if (pivotVal.num !== BIGINT_ONE || pivotVal.den !== BIGINT_ONE) {
            const inv = divRational(makeRational(BIGINT_ONE), pivotVal);
            for (let c = 0; c < cols; c++) {
                mat[r][c] = mulRational(mat[r][c], inv);
            }
            const invStr = inv.den === BIGINT_ONE ? inv.num.toString() : `(${formatRational(inv)})`;
            steps.push({
                stepNumber: steps.length,
                operationType: 'scale',
                operationText: `R${toSubscript(r + 1)} ← ${invStr}·R${toSubscript(r + 1)}`,
                operationLatex: `R_{${r + 1}} \\leftarrow ${formatRationalLatex(inv)} R_{${r + 1}}`,
                pivotRow: r,
                pivotCol: lead,
                targetRow: r,
                matrix: cloneRationalMatrix(mat),
                formattedMatrix: formatMatrixGrid(mat),
            });
        }

        for (let k = 0; k < rows; k++) {
            if (k === r || mat[k][lead].num === BIGINT_ZERO) continue;
            const factor = mat[k][lead];
            for (let c = 0; c < cols; c++) {
                mat[k][c] = subRational(mat[k][c], mulRational(factor, mat[r][c]));
            }
            const isNeg = factor.num < BIGINT_ZERO;
            const absF = makeRational(absBigInt(factor.num), factor.den);
            const coeffText =
                absF.num === BIGINT_ONE && absF.den === BIGINT_ONE
                    ? ''
                    : absF.den === BIGINT_ONE
                      ? `${absF.num.toString()}·`
                      : `(${formatRational(absF)})·`;
            const coeffLatex =
                absF.num === BIGINT_ONE && absF.den === BIGINT_ONE
                    ? ''
                    : `${formatRationalLatex(absF)} `;

            steps.push({
                stepNumber: steps.length,
                operationType: 'eliminate',
                operationText: `R${toSubscript(k + 1)} ← R${toSubscript(k + 1)} ${isNeg ? '+' : '-'} ${coeffText}R${toSubscript(r + 1)}`,
                operationLatex: `R_{${k + 1}} \\leftarrow R_{${k + 1}} ${isNeg ? '+' : '-'} ${coeffLatex}R_{${r + 1}}`,
                pivotRow: r,
                pivotCol: lead,
                targetRow: k,
                matrix: cloneRationalMatrix(mat),
                formattedMatrix: formatMatrixGrid(mat),
            });
        }

        pivotCols.push(lead);
        r++;
        lead++;
    }

    const variableCount = isAugmented && cols >= 2 ? cols - 1 : cols;
    const pivotSet = new Set(pivotCols);
    const freeCols: number[] = [];
    for (let c = 0; c < variableCount; c++) {
        if (!pivotSet.has(c)) freeCols.push(c);
    }
    const coefficientRank = pivotCols.filter((p) => p < variableCount).length;
    const rank = pivotCols.length;
    const nullity = variableCount - coefficientRank;

    let systemStatus: 'unique' | 'infinite' | 'inconsistent' | undefined;
    let solutionSummary: string[] | undefined;

    if (isAugmented && cols >= 2) {
        if (pivotSet.has(cols - 1)) {
            systemStatus = 'inconsistent';
            solutionSummary = ['No solution (inconsistent row [0 … 0 | 1])'];
        } else if (freeCols.length === 0) {
            systemStatus = 'unique';
            solutionSummary = pivotCols.map((pCol, rowIdx) => {
                const rhs = mat[rowIdx][cols - 1];
                return `x${toSubscript(pCol + 1)} = ${formatRational(rhs)}`;
            });
        } else {
            systemStatus = 'infinite';
            const lines: string[] = [];
            const rowByPivot = new Map<number, number>();
            pivotCols.forEach((pCol, idx) => rowByPivot.set(pCol, idx));

            for (let c = 0; c < variableCount; c++) {
                const varLabel = `x${toSubscript(c + 1)}`;
                if (!rowByPivot.has(c)) {
                    lines.push(`${varLabel} is free (∈ ℝ)`);
                    continue;
                }
                const rowIdx = rowByPivot.get(c)!;
                const rhs = mat[rowIdx][cols - 1];
                const terms: string[] = [];
                if (rhs.num !== BIGINT_ZERO) {
                    terms.push(formatRational(rhs));
                }
                for (const fCol of freeCols) {
                    const entry = mat[rowIdx][fCol];
                    if (entry.num === BIGINT_ZERO) continue;
                    // Moving entry * x_f to RHS flips sign: -entry
                    const coeff = makeRational(-entry.num, entry.den);
                    const isNeg = coeff.num < BIGINT_ZERO;
                    const absC = makeRational(absBigInt(coeff.num), coeff.den);
                    const absStr =
                        absC.num === BIGINT_ONE && absC.den === BIGINT_ONE
                            ? ''
                            : absC.den === BIGINT_ONE
                              ? absC.num.toString()
                              : `(${formatRational(absC)})`;
                    const freeVar = `x${toSubscript(fCol + 1)}`;
                    if (terms.length === 0) {
                        terms.push(`${isNeg ? '-' : ''}${absStr}${freeVar}`);
                    } else {
                        terms.push(`${isNeg ? ' - ' : ' + '}${absStr}${freeVar}`);
                    }
                }
                lines.push(`${varLabel} = ${terms.length > 0 ? terms.join('') : '0'}`);
            }
            solutionSummary = lines;
        }
    }

    return {
        ok: true,
        rows,
        cols,
        isAugmented,
        initialMatrix,
        rrefMatrix: mat,
        formattedRref: formatMatrixGrid(mat),
        steps,
        pivotCols,
        freeCols,
        rank,
        coefficientRank,
        nullity,
        systemStatus,
        solutionSummary,
        latex: {
            initial: matrixToLatex(initialMatrix, isAugmented, 'bmatrix'),
            rref: matrixToLatex(mat, isAugmented, 'bmatrix'),
            rrefPmatrix: matrixToLatex(mat, isAugmented, 'pmatrix'),
        },
    };
}

// ============================================================================
// SECTION C — SHARED BOOLEAN AST PARSER & TRUTH TABLE ENGINE
// ============================================================================

export type BooleanOp =
    | 'NOT'
    | 'AND'
    | 'NAND'
    | 'OR'
    | 'NOR'
    | 'XOR'
    | 'XNOR'
    | 'IMPLIES'
    | 'IFF';

export type BooleanAst =
    | { type: 'const'; value: boolean }
    | { type: 'var'; name: string }
    | { type: 'unary'; op: 'NOT'; operand: BooleanAst }
    | { type: 'binary'; op: Exclude<BooleanOp, 'NOT'>; left: BooleanAst; right: BooleanAst };

export interface BooleanParseOptions {
    /** Default true (T/F are TRUE/FALSE). K-Map sets false so A..F variables work. */
    treatTFAsConstants?: boolean;
    /** Default false. When true, single-letter adjacency like A'B + AB' parses as AND. */
    implicitAnd?: boolean;
    /** Default 6 (64 rows). */
    maxVariables?: number;
}

export interface TruthTableColumn {
    id: string;
    labelUnicode: string;
    labelLatex: string;
    labelAscii: string;
    isFinal: boolean;
    ast: BooleanAst;
}

export interface TruthTableRow {
    index: number;
    assignments: Record<string, boolean>;
    subValues: boolean[];
    output: boolean;
}

export interface TruthTableResult {
    ok: true;
    ast: BooleanAst;
    variables: string[];
    formatted: {
        unicode: string;
        latex: string;
        ascii: string;
    };
    subColumns: TruthTableColumn[];
    rows: TruthTableRow[];
    minterms: number[];
    maxterms: number[];
    classification: 'tautology' | 'contradiction' | 'contingency';
    canonicalSop: string;
    canonicalPos: string;
    latexTable: string;
}

type BoolTokenKind =
    | 'CONST'
    | 'VAR'
    | 'NOT'
    | 'POST_NOT'
    | 'AND'
    | 'NAND'
    | 'XOR'
    | 'XNOR'
    | 'OR'
    | 'NOR'
    | 'IMPLIES'
    | 'IFF'
    | 'LPAREN'
    | 'RPAREN';

interface BoolToken {
    kind: BoolTokenKind;
    value?: string | boolean;
    pos: number;
}

const BOOL_KEYWORDS = new Set([
    'NOT',
    'AND',
    'NAND',
    'XOR',
    'XNOR',
    'OR',
    'NOR',
    'IMPLIES',
    'IFF',
    'TRUE',
    'FALSE',
]);

export function parseBooleanExpression(
    input: string,
    options?: BooleanParseOptions
): { ok: true; ast: BooleanAst; variables: string[] } | StemErrorResult {
    const treatTFAsConstants = options?.treatTFAsConstants ?? true;
    const implicitAnd = options?.implicitAnd ?? false;
    const maxVariables = options?.maxVariables ?? 6;

    const trimmed = input.trim();
    if (!trimmed) {
        return { ok: false, error: 'Please enter a Boolean expression (e.g. (P -> Q) & P).' };
    }

    const rawTokens: BoolToken[] = [];
    let i = 0;

    while (i < trimmed.length) {
        const ch = trimmed[i];
        if (/\s/.test(ch)) {
            i++;
            continue;
        }
        const pos = i + 1;

        if (trimmed.startsWith('<->', i) || trimmed.startsWith('<=>', i)) {
            rawTokens.push({ kind: 'IFF', pos });
            i += 3;
            continue;
        }
        if (trimmed.startsWith('->', i) || trimmed.startsWith('=>', i)) {
            rawTokens.push({ kind: 'IMPLIES', pos });
            i += 2;
            continue;
        }
        if (trimmed.startsWith('&&', i)) {
            rawTokens.push({ kind: 'AND', pos });
            i += 2;
            continue;
        }
        if (trimmed.startsWith('||', i)) {
            rawTokens.push({ kind: 'OR', pos });
            i += 2;
            continue;
        }
        if (trimmed.startsWith('!=', i)) {
            rawTokens.push({ kind: 'XOR', pos });
            i += 2;
            continue;
        }

        if (ch === '(' || ch === '[') {
            rawTokens.push({ kind: 'LPAREN', pos });
            i++;
            continue;
        }
        if (ch === ')' || ch === ']') {
            rawTokens.push({ kind: 'RPAREN', pos });
            i++;
            continue;
        }
        if (ch === '!' || ch === '~' || ch === '¬') {
            rawTokens.push({ kind: 'NOT', pos });
            i++;
            continue;
        }
        if (ch === "'" || ch === '’') {
            rawTokens.push({ kind: 'POST_NOT', pos });
            i++;
            continue;
        }
        if (ch === '&' || ch === '^' || ch === '∧' || ch === '*' || ch === '·') {
            rawTokens.push({ kind: 'AND', pos });
            i++;
            continue;
        }
        if (ch === '↑') {
            rawTokens.push({ kind: 'NAND', pos });
            i++;
            continue;
        }
        if (ch === '⊕') {
            rawTokens.push({ kind: 'XOR', pos });
            i++;
            continue;
        }
        if (ch === '⊙') {
            rawTokens.push({ kind: 'XNOR', pos });
            i++;
            continue;
        }
        if (ch === '|' || ch === '∨' || ch === '+') {
            rawTokens.push({ kind: 'OR', pos });
            i++;
            continue;
        }
        if (ch === '↓') {
            rawTokens.push({ kind: 'NOR', pos });
            i++;
            continue;
        }
        if (ch === '→') {
            rawTokens.push({ kind: 'IMPLIES', pos });
            i++;
            continue;
        }
        if (ch === '↔') {
            rawTokens.push({ kind: 'IFF', pos });
            i++;
            continue;
        }
        if (ch === '⊤' || ch === '1') {
            rawTokens.push({ kind: 'CONST', value: true, pos });
            i++;
            continue;
        }
        if (ch === '⊥' || ch === '0') {
            rawTokens.push({ kind: 'CONST', value: false, pos });
            i++;
            continue;
        }

        if (ch === '\\') {
            const latexMatch =
                /^\\(top|bot|neg|land|uparrow|lor|downarrow|oplus|odot|rightarrow|leftrightarrow)(?![A-Za-z])/.exec(
                    trimmed.slice(i)
                );
            if (latexMatch) {
                const cmd = latexMatch[1];
                if (cmd === 'top') rawTokens.push({ kind: 'CONST', value: true, pos });
                else if (cmd === 'bot') rawTokens.push({ kind: 'CONST', value: false, pos });
                else if (cmd === 'neg') rawTokens.push({ kind: 'NOT', pos });
                else if (cmd === 'land') rawTokens.push({ kind: 'AND', pos });
                else if (cmd === 'uparrow') rawTokens.push({ kind: 'NAND', pos });
                else if (cmd === 'lor') rawTokens.push({ kind: 'OR', pos });
                else if (cmd === 'downarrow') rawTokens.push({ kind: 'NOR', pos });
                else if (cmd === 'oplus') rawTokens.push({ kind: 'XOR', pos });
                else if (cmd === 'odot') rawTokens.push({ kind: 'XNOR', pos });
                else if (cmd === 'rightarrow') rawTokens.push({ kind: 'IMPLIES', pos });
                else if (cmd === 'leftrightarrow') rawTokens.push({ kind: 'IFF', pos });
                i += latexMatch[0].length;
                continue;
            }
        }

        if (/[A-Za-z_]/.test(ch)) {
            let end = i + 1;
            while (end < trimmed.length && /[A-Za-z0-9_]/.test(trimmed[end])) {
                end++;
            }
            const word = trimmed.slice(i, end);
            const upper = word.toUpperCase();

            if (BOOL_KEYWORDS.has(upper)) {
                if (upper === 'TRUE') rawTokens.push({ kind: 'CONST', value: true, pos });
                else if (upper === 'FALSE') rawTokens.push({ kind: 'CONST', value: false, pos });
                else rawTokens.push({ kind: upper as BoolTokenKind, pos });
            } else if (treatTFAsConstants && upper === 'T') {
                rawTokens.push({ kind: 'CONST', value: true, pos });
            } else if (treatTFAsConstants && upper === 'F') {
                rawTokens.push({ kind: 'CONST', value: false, pos });
            } else if (implicitAnd && /^[A-Za-z]{2,}$/.test(word)) {
                for (let k = 0; k < word.length; k++) {
                    rawTokens.push({ kind: 'VAR', value: word[k], pos: pos + k });
                }
            } else {
                rawTokens.push({ kind: 'VAR', value: word, pos });
            }
            i = end;
            continue;
        }

        return {
            ok: false,
            error: `Unexpected character "${ch}" at column ${pos}.`,
        };
    }

    // Insert implicit AND tokens if enabled
    const tokens: BoolToken[] = [];
    const endsOperand = (k: BoolTokenKind) =>
        k === 'VAR' || k === 'CONST' || k === 'RPAREN' || k === 'POST_NOT';
    const startsOperand = (k: BoolTokenKind) =>
        k === 'VAR' || k === 'CONST' || k === 'LPAREN' || k === 'NOT';

    for (let idx = 0; idx < rawTokens.length; idx++) {
        const cur = rawTokens[idx];
        if (implicitAnd && tokens.length > 0) {
            const prev = tokens[tokens.length - 1];
            if (endsOperand(prev.kind) && startsOperand(cur.kind)) {
                tokens.push({ kind: 'AND', pos: cur.pos });
            }
        }
        tokens.push(cur);
    }

    let cursor = 0;
    const varSet = new Set<string>();

    function peek(): BoolToken | undefined {
        return tokens[cursor];
    }

    function parseIff(): BooleanAst | StemErrorResult {
        let left = parseImplies();
        if ('ok' in left) return left;
        while (peek()?.kind === 'IFF') {
            cursor++;
            const right = parseImplies();
            if ('ok' in right) return right;
            left = { type: 'binary', op: 'IFF', left, right };
        }
        return left;
    }

    function parseImplies(): BooleanAst | StemErrorResult {
        const left = parseOr();
        if ('ok' in left) return left;
        if (peek()?.kind === 'IMPLIES') {
            cursor++;
            // Right-associative!
            const right = parseImplies();
            if ('ok' in right) return right;
            return { type: 'binary', op: 'IMPLIES', left, right };
        }
        return left;
    }

    function parseOr(): BooleanAst | StemErrorResult {
        let left = parseXor();
        if ('ok' in left) return left;
        while (peek()?.kind === 'OR' || peek()?.kind === 'NOR') {
            const op = peek()!.kind as 'OR' | 'NOR';
            cursor++;
            const right = parseXor();
            if ('ok' in right) return right;
            left = { type: 'binary', op, left, right };
        }
        return left;
    }

    function parseXor(): BooleanAst | StemErrorResult {
        let left = parseAnd();
        if ('ok' in left) return left;
        while (peek()?.kind === 'XOR' || peek()?.kind === 'XNOR') {
            const op = peek()!.kind as 'XOR' | 'XNOR';
            cursor++;
            const right = parseAnd();
            if ('ok' in right) return right;
            left = { type: 'binary', op, left, right };
        }
        return left;
    }

    function parseAnd(): BooleanAst | StemErrorResult {
        let left = parsePrefix();
        if ('ok' in left) return left;
        while (peek()?.kind === 'AND' || peek()?.kind === 'NAND') {
            const op = peek()!.kind as 'AND' | 'NAND';
            cursor++;
            const right = parsePrefix();
            if ('ok' in right) return right;
            left = { type: 'binary', op, left, right };
        }
        return left;
    }

    function parsePrefix(): BooleanAst | StemErrorResult {
        if (peek()?.kind === 'NOT') {
            cursor++;
            const operand = parsePrefix();
            if ('ok' in operand) return operand;
            return { type: 'unary', op: 'NOT', operand };
        }
        return parsePostfix();
    }

    function parsePostfix(): BooleanAst | StemErrorResult {
        let node = parsePrimary();
        if ('ok' in node) return node;
        while (peek()?.kind === 'POST_NOT') {
            cursor++;
            node = { type: 'unary', op: 'NOT', operand: node };
        }
        return node;
    }

    function parsePrimary(): BooleanAst | StemErrorResult {
        const tok = peek();
        if (!tok) {
            return { ok: false, error: 'Unexpected end of Boolean expression.' };
        }
        if (tok.kind === 'LPAREN') {
            cursor++;
            const inner = parseIff();
            if ('ok' in inner) return inner;
            const close = peek();
            if (!close || close.kind !== 'RPAREN') {
                return {
                    ok: false,
                    error: `Missing closing ")" for "(" at column ${tok.pos}.`,
                };
            }
            cursor++;
            return inner;
        }
        if (tok.kind === 'CONST') {
            cursor++;
            return { type: 'const', value: Boolean(tok.value) };
        }
        if (tok.kind === 'VAR') {
            cursor++;
            const name = String(tok.value);
            varSet.add(name);
            return { type: 'var', name };
        }
        return {
            ok: false,
            error: `Expected a variable or "(" near column ${tok.pos}.`,
        };
    }

    const ast = parseIff();
    if ('ok' in ast) return ast;
    if (cursor < tokens.length) {
        return {
            ok: false,
            error: `Unexpected token near column ${tokens[cursor].pos}. Check operators and parentheses.`,
        };
    }

    const variables = Array.from(varSet).sort((a, b) => a.localeCompare(b));
    if (variables.length > maxVariables) {
        return {
            ok: false,
            error: `Too many variables (${variables.length}: ${variables.join(', ')}). Maximum supported is ${maxVariables} variables (${1 << maxVariables} rows).`,
        };
    }

    return { ok: true, ast, variables };
}

export function evaluateBooleanAst(ast: BooleanAst, env: Record<string, boolean>): boolean {
    switch (ast.type) {
        case 'const':
            return ast.value;
        case 'var':
            return Boolean(env[ast.name]);
        case 'unary':
            return !evaluateBooleanAst(ast.operand, env);
        case 'binary': {
            const l = evaluateBooleanAst(ast.left, env);
            const r = evaluateBooleanAst(ast.right, env);
            switch (ast.op) {
                case 'AND':
                    return l && r;
                case 'NAND':
                    return !(l && r);
                case 'OR':
                    return l || r;
                case 'NOR':
                    return !(l || r);
                case 'XOR':
                    return l !== r;
                case 'XNOR':
                    return l === r;
                case 'IMPLIES':
                    return !l || r;
                case 'IFF':
                    return l === r;
            }
        }
    }
}

function opPrecedence(op: BooleanOp): number {
    switch (op) {
        case 'NOT':
            return 6;
        case 'AND':
        case 'NAND':
            return 5;
        case 'XOR':
        case 'XNOR':
            return 4;
        case 'OR':
        case 'NOR':
            return 3;
        case 'IMPLIES':
            return 2;
        case 'IFF':
            return 1;
    }
}

export function formatBooleanAst(
    ast: BooleanAst,
    style: 'unicode' | 'latex' | 'ascii'
): string {
    const formatNode = (node: BooleanAst, parentPrec: number, isRightChild: boolean, parentOp?: BooleanOp): string => {
        if (node.type === 'const') {
            if (style === 'latex') return node.value ? '\\top' : '\\bot';
            if (style === 'unicode') return node.value ? '⊤' : '⊥';
            return node.value ? 'TRUE' : 'FALSE';
        }
        if (node.type === 'var') {
            return node.name;
        }
        if (node.type === 'unary') {
            const prec = opPrecedence('NOT');
            const inner = formatNode(node.operand, prec, false, 'NOT');
            if (style === 'latex') return `\\neg ${inner}`;
            if (style === 'unicode') return `¬${inner}`;
            return `!${inner}`;
        }

        const prec = opPrecedence(node.op);
        const leftStr = formatNode(node.left, prec, false, node.op);
        const rightStr = formatNode(node.right, prec, true, node.op);

        const opSymbol = (() => {
            if (style === 'unicode') {
                switch (node.op) {
                    case 'AND':
                        return '∧';
                    case 'NAND':
                        return '↑';
                    case 'OR':
                        return '∨';
                    case 'NOR':
                        return '↓';
                    case 'XOR':
                        return '⊕';
                    case 'XNOR':
                        return '⊙';
                    case 'IMPLIES':
                        return '→';
                    case 'IFF':
                        return '↔';
                }
            }
            if (style === 'latex') {
                switch (node.op) {
                    case 'AND':
                        return '\\land';
                    case 'NAND':
                        return '\\uparrow';
                    case 'OR':
                        return '\\lor';
                    case 'NOR':
                        return '\\downarrow';
                    case 'XOR':
                        return '\\oplus';
                    case 'XNOR':
                        return '\\odot';
                    case 'IMPLIES':
                        return '\\rightarrow';
                    case 'IFF':
                        return '\\leftrightarrow';
                }
            }
            switch (node.op) {
                case 'AND':
                    return '&';
                case 'NAND':
                    return 'NAND';
                case 'OR':
                    return '|';
                case 'NOR':
                    return 'NOR';
                case 'XOR':
                    return 'XOR';
                case 'XNOR':
                    return 'XNOR';
                case 'IMPLIES':
                    return '->';
                case 'IFF':
                    return '<->';
            }
        })();

        const combined = `${leftStr} ${opSymbol} ${rightStr}`;
        const needsParens =
            prec < parentPrec ||
            (prec === parentPrec &&
                parentOp !== undefined &&
                (parentOp === 'IMPLIES' ? !isRightChild : isRightChild));

        return needsParens ? `(${combined})` : combined;
    };

    return formatNode(ast, 0, false);
}

function collectSubColumns(root: BooleanAst): TruthTableColumn[] {
    const cols: TruthTableColumn[] = [];
    const seen = new Set<string>();

    function visit(node: BooleanAst, isRoot: boolean): void {
        if (node.type === 'unary') {
            visit(node.operand, false);
        } else if (node.type === 'binary') {
            visit(node.left, false);
            visit(node.right, false);
        } else if (!isRoot) {
            return;
        }

        const ascii = formatBooleanAst(node, 'ascii');
        if (!isRoot && seen.has(ascii)) return;
        if (!isRoot) seen.add(ascii);

        // If root duplicates an intermediate node, mark that node final instead of adding duplicate
        if (isRoot && seen.has(ascii)) {
            const existing = cols.find((c) => c.labelAscii === ascii);
            if (existing) existing.isFinal = true;
            return;
        }

        cols.push({
            id: `sub-${cols.length}`,
            labelUnicode: formatBooleanAst(node, 'unicode'),
            labelLatex: formatBooleanAst(node, 'latex'),
            labelAscii: ascii,
            isFinal: isRoot,
            ast: node,
        });
    }

    visit(root, true);
    return cols;
}

export function generateTruthTable(
    expression: string,
    options?: BooleanParseOptions
): TruthTableResult | StemErrorResult {
    const parsed = parseBooleanExpression(expression, options);
    if (!parsed.ok) return parsed;

    const { ast, variables } = parsed;
    const n = variables.length;
    const rowCount = 1 << n;
    const subColumns = collectSubColumns(ast);

    const rows: TruthTableRow[] = [];
    const minterms: number[] = [];
    const maxterms: number[] = [];

    for (let idx = 0; idx < rowCount; idx++) {
        const assignments: Record<string, boolean> = {};
        for (let v = 0; v < n; v++) {
            assignments[variables[v]] = ((idx >> (n - 1 - v)) & 1) === 1;
        }
        const subValues = subColumns.map((col) => evaluateBooleanAst(col.ast, assignments));
        const output = evaluateBooleanAst(ast, assignments);
        if (output) minterms.push(idx);
        else maxterms.push(idx);
        rows.push({ index: idx, assignments, subValues, output });
    }

    const classification: 'tautology' | 'contradiction' | 'contingency' =
        minterms.length === rowCount
            ? 'tautology'
            : minterms.length === 0
              ? 'contradiction'
              : 'contingency';

    const canonicalSop =
        n === 0
            ? minterms.length > 0
                ? '1'
                : '0'
            : minterms.length === 0
              ? '0'
              : minterms
                    .map((m) =>
                        variables
                            .map((v, vIdx) => (((m >> (n - 1 - vIdx)) & 1) === 1 ? v : `${v}'`))
                            .join('')
                    )
                    .join(' + ');

    const canonicalPos =
        n === 0
            ? maxterms.length === 0
                ? '1'
                : '0'
            : maxterms.length === 0
              ? '1'
              : maxterms
                    .map(
                        (M) =>
                            `(${variables
                                .map((v, vIdx) => (((M >> (n - 1 - vIdx)) & 1) === 0 ? v : `${v}'`))
                                .join(' + ')})`
                    )
                    .join('');

    const colSpec = `${variables.map(() => 'c').join(' ')}${n > 0 ? ' | ' : ''}${subColumns
        .map((c, idx) => (idx === subColumns.length - 1 && subColumns.length > 1 ? '| c' : 'c'))
        .join(' ')}`;

    const latexHeaders = [
        ...variables,
        ...subColumns.map((c) => c.labelLatex),
    ].join(' & ');

    const latexRows = rows
        .map((r) => {
            const varCells = variables.map((v) => (r.assignments[v] ? 'T' : 'F'));
            const subCells = r.subValues.map((val) => (val ? 'T' : 'F'));
            return [...varCells, ...subCells].join(' & ');
        })
        .join(' \\\\\n  ');

    const latexTable = `\\begin{array}{${colSpec}}\n  ${latexHeaders} \\\\\n  \\hline\n  ${latexRows}\n\\end{array}`;

    return {
        ok: true,
        ast,
        variables,
        formatted: {
            unicode: formatBooleanAst(ast, 'unicode'),
            latex: formatBooleanAst(ast, 'latex'),
            ascii: formatBooleanAst(ast, 'ascii'),
        },
        subColumns,
        rows,
        minterms,
        maxterms,
        classification,
        canonicalSop,
        canonicalPos,
        latexTable,
    };
}

// ============================================================================
// SECTION D — 2–6 VARIABLE KARNAUGH MAP (K-MAP) ENGINE
// ============================================================================

export type KMapVarCount = 2 | 3 | 4 | 5 | 6;
export type KMapCellValue = 0 | 1 | 'X';
export type KMapTargetForm = 'SOP' | 'POS';

export interface KMapImplicantGroup {
    id: string;
    value: number;
    mask: number;
    coveredCells: number[];
    allCellsInCube: number[];
    isEssential: boolean;
    termAscii: string;
    termUnicode: string;
    termLatex: string;
    colorIndex: number;
}

export interface KMapPlaneLayout {
    planeIndex: number;
    planeLabel: string;
    rowVarLabel: string;
    colVarLabel: string;
    rowGrayCodes: string[];
    colGrayCodes: string[];
    cellIndices: number[][];
}

export interface KMapMinimizedForm {
    form: KMapTargetForm;
    groups: KMapImplicantGroup[];
    expressionAscii: string;
    expressionUnicode: string;
    expressionLatex: string;
    literalCount: number;
    termCount: number;
    isConstantZero: boolean;
    isConstantOne: boolean;
    solverTruncated: boolean;
}

export interface KMapResult {
    ok: true;
    numVars: KMapVarCount;
    variables: string[];
    cells: KMapCellValue[];
    minterms: number[];
    maxterms: number[];
    dontCares: number[];
    planes: KMapPlaneLayout[];
    sop: KMapMinimizedForm;
    pos: KMapMinimizedForm;
}

function popcount32(x: number): number {
    let n = x >>> 0;
    let c = 0;
    while (n !== 0) {
        n &= n - 1;
        c++;
    }
    return c;
}

function popcountBigInt(x: bigint): number {
    let n = x;
    let c = 0;
    while (n !== BIGINT_ZERO) {
        n &= n - BIGINT_ONE;
        c++;
    }
    return c;
}

export function parseKMapIndexList(
    raw: string,
    numVars: KMapVarCount
): { ok: true; indices: number[] } | StemErrorResult {
    const trimmed = raw.trim();
    if (!trimmed) {
        return { ok: true, indices: [] };
    }
    const maxIdx = (1 << numVars) - 1;
    const parts = trimmed.split(/[\s,;]+/).filter((p) => p.length > 0);
    const set = new Set<number>();

    for (const part of parts) {
        const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(part);
        if (rangeMatch) {
            const start = Number(rangeMatch[1]);
            const end = Number(rangeMatch[2]);
            if (
                !Number.isInteger(start) ||
                !Number.isInteger(end) ||
                start < 0 ||
                end > maxIdx ||
                start > end
            ) {
                return {
                    ok: false,
                    error: `Invalid range "${part}" for ${numVars} variables (allowed 0..${maxIdx}).`,
                };
            }
            for (let idx = start; idx <= end; idx++) set.add(idx);
            continue;
        }
        if (!/^\d+$/.test(part)) {
            return {
                ok: false,
                error: `Invalid index "${part}". Use comma-separated integers or ranges like 0-3, 5, 7.`,
            };
        }
        const idx = Number(part);
        if (idx < 0 || idx > maxIdx) {
            return {
                ok: false,
                error: `Index ${idx} out of bounds for ${numVars} variables (allowed 0..${maxIdx}).`,
            };
        }
        set.add(idx);
    }

    return { ok: true, indices: Array.from(set).sort((a, b) => a - b) };
}

export function kMapCellsFromBooleanExpression(
    expression: string,
    numVars?: KMapVarCount
):
    | {
          ok: true;
          numVars: KMapVarCount;
          variables: string[];
          cells: KMapCellValue[];
      }
    | StemErrorResult {
    const parsed = parseBooleanExpression(expression, {
        treatTFAsConstants: false,
        implicitAnd: true,
        maxVariables: 6,
    });
    if (!parsed.ok) return parsed;

    const detectedCount = parsed.variables.length;
    const targetCount: KMapVarCount =
        numVars ?? (Math.max(2, Math.min(6, detectedCount)) as KMapVarCount);

    if (detectedCount > targetCount) {
        return {
            ok: false,
            error: `Expression uses ${detectedCount} variables (${parsed.variables.join(', ')}), exceeding selected ${targetCount}-variable K-map.`,
        };
    }

    const defaultVars = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, targetCount);
    const allInDefault = parsed.variables.every((v) => defaultVars.includes(v));
    const variables = allInDefault
        ? defaultVars
        : detectedCount === targetCount
          ? parsed.variables
          : [
                ...parsed.variables,
                ...defaultVars.filter((v) => !parsed.variables.includes(v)),
            ].slice(0, targetCount);

    const totalCells = 1 << targetCount;
    const cells: KMapCellValue[] = [];
    for (let idx = 0; idx < totalCells; idx++) {
        const env: Record<string, boolean> = {};
        for (let v = 0; v < targetCount; v++) {
            env[variables[v]] = ((idx >> (targetCount - 1 - v)) & 1) === 1;
        }
        cells.push(evaluateBooleanAst(parsed.ast, env) ? 1 : 0);
    }

    return { ok: true, numVars: targetCount, variables, cells };
}

function buildKMapPlanes(numVars: KMapVarCount, variables: string[]): KMapPlaneLayout[] {
    const gray1 = ['0', '1'];
    const gray2 = ['00', '01', '11', '10'];

    const makeCellGrid = (
        prefixBits: number,
        rowCodes: string[],
        colCodes: string[],
        rowShift: number
    ): number[][] => {
        return rowCodes.map((rCode) => {
            const rVal = parseInt(rCode, 2);
            return colCodes.map((cCode) => {
                const cVal = parseInt(cCode, 2);
                return prefixBits | (rVal << rowShift) | cVal;
            });
        });
    };

    if (numVars === 2) {
        return [
            {
                planeIndex: 0,
                planeLabel: '',
                rowVarLabel: variables[0],
                colVarLabel: variables[1],
                rowGrayCodes: gray1,
                colGrayCodes: gray1,
                cellIndices: makeCellGrid(0, gray1, gray1, 1),
            },
        ];
    }
    if (numVars === 3) {
        return [
            {
                planeIndex: 0,
                planeLabel: '',
                rowVarLabel: variables[0],
                colVarLabel: `${variables[1]}${variables[2]}`,
                rowGrayCodes: gray1,
                colGrayCodes: gray2,
                cellIndices: makeCellGrid(0, gray1, gray2, 2),
            },
        ];
    }
    if (numVars === 4) {
        return [
            {
                planeIndex: 0,
                planeLabel: '',
                rowVarLabel: `${variables[0]}${variables[1]}`,
                colVarLabel: `${variables[2]}${variables[3]}`,
                rowGrayCodes: gray2,
                colGrayCodes: gray2,
                cellIndices: makeCellGrid(0, gray2, gray2, 2),
            },
        ];
    }
    if (numVars === 5) {
        return [0, 1].map((aVal) => ({
            planeIndex: aVal,
            planeLabel: `${variables[0]} = ${aVal}`,
            rowVarLabel: `${variables[1]}${variables[2]}`,
            colVarLabel: `${variables[3]}${variables[4]}`,
            rowGrayCodes: gray2,
            colGrayCodes: gray2,
            cellIndices: makeCellGrid(aVal << 4, gray2, gray2, 2),
        }));
    }
    // numVars === 6: 2x2 Gray grid of planes: TL=00, TR=01, BL=10, BR=11
    const abOrder = [
        { code: '00', val: 0 },
        { code: '01', val: 1 },
        { code: '10', val: 2 },
        { code: '11', val: 3 },
    ];
    return abOrder.map((ab, pIdx) => ({
        planeIndex: pIdx,
        planeLabel: `${variables[0]}${variables[1]} = ${ab.code}`,
        rowVarLabel: `${variables[2]}${variables[3]}`,
        colVarLabel: `${variables[4]}${variables[5]}`,
        rowGrayCodes: gray2,
        colGrayCodes: gray2,
        cellIndices: makeCellGrid(ab.val << 4, gray2, gray2, 2),
    }));
}

function formatImplicantTerm(
    value: number,
    mask: number,
    variables: string[],
    form: KMapTargetForm
): { ascii: string; unicode: string; latex: string; literalCount: number } {
    const n = variables.length;
    const asciiParts: string[] = [];
    const unicodeParts: string[] = [];
    const latexParts: string[] = [];

    for (let v = 0; v < n; v++) {
        const bitPos = n - 1 - v;
        if (((mask >> bitPos) & 1) === 1) continue;
        const bitVal = (value >> bitPos) & 1;
        // SOP: bitVal=1 -> A, bitVal=0 -> A'
        // POS (De Morgan on 0-cube): bitVal=0 -> A, bitVal=1 -> A'
        const isComplemented = form === 'SOP' ? bitVal === 0 : bitVal === 1;
        const name = variables[v];
        if (isComplemented) {
            asciiParts.push(`${name}'`);
            unicodeParts.push(`${name}\u0304`);
            latexParts.push(`\\overline{${name}}`);
        } else {
            asciiParts.push(name);
            unicodeParts.push(name);
            latexParts.push(name);
        }
    }

    const literalCount = asciiParts.length;
    if (literalCount === 0) {
        const c = form === 'SOP' ? '1' : '0';
        return { ascii: c, unicode: c, latex: c, literalCount: 0 };
    }

    if (form === 'SOP') {
        return {
            ascii: asciiParts.join(''),
            unicode: unicodeParts.join(''),
            latex: latexParts.join(''),
            literalCount,
        };
    }

    return {
        ascii: `(${asciiParts.join(' + ')})`,
        unicode: `(${unicodeParts.join(' + ')})`,
        latex: `(${latexParts.join(' + ')})`,
        literalCount,
    };
}

function minimizeQuineMcCluskey(
    targetIndices: number[],
    dontCareIndices: number[],
    numVars: KMapVarCount,
    variables: string[],
    form: KMapTargetForm
): KMapMinimizedForm {
    const totalCells = 1 << numVars;

    if (targetIndices.length === 0) {
        // SOP: 0-target -> constant 0; POS: 0 maxterms -> constant 1
        const isOne = form === 'POS';
        return {
            form,
            groups: [],
            expressionAscii: isOne ? '1' : '0',
            expressionUnicode: isOne ? '1' : '0',
            expressionLatex: isOne ? '1' : '0',
            literalCount: 0,
            termCount: 0,
            isConstantZero: !isOne,
            isConstantOne: isOne,
            solverTruncated: false,
        };
    }

    const allowedSet = new Set<number>([...targetIndices, ...dontCareIndices]);
    if (allowedSet.size === totalCells) {
        // All cells are target or don't-care -> SOP is constant 1, POS is constant 0
        const isOne = form === 'SOP';
        return {
            form,
            groups: [],
            expressionAscii: isOne ? '1' : '0',
            expressionUnicode: isOne ? '1' : '0',
            expressionLatex: isOne ? '1' : '0',
            literalCount: 0,
            termCount: 0,
            isConstantZero: !isOne,
            isConstantOne: isOne,
            solverTruncated: false,
        };
    }

    // Step 1: Generate all Prime Implicants
    interface RawImplicant {
        value: number;
        mask: number;
        used: boolean;
    }

    let current: RawImplicant[] = Array.from(allowedSet)
        .sort((a, b) => a - b)
        .map((idx) => ({ value: idx, mask: 0, used: false }));

    const primeImplicants: { value: number; mask: number }[] = [];

    for (let round = 0; round < numVars; round++) {
        // Group by (mask, popcount(value))
        const buckets = new Map<string, RawImplicant[]>();
        for (const imp of current) {
            const key = `${imp.mask}:${popcount32(imp.value)}`;
            let list = buckets.get(key);
            if (!list) {
                list = [];
                buckets.set(key, list);
            }
            list.push(imp);
        }

        const nextMap = new Map<string, RawImplicant>();
        const masksSeen = new Set<number>();
        for (const imp of current) masksSeen.add(imp.mask);

        for (const mask of Array.from(masksSeen)) {
            for (let ones = 0; ones < numVars; ones++) {
                const g1 = buckets.get(`${mask}:${ones}`);
                const g2 = buckets.get(`${mask}:${ones + 1}`);
                if (!g1 || !g2) continue;

                for (const a of g1) {
                    for (const b of g2) {
                        const diff = a.value ^ b.value;
                        if (diff !== 0 && (diff & (diff - 1)) === 0) {
                            a.used = true;
                            b.used = true;
                            const newVal = a.value & ~diff;
                            const newMask = mask | diff;
                            const nextKey = `${newVal}:${newMask}`;
                            if (!nextMap.has(nextKey)) {
                                nextMap.set(nextKey, { value: newVal, mask: newMask, used: false });
                            }
                        }
                    }
                }
            }
        }

        for (const imp of current) {
            if (!imp.used) {
                primeImplicants.push({ value: imp.value, mask: imp.mask });
            }
        }

        if (nextMap.size === 0) break;
        current = Array.from(nextMap.values());
    }

    // Map targetIndices to 0..(T-1) bit positions
    const targetBitMap = new Map<number, number>();
    targetIndices.forEach((cellIdx, bitIdx) => targetBitMap.set(cellIdx, bitIdx));

    interface PIEntry {
        id: number;
        value: number;
        mask: number;
        literalCount: number;
        coverMask: bigint;
        coveredCells: number[];
        allCellsInCube: number[];
    }

    const piEntries: PIEntry[] = [];
    for (const pi of primeImplicants) {
        let coverMask = BIGINT_ZERO;
        const coveredCells: number[] = [];
        const allCellsInCube: number[] = [];

        // Enumerate cells in cube by iterating fixed bits + masked combinations
        // Since numVars <= 6 (totalCells <= 64), direct mask check is super fast (64 ops)
        const invMask = ~pi.mask & (totalCells - 1);
        for (let cell = 0; cell < totalCells; cell++) {
            if ((cell & invMask) === pi.value) {
                allCellsInCube.push(cell);
                const bitIdx = targetBitMap.get(cell);
                if (bitIdx !== undefined) {
                    coverMask |= BIGINT_ONE << BigInt(bitIdx);
                    coveredCells.push(cell);
                }
            }
        }

        if (coverMask !== BIGINT_ZERO) {
            piEntries.push({
                id: piEntries.length,
                value: pi.value,
                mask: pi.mask,
                literalCount: numVars - popcount32(pi.mask),
                coverMask,
                coveredCells,
                allCellsInCube,
            });
        }
    }

    // Step 2: Essential PIs + Row/Column Dominance Reduction
    const selectedIds = new Set<number>();
    const essentialIds = new Set<number>();

    let remainingTargetsMask =
        (BIGINT_ONE << BigInt(targetIndices.length)) - BIGINT_ONE;
    let activePIs = piEntries.slice();

    let changed = true;
    while (changed && remainingTargetsMask !== BIGINT_ZERO) {
        changed = false;

        // 2a. Find essential PIs for currently uncovered target bits
        const newlyEssential = new Set<number>();
        for (let bit = 0; bit < targetIndices.length; bit++) {
            const bitMask = BIGINT_ONE << BigInt(bit);
            if ((remainingTargetsMask & bitMask) === BIGINT_ZERO) continue;
            let owner: PIEntry | null = null;
            let count = 0;
            for (const pi of activePIs) {
                if ((pi.coverMask & bitMask) !== BIGINT_ZERO) {
                    owner = pi;
                    count++;
                    if (count > 1) break;
                }
            }
            if (count === 1 && owner !== null) {
                newlyEssential.add(owner.id);
            }
        }

        if (newlyEssential.size > 0) {
            changed = true;
            for (const eid of Array.from(newlyEssential)) {
                selectedIds.add(eid);
                essentialIds.add(eid);
                const pi = piEntries[eid];
                remainingTargetsMask &= ~pi.coverMask;
            }
            activePIs = activePIs.filter(
                (pi) => !selectedIds.has(pi.id) && (pi.coverMask & remainingTargetsMask) !== BIGINT_ZERO
            );
            continue;
        }

        // 2b. Row Dominance: discard PI `a` if `b` covers superset of `a`'s uncovered targets with <= literals
        const remMasks = activePIs.map((pi) => pi.coverMask & remainingTargetsMask);
        const keepPI: boolean[] = activePIs.map(() => true);
        for (let i = 0; i < activePIs.length; i++) {
            if (!keepPI[i]) continue;
            for (let j = 0; j < activePIs.length; j++) {
                if (i === j || !keepPI[j]) continue;
                const mA = remMasks[i];
                const mB = remMasks[j];
                if ((mA & mB) === mA) {
                    const piA = activePIs[i];
                    const piB = activePIs[j];
                    if (
                        piB.literalCount < piA.literalCount ||
                        (piB.literalCount === piA.literalCount && (mB !== mA || j < i))
                    ) {
                        keepPI[i] = false;
                        changed = true;
                        break;
                    }
                }
            }
        }
        if (changed) {
            activePIs = activePIs.filter((_, idx) => keepPI[idx]);
            continue;
        }

        // 2c. Column Dominance: if every PI covering bit1 also covers bit2, bit2 is redundant
        const activeTargetBits: number[] = [];
        for (let bit = 0; bit < targetIndices.length; bit++) {
            if ((remainingTargetsMask & (BIGINT_ONE << BigInt(bit))) !== BIGINT_ZERO) {
                activeTargetBits.push(bit);
            }
        }
        const piSetsByBit = new Map<number, bigint>();
        for (const bit of activeTargetBits) {
            let piSetMask = BIGINT_ZERO;
            const tMask = BIGINT_ONE << BigInt(bit);
            for (let idx = 0; idx < activePIs.length; idx++) {
                if ((activePIs[idx].coverMask & tMask) !== BIGINT_ZERO) {
                    piSetMask |= BIGINT_ONE << BigInt(idx);
                }
            }
            piSetsByBit.set(bit, piSetMask);
        }

        const droppedBits = new Set<number>();
        for (let i = 0; i < activeTargetBits.length; i++) {
            const b1 = activeTargetBits[i];
            if (droppedBits.has(b1)) continue;
            const s1 = piSetsByBit.get(b1)!;
            for (let j = 0; j < activeTargetBits.length; j++) {
                if (i === j) continue;
                const b2 = activeTargetBits[j];
                if (droppedBits.has(b2)) continue;
                const s2 = piSetsByBit.get(b2)!;
                if ((s1 & s2) === s1 && (s1 !== s2 || b1 < b2)) {
                    droppedBits.add(b2);
                    remainingTargetsMask &= ~(BIGINT_ONE << BigInt(b2));
                    changed = true;
                }
            }
        }
        if (changed) {
            activePIs = activePIs.filter(
                (pi) => (pi.coverMask & remainingTargetsMask) !== BIGINT_ZERO
            );
        }
    }

    // Step 3: Exact Branch-and-Bound on cyclic core (if any uncovered bits remain)
    let solverTruncated = false;
    if (remainingTargetsMask !== BIGINT_ZERO) {
        const coreTargets: number[] = [];
        for (let bit = 0; bit < targetIndices.length; bit++) {
            if ((remainingTargetsMask & (BIGINT_ONE << BigInt(bit))) !== BIGINT_ZERO) {
                coreTargets.push(bit);
            }
        }

        // Re-index core targets into 0..(C-1)
        const corePIs = activePIs
            .map((pi) => {
                let cMask = BIGINT_ZERO;
                coreTargets.forEach((origBit, cIdx) => {
                    if ((pi.coverMask & (BIGINT_ONE << BigInt(origBit))) !== BIGINT_ZERO) {
                        cMask |= BIGINT_ONE << BigInt(cIdx);
                    }
                });
                return {
                    id: pi.id,
                    literalCount: pi.literalCount,
                    cMask,
                    coverCount: popcountBigInt(cMask),
                };
            })
            .filter((p) => p.cMask !== BIGINT_ZERO);

        const allCoreMask = (BIGINT_ONE << BigInt(coreTargets.length)) - BIGINT_ONE;

        // Greedy upper bound first
        let bestTerms = corePIs.length + 1;
        let bestLiterals = Number.MAX_SAFE_INTEGER;
        let bestPick: number[] = [];
        {
            let rem = allCoreMask;
            const gPick: number[] = [];
            let gLit = 0;
            while (rem !== BIGINT_ZERO) {
                let bestCandidate = corePIs[0];
                let bestCov = -1;
                for (const p of corePIs) {
                    const cov = popcountBigInt(p.cMask & rem);
                    if (
                        cov > bestCov ||
                        (cov === bestCov && p.literalCount < bestCandidate.literalCount)
                    ) {
                        bestCov = cov;
                        bestCandidate = p;
                    }
                }
                gPick.push(bestCandidate.id);
                gLit += bestCandidate.literalCount;
                rem &= ~bestCandidate.cMask;
            }
            bestTerms = gPick.length;
            bestLiterals = gLit;
            bestPick = gPick;
        }

        const NODE_LIMIT = 50000;
        let nodes = 0;

        function search(remMask: bigint, pickedIds: number[], litSum: number): void {
            if (remMask === BIGINT_ZERO) {
                if (
                    pickedIds.length < bestTerms ||
                    (pickedIds.length === bestTerms && litSum < bestLiterals)
                ) {
                    bestTerms = pickedIds.length;
                    bestLiterals = litSum;
                    bestPick = pickedIds.slice();
                }
                return;
            }
            if (pickedIds.length >= bestTerms) return;
            nodes++;
            if (nodes > NODE_LIMIT) {
                solverTruncated = true;
                return;
            }

            // Lower bound: max coverage among remaining PIs
            let maxCov = 0;
            // Also find MRV core target bit
            let mrvBit = -1;
            let mrvOptions: typeof corePIs = [];

            for (const p of corePIs) {
                const cov = popcountBigInt(p.cMask & remMask);
                if (cov > maxCov) maxCov = cov;
            }
            if (maxCov === 0) return;

            const remCount = popcountBigInt(remMask);
            const minExtra = Math.ceil(remCount / maxCov);
            if (pickedIds.length + minExtra > bestTerms) return;
            if (pickedIds.length + minExtra === bestTerms && litSum >= bestLiterals) return;

            for (let b = 0; b < coreTargets.length; b++) {
                const bMask = BIGINT_ONE << BigInt(b);
                if ((remMask & bMask) === BIGINT_ZERO) continue;
                const opts = corePIs.filter((p) => (p.cMask & bMask) !== BIGINT_ZERO);
                if (mrvBit === -1 || opts.length < mrvOptions.length) {
                    mrvBit = b;
                    mrvOptions = opts;
                    if (opts.length <= 1) break;
                }
            }

            mrvOptions.sort((a, b) => {
                const covDiff = popcountBigInt(b.cMask & remMask) - popcountBigInt(a.cMask & remMask);
                if (covDiff !== 0) return covDiff;
                return a.literalCount - b.literalCount;
            });

            for (const opt of mrvOptions) {
                pickedIds.push(opt.id);
                search(remMask & ~opt.cMask, pickedIds, litSum + opt.literalCount);
                pickedIds.pop();
                if (solverTruncated) return;
            }
        }

        search(allCoreMask, [], 0);
        for (const id of bestPick) selectedIds.add(id);
    }

    // Build sorted final groups
    const chosenPIs = Array.from(selectedIds)
        .map((id) => piEntries[id])
        .sort((a, b) => {
            if (a.literalCount !== b.literalCount) return a.literalCount - b.literalCount;
            return a.value - b.value || a.mask - b.mask;
        });

    const groups: KMapImplicantGroup[] = chosenPIs.map((pi, idx) => {
        const formatted = formatImplicantTerm(pi.value, pi.mask, variables, form);
        return {
            id: `G${idx + 1}`,
            value: pi.value,
            mask: pi.mask,
            coveredCells: pi.coveredCells,
            allCellsInCube: pi.allCellsInCube,
            isEssential: essentialIds.has(pi.id),
            termAscii: formatted.ascii,
            termUnicode: formatted.unicode,
            termLatex: formatted.latex,
            colorIndex: idx % 12,
        };
    });

    const literalCount = groups.reduce(
        (sum, g) => sum + (numVars - popcount32(g.mask)),
        0
    );

    const joiner = form === 'SOP' ? ' + ' : '';
    const latexJoiner = form === 'SOP' ? ' + ' : ' \\cdot ';

    return {
        form,
        groups,
        expressionAscii: groups.map((g) => g.termAscii).join(joiner),
        expressionUnicode: groups.map((g) => g.termUnicode).join(joiner),
        expressionLatex: groups.map((g) => g.termLatex).join(latexJoiner),
        literalCount,
        termCount: groups.length,
        isConstantZero: false,
        isConstantOne: false,
        solverTruncated,
    };
}

export function solveKMap(
    cells: KMapCellValue[],
    variables?: string[]
): KMapResult | StemErrorResult {
    const len = cells.length;
    const validSizes = [4, 8, 16, 32, 64];
    if (!validSizes.includes(len)) {
        return {
            ok: false,
            error: `K-map cell array length must be 4, 8, 16, 32, or 64 (got ${len}).`,
        };
    }

    const numVars = Math.round(Math.log2(len)) as KMapVarCount;
    const defaultVars = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, numVars);
    const resolvedVars =
        variables && variables.length === numVars ? variables : defaultVars;

    const minterms: number[] = [];
    const maxterms: number[] = [];
    const dontCares: number[] = [];

    for (let i = 0; i < len; i++) {
        const v = cells[i];
        if (v === 1) minterms.push(i);
        else if (v === 0) maxterms.push(i);
        else dontCares.push(i);
    }

    const planes = buildKMapPlanes(numVars, resolvedVars);
    const sop = minimizeQuineMcCluskey(minterms, dontCares, numVars, resolvedVars, 'SOP');
    const pos = minimizeQuineMcCluskey(maxterms, dontCares, numVars, resolvedVars, 'POS');

    return {
        ok: true,
        numVars,
        variables: resolvedVars,
        cells: cells.slice(),
        minterms,
        maxterms,
        dontCares,
        planes,
        sop,
        pos,
    };
}

// ============================================================================
// SECTION E — CURVE FITTING & RESIDUAL REGRESSION ENGINE
// ============================================================================

export type RegressionModelType = 'linear' | 'quadratic' | 'cubic' | 'exponential';

export interface DataPoint {
    x: number;
    y: number;
}

export interface ParsedXyResult {
    ok: true;
    points: DataPoint[];
    xLabel: string;
    yLabel: string;
    skippedWarnings: string[];
}

export interface RegressionResidualPoint {
    x: number;
    y: number;
    yHat: number;
    residual: number;
}

export interface CurveFitResult {
    ok: true;
    model: RegressionModelType;
    n: number;
    coefficients: number[];
    xShift?: number;
    xScale?: number;
    centeredCoefficients?: number[];
    rSquared: number;
    adjustedRSquared: number | null;
    rmse: number;
    mae: number;
    sse: number;
    sst: number;
    equationText: string;
    equationLatex: string;
    residuals: RegressionResidualPoint[];
    curveSamples: DataPoint[];
    bounds: {
        xMin: number;
        xMax: number;
        yMin: number;
        yMax: number;
        maxAbsResidual: number;
    };
    fitMethodNote: string;
}

export interface CurveFitComparisonEntry {
    model: RegressionModelType;
    label: string;
    result: CurveFitResult | StemErrorResult;
}

function parseFiniteNumberToken(token: string): number | null {
    const cleaned = token.trim().replace(/\u2212/g, '-');
    if (!cleaned) return null;
    const val = Number(cleaned);
    return Number.isFinite(val) ? val : null;
}

export function parseXyDataText(raw: string): ParsedXyResult | StemErrorResult {
    const text = raw.trim();
    if (!text) {
        return { ok: false, error: 'Paste at least 2 (x, y) data rows to run regression.' };
    }

    const lines = text.split(/\r?\n/);
    const points: DataPoint[] = [];
    const skippedWarnings: string[] = [];
    let xLabel = 'x';
    let yLabel = 'y';
    let checkedHeader = false;
    let extraColWarned = false;

    for (let idx = 0; idx < lines.length; idx++) {
        const line = lines[idx].trim();
        if (!line || line.startsWith('#')) continue;

        const parts = (
            line.includes(',')
                ? line.split(',')
                : line.includes('\t')
                  ? line.split('\t')
                  : line.includes(';')
                    ? line.split(';')
                    : line.split(/\s+/)
        )
            .map((p) => p.trim())
            .filter((p) => p.length > 0);

        if (parts.length < 2) {
            return {
                ok: false,
                error: `Line ${idx + 1}: expected at least 2 columns (x, y), found "${line}".`,
            };
        }

        const xNum = parseFiniteNumberToken(parts[0]);
        const yNum = parseFiniteNumberToken(parts[1]);

        if (!checkedHeader) {
            checkedHeader = true;
            if (xNum === null || yNum === null) {
                xLabel = parts[0];
                yLabel = parts[1];
                continue;
            }
        }

        if (xNum === null || yNum === null) {
            return {
                ok: false,
                error: `Line ${idx + 1}: non-numeric value in "${parts[0]}, ${parts[1]}".`,
            };
        }

        if (parts.length > 2 && !extraColWarned) {
            extraColWarned = true;
            skippedWarnings.push('Extra columns beyond the first two (x, y) were ignored.');
        }

        points.push({ x: xNum, y: yNum });
        if (points.length > 2000) {
            return {
                ok: false,
                error: 'Dataset exceeds maximum supported size of 2,000 points.',
            };
        }
    }

    if (points.length < 2) {
        return {
            ok: false,
            error: 'At least 2 numeric (x, y) data points are required.',
        };
    }

    return {
        ok: true,
        points,
        xLabel,
        yLabel,
        skippedWarnings,
    };
}

function solveHouseholderQr(A: number[][], b: number[]): number[] | null {
    const m = A.length;
    const n = A[0]?.length ?? 0;
    if (m < n || n === 0) return null;

    const R = A.map((row) => row.slice());
    const qty = b.slice();

    for (let k = 0; k < n; k++) {
        let normSq = 0;
        for (let i = k; i < m; i++) {
            normSq += R[i][k] * R[i][k];
        }
        const norm = Math.sqrt(normSq);
        if (norm < 1e-14) return null;

        const alpha = R[k][k] >= 0 ? -norm : norm;
        const v = new Array<number>(m - k).fill(0);
        v[0] = R[k][k] - alpha;
        for (let i = k + 1; i < m; i++) {
            v[i - k] = R[i][k];
        }

        let vNormSq = 0;
        for (let i = 0; i < v.length; i++) vNormSq += v[i] * v[i];
        if (vNormSq < 1e-28) continue;

        // Apply reflector to remaining columns of R
        for (let j = k; j < n; j++) {
            let dot = 0;
            for (let i = 0; i < v.length; i++) {
                dot += v[i] * R[k + i][j];
            }
            const factor = (2 * dot) / vNormSq;
            for (let i = 0; i < v.length; i++) {
                R[k + i][j] -= factor * v[i];
            }
        }

        // Apply reflector to qty
        let dotB = 0;
        for (let i = 0; i < v.length; i++) {
            dotB += v[i] * qty[k + i];
        }
        const factorB = (2 * dotB) / vNormSq;
        for (let i = 0; i < v.length; i++) {
            qty[k + i] -= factorB * v[i];
        }
    }

    // Back substitution
    const x = new Array<number>(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
        let sum = qty[i];
        for (let j = i + 1; j < n; j++) {
            sum -= R[i][j] * x[j];
        }
        if (Math.abs(R[i][i]) < 1e-13) return null;
        x[i] = sum / R[i][i];
    }
    return x;
}

function unscalePolynomial(scaledCoeffs: number[], xMean: number, xScale: number): number[] {
    const d = scaledCoeffs.length - 1;
    const out = new Array<number>(d + 1).fill(0);

    // Binomial coefficients table up to degree 3
    const binom = (n: number, k: number): number => {
        let res = 1;
        for (let i = 1; i <= k; i++) {
            res = (res * (n - i + 1)) / i;
        }
        return res;
    };

    for (let j = 0; j <= d; j++) {
        const factor = scaledCoeffs[j] / Math.pow(xScale, j);
        for (let k = 0; k <= j; k++) {
            out[k] += factor * binom(j, k) * Math.pow(-xMean, j - k);
        }
    }
    return out;
}

function formatFloatCompact(val: number): string {
    if (val === 0 || Math.abs(val) < 1e-300) return '0';
    const abs = Math.abs(val);
    if (abs >= 1e6 || abs < 1e-4) {
        return val.toExponential(4).replace(/e\+?/, 'e');
    }
    return Number(val.toPrecision(5)).toString();
}

function formatShiftAnchor(xShift: number, xScale: number): string {
    if (xShift === 0) return '0';
    const safeScale = xScale > 0 && Number.isFinite(xScale) ? xScale : 1;
    const tol = 1e-6 * safeScale;
    for (let prec = 5; prec <= 17; prec++) {
        const cand = Number(xShift.toPrecision(prec));
        if (Math.abs(cand - xShift) <= tol) {
            const abs = Math.abs(cand);
            if (abs >= 1e-4 && abs < 1e15) {
                return String(cand);
            }
            if (Number.isInteger(cand) && abs < Number.MAX_SAFE_INTEGER) {
                return cand.toFixed(0);
            }
            return cand
                .toExponential(prec - 1)
                .replace(/(\.\d*?[1-9])0+e/, '$1e')
                .replace(/\.0+e/, 'e')
                .replace(/e\+?/, 'e');
        }
    }
    if (Number.isInteger(xShift) && Math.abs(xShift) < Number.MAX_SAFE_INTEGER) {
        return xShift.toFixed(0);
    }
    const fallback = Number(xShift.toPrecision(17));
    const abs = Math.abs(fallback);
    if (abs >= 1e-4 && abs < Number.MAX_SAFE_INTEGER) {
        return String(fallback);
    }
    return String(fallback).replace(/e\+?/, 'e');
}

function formatPolynomialEquation(
    coeffs: number[],
    options?: {
        scaledCoeffs?: number[];
        maxAbsX?: number;
        maxAbsY?: number;
        shiftTerm?: string;
    }
): { text: string; latex: string } {
    const termsText: string[] = [];
    const termsLatex: string[] = [];
    const scaledCoeffs = options?.scaledCoeffs;
    const zeroTol = 1e-12 * (options?.maxAbsY || 1);
    const varBase = options?.shiftTerm ?? 'x';
    const maxAbsX = options?.maxAbsX && options.maxAbsX > 0 ? options.maxAbsX : 1;

    // Order highest degree down to constant for textbook presentation
    for (let p = coeffs.length - 1; p >= 0; p--) {
        const c = coeffs[p];
        const magCheck = scaledCoeffs
            ? Math.abs(scaledCoeffs[p])
            : Math.abs(c) * Math.pow(maxAbsX, p);
        if (magCheck < zeroTol && coeffs.length > 1) continue;
        const absStr = formatFloatCompact(Math.abs(c));
        if (absStr === '0' && coeffs.length > 1) continue;
        const isNeg = c < 0;
        const xPartText = p === 0 ? '' : p === 1 ? varBase : `${varBase}${p === 2 ? '²' : '³'}`;
        const xPartLatex = p === 0 ? '' : p === 1 ? varBase : `${varBase}^{${p}}`;

        if (termsText.length === 0) {
            termsText.push(`${isNeg ? '-' : ''}${absStr}${xPartText}`);
            termsLatex.push(`${isNeg ? '-' : ''}${absStr}${xPartLatex}`);
        } else {
            termsText.push(`${isNeg ? ' - ' : ' + '}${absStr}${xPartText}`);
            termsLatex.push(`${isNeg ? ' - ' : ' + '}${absStr}${xPartLatex}`);
        }
    }
    if (termsText.length === 0) {
        return { text: 'y = 0', latex: 'y = 0' };
    }
    return {
        text: `y = ${termsText.join('')}`,
        latex: `y = ${termsLatex.join('')}`,
    };
}

function safeScaledExp(a: number, exponent: number): number {
    if (a <= 0 || !Number.isFinite(a) || !Number.isFinite(exponent)) return NaN;
    if (exponent >= -700 && exponent <= 700) {
        return a * Math.exp(exponent);
    }
    const logVal = Math.log(a) + exponent;
    if (logVal > 709.78) return Infinity;
    if (logVal < -745) return 0;
    return Math.exp(logVal);
}

export function evaluateCurveFitAt(fit: CurveFitResult, x: number): number {
    if (fit.model === 'exponential') {
        if (fit.centeredCoefficients && fit.xShift !== undefined) {
            const [ac, bc] = fit.centeredCoefficients;
            return safeScaledExp(ac, bc * (x - fit.xShift));
        }
        const [a, b] = fit.coefficients;
        return safeScaledExp(a, b * x);
    }
    // Horner's method for polynomial (prefer centered/scaled coordinates to avoid cancellation)
    if (fit.centeredCoefficients && fit.xShift !== undefined) {
        const u = (x - fit.xShift) / (fit.xScale ?? 1);
        let acc = 0;
        for (let i = fit.centeredCoefficients.length - 1; i >= 0; i--) {
            acc = acc * u + fit.centeredCoefficients[i];
        }
        return acc;
    }
    let acc = 0;
    for (let i = fit.coefficients.length - 1; i >= 0; i--) {
        acc = acc * x + fit.coefficients[i];
    }
    return acc;
}

export function fitCurve(
    points: DataPoint[],
    model: RegressionModelType
): CurveFitResult | StemErrorResult {
    const n = points.length;
    if (n === 0) {
        return { ok: false, error: 'No data points provided.' };
    }
    for (let i = 0; i < n; i++) {
        if (!Number.isFinite(points[i].x) || !Number.isFinite(points[i].y)) {
            return { ok: false, error: `Point ${i + 1} contains non-finite coordinates.` };
        }
    }

    const distinctX = new Set(points.map((p) => p.x)).size;
    const minReq = model === 'cubic' ? 4 : model === 'quadratic' ? 3 : 2;
    if (n < minReq || distinctX < minReq) {
        return {
            ok: false,
            error: `${model.charAt(0).toUpperCase() + model.slice(1)} regression requires at least ${minReq} points with ${minReq} distinct x values (found ${n} points, ${distinctX} distinct x).`,
        };
    }

    let coefficients: number[];
    let xShift: number | undefined;
    let xScaleOut: number | undefined;
    let centeredCoefficients: number[] | undefined;
    let fitMethodNote: string;
    let eqText: string;
    let eqLatex: string;

    if (model === 'exponential') {
        for (let i = 0; i < n; i++) {
            if (points[i].y <= 0) {
                return {
                    ok: false,
                    error: `Exponential regression requires all y values to be strictly positive (> 0) for log-linear initialization (found y = ${points[i].y} at x = ${points[i].x}).`,
                };
            }
        }

        // Initial OLS centered around xMean: ln(y) = ln(a_c) + b*(x - xMean)
        const logPts = points.map((p) => ({ x: p.x, y: Math.log(p.y) }));
        const xMean = logPts.reduce((s, p) => s + p.x, 0) / n;
        const lMean = logPts.reduce((s, p) => s + p.y, 0) / n;
        let num = 0;
        let den = 0;
        for (const p of logPts) {
            const dx = p.x - xMean;
            num += dx * (p.y - lMean);
            den += dx * dx;
        }
        const bInit = den === 0 ? 0 : num / den;
        const aCenteredInit = Math.exp(lMean);

        let aCentered = aCenteredInit;
        let b = bInit;
        const computeSse = (ca: number, cb: number): number => {
            let s = 0;
            for (const p of points) {
                const pred = safeScaledExp(ca, cb * (p.x - xMean));
                if (!Number.isFinite(pred)) return Infinity;
                const d = p.y - pred;
                s += d * d;
            }
            return s;
        };

        let curSse = computeSse(aCentered, b);
        let lambda = 1e-3;
        let refined = false;

        for (let iter = 0; iter < 30; iter++) {
            let j00 = 0;
            let j01 = 0;
            let j11 = 0;
            let g0 = 0;
            let g1 = 0;

            for (const p of points) {
                const dx = p.x - xMean;
                const exponent = b * dx;
                if (!Number.isFinite(exponent) || Math.abs(exponent) > 700) {
                    j00 = 0;
                    break;
                }
                const e = Math.exp(exponent);
                const pred = aCentered * e;
                if (!Number.isFinite(e) || !Number.isFinite(pred)) {
                    j00 = 0;
                    break;
                }
                const res = p.y - pred;
                const j0 = e;
                const j1 = aCentered * dx * e;
                if (!Number.isFinite(j1)) {
                    j00 = 0;
                    break;
                }
                j00 += j0 * j0;
                j01 += j0 * j1;
                j11 += j1 * j1;
                g0 += j0 * res;
                g1 += j1 * res;
            }

            if (j00 === 0) break;
            const d00 = j00 * (1 + lambda) + 1e-12;
            const d11 = j11 * (1 + lambda) + 1e-12;
            const det = d00 * d11 - j01 * j01;
            if (Math.abs(det) < 1e-24) break;

            const da = (g0 * d11 - g1 * j01) / det;
            const db = (d00 * g1 - j01 * g0) / det;
            const candA = aCentered + da;
            const candB = b + db;
            const candSse = candA > 0 ? computeSse(candA, candB) : Infinity;

            if (candSse < curSse) {
                aCentered = candA;
                b = candB;
                const relImprove = (curSse - candSse) / (curSse + 1e-12);
                curSse = candSse;
                lambda = Math.max(1e-7, lambda * 0.3);
                refined = true;
                if (relImprove < 1e-12 && Math.abs(da) + Math.abs(db) < 1e-12) break;
            } else {
                lambda *= 10;
                if (lambda > 1e8) break;
            }
        }

        xShift = xMean;
        centeredCoefficients = [aCentered, b];

        let expXScale = 0;
        for (const p of points) {
            expXScale = Math.max(expXScale, Math.abs(p.x - xMean));
        }
        if (expXScale === 0) expXScale = 1;
        xScaleOut = expXScale;

        const unshiftedExp = -b * xMean;
        const unshiftedA =
            Math.abs(unshiftedExp) < 690 ? safeScaledExp(aCentered, unshiftedExp) : NaN;
        const canUnshift =
            Number.isFinite(unshiftedA) && unshiftedA >= 1e-6 && unshiftedA <= 1e6;

        const bStr = formatFloatCompact(b);
        const shiftAnchorStr = formatShiftAnchor(Math.abs(xMean), expXScale);
        if (canUnshift) {
            coefficients = [unshiftedA, b];
            const aStr = formatFloatCompact(unshiftedA);
            eqText = `y = ${aStr} · e^(${bStr}x)`;
            eqLatex = `y = ${aStr} e^{${bStr}x}`;
        } else {
            coefficients = [aCentered, b];
            const aStr = formatFloatCompact(aCentered);
            const shiftTerm =
                xMean === 0
                    ? 'x'
                    : xMean > 0
                      ? `(x - ${shiftAnchorStr})`
                      : `(x + ${shiftAnchorStr})`;
            eqText = `y = ${aStr} · e^(${bStr}${shiftTerm})`;
            eqLatex = `y = ${aStr} e^{${bStr}${shiftTerm}}`;
        }

        const baseNote = refined
            ? 'Initialized via centered log-linear OLS (ln y = ln a_c + b(x - x̄)) and refined via damped Levenberg–Marquardt nonlinear least squares.'
            : 'Computed via centered log-linear OLS on (x - x̄, ln y).';
        fitMethodNote =
            canUnshift || xMean === 0
                ? baseNote
                : `${baseNote} Expressed in shifted form around x̄ = ${xMean < 0 ? '-' : ''}${shiftAnchorStr} to prevent floating-point overflow/underflow.`;
    } else {
        const degree = model === 'linear' ? 1 : model === 'quadratic' ? 2 : 3;
        const xMean = points.reduce((s, p) => s + p.x, 0) / n;
        let xScale = 0;
        let maxAbsX = 0;
        let maxAbsY = 0;
        for (const p of points) {
            xScale = Math.max(xScale, Math.abs(p.x - xMean));
            maxAbsX = Math.max(maxAbsX, Math.abs(p.x));
            maxAbsY = Math.max(maxAbsY, Math.abs(p.y));
        }
        if (xScale === 0) xScale = 1;

        const V: number[][] = points.map((p) => {
            const u = (p.x - xMean) / xScale;
            const row = new Array<number>(degree + 1);
            row[0] = 1;
            for (let j = 1; j <= degree; j++) {
                row[j] = row[j - 1] * u;
            }
            return row;
        });
        const yVec = points.map((p) => p.y);
        const scaledBeta = solveHouseholderQr(V, yVec);
        if (!scaledBeta) {
            return {
                ok: false,
                error: 'Design matrix is rank-deficient; check for duplicate x values.',
            };
        }

        xShift = xMean;
        xScaleOut = xScale;
        centeredCoefficients = scaledBeta;

        const useShiftedForm = Math.abs(xMean) / xScale > 100;
        if (useShiftedForm) {
            const shiftedCoeffs = scaledBeta.map((b, j) => b / Math.pow(xScale, j));
            const shiftedOk = shiftedCoeffs.every(
                (c, j) => Number.isFinite(c) && (scaledBeta[j] === 0 || Math.abs(c) >= 1e-300)
            );
            const anchorStr = formatShiftAnchor(Math.abs(xMean), xScale);
            const shiftBase = xMean > 0 ? `(x - ${anchorStr})` : `(x + ${anchorStr})`;
            if (shiftedOk) {
                coefficients = shiftedCoeffs;
                const formattedEq = formatPolynomialEquation(shiftedCoeffs, {
                    scaledCoeffs: scaledBeta,
                    maxAbsY,
                    shiftTerm: shiftBase,
                });
                eqText = formattedEq.text;
                eqLatex = formattedEq.latex;
            } else {
                coefficients = scaledBeta;
                const scaleStr = formatFloatCompact(xScale);
                const formattedEq = formatPolynomialEquation(scaledBeta, {
                    scaledCoeffs: scaledBeta,
                    maxAbsY,
                    shiftTerm: `(${shiftBase}/${scaleStr})`,
                });
                eqText = formattedEq.text;
                eqLatex = formattedEq.latex;
            }
            fitMethodNote = `Solved via centered/scaled Householder QR decomposition (degree ${degree}). Expressed in shifted form around x̄ = ${xMean < 0 ? '-' : ''}${anchorStr} to prevent numerical cancellation.`;
        } else {
            coefficients = unscalePolynomial(scaledBeta, xMean, xScale);
            const formattedEq = formatPolynomialEquation(coefficients, {
                maxAbsX,
                maxAbsY,
            });
            eqText = formattedEq.text;
            eqLatex = formattedEq.latex;
            fitMethodNote = `Solved via centered/scaled Householder QR decomposition (degree ${degree}) for numerical stability.`;
        }
    }

    const evaluate = (x: number): number => {
        if (model === 'exponential' && centeredCoefficients && xShift !== undefined) {
            return safeScaledExp(
                centeredCoefficients[0],
                centeredCoefficients[1] * (x - xShift)
            );
        }
        if (centeredCoefficients && xShift !== undefined) {
            const u = (x - xShift) / (xScaleOut ?? 1);
            let acc = 0;
            for (let i = centeredCoefficients.length - 1; i >= 0; i--) {
                acc = acc * u + centeredCoefficients[i];
            }
            return acc;
        }
        let acc = 0;
        for (let i = coefficients.length - 1; i >= 0; i--) {
            acc = acc * x + coefficients[i];
        }
        return acc;
    };

    const yMean = points.reduce((s, p) => s + p.y, 0) / n;
    let sse = 0;
    let sst = 0;
    let absErrSum = 0;
    let maxAbsResidual = 0;

    const residuals: RegressionResidualPoint[] = points.map((p) => {
        const yHat = evaluate(p.x);
        const residual = p.y - yHat;
        sse += residual * residual;
        sst += (p.y - yMean) * (p.y - yMean);
        absErrSum += Math.abs(residual);
        maxAbsResidual = Math.max(maxAbsResidual, Math.abs(residual));
        return { x: p.x, y: p.y, yHat, residual };
    });

    const rSquared = sst === 0 ? (sse < 1e-12 ? 1 : 0) : 1 - sse / sst;
    const paramCount = coefficients.length;
    const adjustedRSquared =
        n > paramCount ? 1 - (1 - rSquared) * ((n - 1) / (n - paramCount)) : null;
    const rmse = Math.sqrt(sse / n);
    const mae = absErrSum / n;

    let xMin = points[0].x;
    let xMax = points[0].x;
    let yMin = points[0].y;
    let yMax = points[0].y;
    for (const p of points) {
        xMin = Math.min(xMin, p.x);
        xMax = Math.max(xMax, p.x);
        yMin = Math.min(yMin, p.y);
        yMax = Math.max(yMax, p.y);
    }

    const sampleCount = 120;
    const curveSamples: DataPoint[] = [];
    const span = xMax - xMin;
    for (let i = 0; i < sampleCount; i++) {
        const sx = xMin + (span * i) / (sampleCount - 1);
        const sy = evaluate(sx);
        if (Number.isFinite(sy)) {
            curveSamples.push({ x: sx, y: sy });
            yMin = Math.min(yMin, sy);
            yMax = Math.max(yMax, sy);
        }
    }

    return {
        ok: true,
        model,
        n,
        coefficients,
        ...(xShift !== undefined ? { xShift } : {}),
        ...(xScaleOut !== undefined ? { xScale: xScaleOut } : {}),
        ...(centeredCoefficients !== undefined ? { centeredCoefficients } : {}),
        rSquared,
        adjustedRSquared,
        rmse,
        mae,
        sse,
        sst,
        equationText: eqText,
        equationLatex: eqLatex,
        residuals,
        curveSamples,
        bounds: {
            xMin,
            xMax,
            yMin,
            yMax,
            maxAbsResidual,
        },
        fitMethodNote,
    };
}

export function compareCurveModels(points: DataPoint[]): CurveFitComparisonEntry[] {
    const models: { model: RegressionModelType; label: string }[] = [
        { model: 'linear', label: 'Linear (deg 1)' },
        { model: 'quadratic', label: 'Quadratic (deg 2)' },
        { model: 'cubic', label: 'Cubic (deg 3)' },
        { model: 'exponential', label: 'Exponential (a·eᵇˣ)' },
    ];
    return models.map((m) => ({
        model: m.model,
        label: m.label,
        result: fitCurve(points, m.model),
    }));
}
