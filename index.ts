import packageJSON from "./package.json" with {type: 'json'};
import {createHiddenElement} from "./utils/create-hidden-element";
import {getGlobal, GlobalLike} from "./utils/get-global";

/**
 * References:
 * - CSS Color Module Level 4: https://www.w3.org/TR/css-color-4/
 * - sRGB ↔ XYZ matrices, Bradford D65 ↔ D50, D50 white: CSS Color 4 sample code, https://drafts.csswg.org/css-color-4/conversions.js
 * - OKLab (Björn Ottosson, 2020): https://bottosson.github.io/posts/oklab/
 */

/** RGB channels on the 0..255 scale. */
export interface RGB {
    r: number;
    g: number;
    b: number;
    alpha?: number;
}

/** Gamma-encoded sRGB channels on the 0..1 scale (internal hub 1). */
export interface SRGB {
    r: number;
    g: number;
    b: number;
    alpha?: number
}

/** Linear-light sRGB channels on the 0..1 scale. */
export interface LRGB {
    r: number;
    g: number;
    b: number;
    alpha?: number
}

/** Hue 0..360 (degrees), saturation / lightness 0..100 (percent). */
export interface HSL {
    h: number;
    s: number;
    l: number;
    alpha?: number;
}

/** Hue 0..360 (degrees), saturation / value 0..100 (percent). Alias: HSB. */
export interface HSV {
    h: number;
    s: number;
    v: number;
    alpha?: number;
}

/** Hue 0..360 (degrees), whiteness / blackness 0..100 (percent). */
export interface HWB {
    h: number;
    w: number;
    b: number;
    alpha?: number;
}

/** Cyan / magenta / yellow 0..100 (percent). Naive, device-dependent model. */
export interface CMY {
    c: number;
    m: number;
    y: number;
    alpha?: number;
}

/** Cyan / magenta / yellow / key(black) 0..100 (percent). Naive, device-dependent model. */
export interface CMYK {
    c: number;
    m: number;
    y: number;
    k: number;
    alpha?: number;
}

/** CIE XYZ, D65 white point, normalized so that white Y = 1 (internal hub 2). */
export interface XYZ {
    x: number;
    y: number;
    z: number;
    alpha?: number;
}

/** CIE L*a*b* against a D50 white, as CSS `lab()`. L*: 0..100, a/b: unbounded (sRGB reaches roughly ±128). */
export interface Lab {
    l: number;
    a: number;
    b: number;
    alpha?: number;
}

/** CIE LCh(ab) — polar form of Lab (D50, as CSS `lch()`). L: 0..100, C ≥ 0, h: 0..360 (degrees). */
export interface LCH {
    l: number;
    c: number;
    h: number;
    alpha?: number;
}

/** OKLab (Ottosson 2020). L: 0..1, a/b roughly ±0.4 within sRGB. */
export interface OKLab {
    l: number;
    a: number;
    b: number;
    alpha?: number;
}

/** OKLCH — polar form of OKLab. L: 0..1, C ≥ 0, h: 0..360 (degrees). */
export interface OKLCH {
    l: number;
    c: number;
    h: number;
    alpha?: number;
}

/** ITU-R BT.601 analog YUV. Y: 0..1, U: ±0.436, V: ±0.615. */
export interface YUV {
    y: number;
    u: number;
    v: number;
    alpha?: number;
}

/** JPEG (JFIF) full-range YCbCr on the 0..255 scale, Cb/Cr offset by 128. */
export interface YCbCr {
    y: number;
    cb: number;
    cr: number;
    alpha?: number;
}

/** NTSC YIQ (FCC coefficients). Y: 0..1. */
export interface YIQ {
    y: number;
    i: number;
    q: number;
    alpha?: number;
}

/** Identifier of every color space this kit can parse, convert, and serialize. */
export type ColorSpace =
    'hex' | 'rgb' | 'hsl' | 'hsv' | 'hwb' | 'cmy' | 'cmyk'
    | 'yuv' | 'ycbcr' | 'yiq'
    | 'xyz' | 'lab' | 'lch' | 'oklab' | 'oklch';

/** A channel value in any supported space — a hex string or a channel object. */
export type ColorValue =
    string | RGB | HSL | HSV | HWB | CMY | CMYK
    | YUV | YCbCr | YIQ | XYZ | Lab | LCH | OKLab | OKLCH;

/**
 * Channel-object inputs accepted by {@link ColorKitInstance.parse} / {@link ColorKitInstance.to}. The color
 * space is inferred from the key signature (e.g. `{r, g, b}` → rgb,
 * `{h, w, b}` → hwb, `{y, cb, cr}` → ycbcr). `{h, s, b}` is treated as
 * HSB and normalized to the hsv space.
 */
export type ColorObjectInput =
    RGB | HSL | HSV | HWB | CMY | CMYK
    | YUV | YCbCr | YIQ | XYZ | Lab | LCH | OKLab | OKLCH
    | { h: number; s: number; b: number; alpha?: number };

/**
 * Immutable color object returned by every ColorKit entry point. It keeps a
 * copy of the channels it was given; the Color and its `value` are frozen
 * where `Object.freeze` exists.
 *
 * A Color keeps its channels in its own space (`space` / `value`), so
 * conversions among perceptual spaces (xyz / lab / lch / oklab / oklch)
 * route directly through XYZ without an sRGB round trip — wide-gamut
 * values are preserved losslessly.
 *
 * @example
 * const color = ColorKit.parse('#ff6b35').to('oklch');
 * color.space;       // 'oklch'
 * color.value;       // { l: 0.7045166705279484, c: 0.19259458989549297, h: 39.230788982124295, alpha: undefined }
 * color.css();       // 'oklch(0.7045 0.1926 39.23)' — only css() rounds
 * color.css('hsl');  // 'hsl(16deg 100% 60.4%)'
 */
export interface Color {
    /** The color space this instance currently lives in. */
    readonly space: ColorSpace;
    /** Channel values in {@link Color.space}. A string when the space is `'hex'`. */
    readonly value: ColorValue;
    /** Alpha channel in 0..1, or `undefined` where the input states none (a stated `/ 1` stays `1`). */
    readonly alpha: number | undefined;
    /**
     * Converts to another space, returning a new Color. The original is untouched.
     * @param space - Target color space.
     */
    to: (space: ColorSpace) => Color;
    /**
     * Serializes to a CSS-style functional string.
     * @param space - Target space to serialize as. Omit to serialize the current space.
     */
    css: (space?: ColorSpace) => string;
    /**
     * Whether the color fits inside the sRGB gamut.
     * @param epsilon - Numeric tolerance for the 0..1 bounds check. Default `1e-6`.
     */
    inGamut: (epsilon?: number) => boolean;
    /** Equivalent to `css()` with no argument. */
    toString: () => string;
}

/**
 * The ColorKit singleton: reads a color written in any of its spaces, converts it
 * and writes it as CSS.
 *
 * @example
 * import ColorKit from 'web-color-kit';
 *
 * ColorKit.parse('#ff6b35').css('oklch'); // 'oklch(0.7045 0.1926 39.23)'
 */
export interface ColorKitInstance {
    /**
     * The installed package version.
     */
    readonly version: string;

    /**
     * Parses a color string or channel object, auto-detecting its space, and
     * returns a {@link Color} living in that space.
     *
     * Strings cover CSS notations (hex, rgb()/rgba(), hsl()/hsla(), hwb(),
     * lab(), lch(), oklab(), oklch(), device-cmyk(), color(xyz-d65 ...)) and
     * non-CSS notations (hsv()/hsb(), cmy(), cmyk(), yuv(), ycbcr(), yiq()),
     * with legacy comma and modern slash-alpha syntaxes, percentage channels,
     * and deg/grad/rad/turn angles. Anything else (named colors, color-mix(),
     * relative colors, color() spaces other than xyz) resolves through the
     * browser (DOM required) to an 8-bit `rgb` Color.
     *
     * Objects are detected by key signature — see {@link ColorObjectInput}.
     *
     * @param input - Color string or channel object.
     * @returns A {@link Color} in the detected space.
     * @throws When the string or key signature cannot be recognized, or the string needs a DOM and none is available.
     * @example
     * ColorKit.parse('#ff6b35');                   // Color { space: 'hex' }
     * ColorKit.parse('lab(64.17% 55.56 57.81)');   // Color { space: 'lab' }
     * ColorKit.parse({r: 255, g: 107, b: 53});     // Color { space: 'rgb' }
     * ColorKit.parse({l: 0.7, c: 0.19, h: 39});    // Color { space: 'oklch' }
     */
    parse(input: string | ColorObjectInput): Color;

    /**
     * Wraps a channel value with an explicitly named source space, bypassing
     * auto-detection. Use to force ambiguous inputs, e.g. a CIE Lab value with
     * L* ≤ 1 that the heuristic would otherwise classify as OKLab.
     *
     * @param value - Channel value in `space`.
     * @param space - The space `value` belongs to.
     * @throws When `value` is not a value of `space`: a hex string for `'hex'`, else an object with exactly that
     * space's keys holding numbers (`{h, s, b}` is taken for `'hsv'`).
     * @example
     * ColorKit.from({l: 0.5, a: 10, b: 10}, 'lab'); // forced CIE Lab
     */
    from(value: ColorValue, space: ColorSpace): Color;

    /**
     * Parses the input (identically to {@link ColorKitInstance.parse}) and immediately converts
     * it, returning a {@link Color} in the target space.
     *
     * @param input - Color string or channel object.
     * @param space - Target color space.
     * @example
     * ColorKit.to('#ff6b35', 'cmyk');                 // Color { space: 'cmyk' }
     * ColorKit.to({r: 255, g: 107, b: 53}, 'oklch');  // Color { space: 'oklch' }
     */
    to(input: string | ColorObjectInput, space: ColorSpace): Color;

    /**
     * Low-level value-to-value conversion between any two supported spaces.
     *
     * Routing:
     * 1. perceptual → perceptual: direct through XYZ (wide-gamut safe).
     * 2. everything else: through the sRGB hub (RGB-derived pairs involve no gamma or matrix math).
     *
     * @param value - Channel value in the `from` space.
     * @param from - Source color space.
     * @param to - Target color space.
     * @returns Channel value in the `to` space. Alpha is propagated as-is.
     * @throws When `value` is not a value of `from`, as {@link ColorKitInstance.from} checks it.
     * @example
     * ColorKit.convert('#ff6b35', 'hex', 'oklch'); // { l: 0.7045166705279484, c: 0.19259458989549297, h: 39.230788982124295, alpha: undefined }
     */
    convert(value: ColorValue, from: ColorSpace, to: ColorSpace): ColorValue;

    /**
     * Serializes a channel value to a functional-notation string.
     *
     * CSS-standard spaces (hex, rgb, hsl, hwb, lab, lch, oklab, oklch, xyz via
     * `color(xyz-d65 ...)`, cmyk via `device-cmyk(...)`) produce valid CSS.
     * Non-CSS spaces (hsv, cmy, yuv, ycbcr, yiq) use the same notation shape
     * for readability but are not browser-parsable. The hue is written as given;
     * {@link Color.css} writes `none` for a hue a conversion left powerless.
     *
     * @param value - Channel value in `space`.
     * @param space - The space `value` belongs to.
     * @throws When `value` is not a value of `space`, as {@link ColorKitInstance.from} checks it.
     */
    toCss(value: ColorValue, space: ColorSpace): string;
}

const EPSILON: number = typeof Number.EPSILON === 'undefined' ? Math.pow(2, -52) : Number.EPSILON;
// A hue is powerless at or past these — CSS Color 4 §4.4.1 and each function's "Powerless hue ε":
// hsl() S ≤ 0.001 (%), hwb() W + B ≥ 99.999 (%), lch() C ≤ 0.0015, oklch() C ≤ 0.000004.
const HSL_POWERLESS: number = 0.001;
const HWB_POWERLESS: number = 99.999;
const LCH_POWERLESS: number = 0.0015;
const OKLCH_POWERLESS: number = 0.000004;
// Made on first use, so importing has no side effect (`sideEffects: false`).
let context: CanvasRenderingContext2D | null | undefined = undefined;

function getContext(document: Document): CanvasRenderingContext2D | null {
    if (context === undefined) {
        try {
            const canvas: HTMLCanvasElement = document.createElement('canvas');

            context = typeof canvas.getContext === 'function' ? canvas.getContext('2d', {willReadFrequently: true}) : null;
        } catch (_) {
            context = null;
        }
    }

    return context;
}

function isNotANumber(value: number): boolean {
    return value !== value;
}

// Math.cbrt is ES2015 (absent in IE); the fallback keeps the sign of negative input.
function cubeRoot(value: number): number {
    if (typeof Math.cbrt === 'function') return Math.cbrt(value);

    return value < 0 ? -Math.pow(-value, 1 / 3) : Math.pow(value, 1 / 3);
}

function freeze<T>(value: T): T {
    return typeof Object.freeze === 'function' ? Object.freeze(value) : value;
}

/** Shallow copy of a channel object, so later changes to the caller's object do not reach a Color. */
function copyChannels(value: ColorValue): ColorValue {
    if (typeof value !== 'object' || value === null) return value;

    const copy: Record<string, unknown> = {};

    for (const key in value) {
        if (!Object.prototype.hasOwnProperty.call(value, key)) continue;

        const channel: unknown = (value as unknown as Record<string, unknown>)[key];

        // Alpha is 0..1 wherever it comes from, as a string's alpha is clamped when parsed.
        copy[key] = key === 'alpha' && typeof channel === 'number' ? clamp(channel) : channel;
    }

    return copy as unknown as ColorValue;
}

function clamp(value: number, low: number = 0, high: number = 1): number {
    return Math.min(high, Math.max(low, value));
}

function mod360(value: number): number {
    return ((value % 360) + 360) % 360;
}

function round(value: number, pow: number = 4): number {
    const f: number = Math.pow(10, pow);

    return Math.round((value + EPSILON) * f) / f;
}

/** The DOM fallback reports an opaque color as `undefined` alpha, as {@link Color.alpha} documents. */
function opaqueAsUndefined(alpha: number): number | undefined {
    return alpha >= 1 ? undefined : alpha;
}

/**
 * Browser-assisted fallback parser for strings no built-in pattern matches
 * (named colors, `color-mix(...)`, relative colors, `color()` spaces other
 * than xyz, etc.). Resolves through a canvas 2D context first, then through
 * `getComputedStyle` on a hidden element.
 *
 * DOM-only: throws in environments without `document`.
 *
 * @param color - Any CSS color string the current browser understands.
 * @returns Resolved RGB channels on the 0..255 scale; `alpha` is `undefined` when opaque.
 * @throws When the string is not a supported color or no DOM is available.
 */
// What a value resolves to depends on where it is used, so it names no color by itself:
// CSS-wide keywords, currentcolor, and substitution functions.
const CONTEXT_DEPENDENT: RegExp = /^(inherit|initial|unset|revert|revert-layer|currentcolor)$|(^|[^a-z-])(var|env|attr)\(/i;

function parseColor(color: string): RGB {
    if (CONTEXT_DEPENDENT.test(color.replace(/^\s+|\s+$/g, ''))) throw new Error('Not supported color: \"' + color + '\".');
    if (typeof CSS !== 'undefined' && CSS.supports && !CSS.supports('color', color)) throw new Error('Not supported color: \"' + color + '\".');

    const global: GlobalLike = getGlobal();
    const document: Document | undefined = global.document;

    if (typeof document === 'undefined' || document === null || typeof document.createElement !== 'function') throw new Error('Cannot resolve color without a DOM: \"' + color + '\".');

    const context: CanvasRenderingContext2D | null = getContext(document);

    if (context !== null) {
        try {
            // An unparsable fillStyle is ignored and the previous one kept (HTML fillStyle setter),
            // so the string is set over two different colors: only a valid one reads back the same.
            context.fillStyle = '#000000';
            context.fillStyle = color;

            const first: string | CanvasGradient | CanvasPattern = context.fillStyle;

            context.fillStyle = '#ffffff';
            context.fillStyle = color;

            if (context.fillStyle !== first) throw new Error('Not supported color: \"' + color + '\".');

            context.clearRect(0, 0, 1, 1);
            context.fillRect(0, 0, 1, 1);

            const data: Uint8ClampedArray = context.getImageData(0, 0, 1, 1).data;

            return {
                r: data[0],
                g: data[1],
                b: data[2],
                alpha: opaqueAsUndefined(parseFloat((data[3] / 255).toFixed(2)))
            };
        } catch (_) {
        }
    }

    const parent: HTMLElement | null = document.body || document.documentElement;

    if (parent === null || typeof global.getComputedStyle !== 'function') throw new Error('Cannot resolve color without a DOM: \"' + color + '\".');

    const div: HTMLDivElement = createHiddenElement('div');

    div.style.color = color;

    // An invalid value leaves the declaration empty (CSSOM); the inherited color would be read otherwise.
    if (div.style.color === '') throw new Error('Not supported color: \"' + color + '\".');

    parent.appendChild(div);

    let computed: RGB | null = null;

    try {
        computed = readComputedColor(global.getComputedStyle(div).color);
    } catch (_) {
    } finally {
        parent.removeChild(div);
    }

    if (computed === null) throw new Error('Not supported color: \"' + color + '\".');

    return computed;
}

// The notations a computed `color` is written in (CSS Color 4 §16), besides color():
// rgb()/rgba() and hsl()/hwb() of sRGB, lab()/lch()/oklab()/oklch(); any channel may be `none`.
const COMPUTED_NOTATIONS: Record<string, boolean> = {rgb: true, rgba: true, hsl: true, hsla: true, hwb: true, lab: true, lch: true, oklab: true, oklch: true};

/**
 * Reads a computed `color` value as 8-bit sRGB, clipped to the sRGB gamut as the
 * canvas path's pixel is. `null` for a notation this list does not hold.
 */
function readComputedColor(computed: string): RGB | null {
    const matched: RegExpMatchArray | null = computed.trim().match(FUNCTION_PATTERN);

    if (matched === null) return null;

    const name: string = matched[1].toLowerCase();
    const split: SplitResult = splitComponents(matched[2]);
    let srgb: SRGB | undefined = undefined;

    if (name === 'color') {
        if (split.components.length !== 4) return null;

        srgb = predefinedToSrgb(
            split.components[0].toLowerCase(),
            parseNumberToken(split.components[1], 1),
            parseNumberToken(split.components[2], 1),
            parseNumberToken(split.components[3], 1),
            parseAlphaToken(split.alphaToken)
        );
    } else if (COMPUTED_NOTATIONS[name] === true) {
        const detected: Detected = FUNCTION_PARSERS[name](split);

        srgb = SPOKES[detected.space].toSrgb(detected.value);
    }

    if (srgb === undefined) return null;

    return {
        r: Math.round(clamp(srgb.r) * 255),
        g: Math.round(clamp(srgb.g) * 255),
        b: Math.round(clamp(srgb.b) * 255),
        alpha: srgb.alpha === undefined ? undefined : opaqueAsUndefined(parseFloat(srgb.alpha.toFixed(2)))
    };
}

/* ─────────────────────────── String tokenizers ─────────────────────────── */

const HEX_PATTERN: RegExp = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNCTION_PATTERN: RegExp = /^([a-z][a-z0-9-]*)\(\s*([^)]*)\s*\)$/i;
const HUE_PATTERN: RegExp = /^(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(deg|grad|rad|turn)?$/i;
const NUMBER_PATTERN: RegExp = /^(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%)?$/i;

interface SplitResult {
    components: string[];
    alphaToken: string | undefined;
}

/** Splits a function body into channel tokens and an optional `/ alpha` token.
 *  Legacy commas are normalized to whitespace, so both syntaxes are accepted. */
function splitComponents(body: string): SplitResult {
    const slashIndex: number = body.indexOf('/');
    let main: string = body;
    let alphaToken: string | undefined = undefined;

    if (slashIndex !== -1) {
        main = body.slice(0, slashIndex);
        alphaToken = body.slice(slashIndex + 1).trim();
    }

    const components: string[] = main.replace(/,/g, ' ').trim().split(/\s+/).filter(function (token: string): boolean {
        return token.length > 0;
    });

    return {components: components, alphaToken: alphaToken};
}

/** Promotes the trailing argument of legacy comma syntax (e.g. `rgba(r, g, b, a)`) to the alpha slot. */
function extractLegacyAlpha(split: SplitResult, channels: number): SplitResult {
    if (split.alphaToken === undefined && split.components.length === channels + 1) {
        return {
            components: split.components.slice(0, channels),
            alphaToken: split.components[channels]
        };
    }

    return split;
}

/**
 * Parses a numeric or percentage token.
 *
 * @param token - Raw token, e.g. `'53.66'`, `'58%'`, `'none'`.
 * @param percentScale - The value `'100%'` maps to (per CSS Color 4: lab a/b → 125, lch C → 150, oklab a/b and oklch C → 0.4).
 */
function parseNumberToken(token: string, percentScale: number): number {
    if (token === 'none') return 0;

    const matched: RegExpMatchArray | null = token.match(NUMBER_PATTERN);

    if (matched === null) throw new Error('Failed to parse component: \"' + token + '\".');

    const value: number = parseFloat(matched[1]);

    if (isNotANumber(value)) throw new Error('Failed to parse component: \"' + token + '\".');

    return matched[2] === '%' ? (value / 100) * percentScale : value;
}

/** Parses an angle token, normalizing deg / grad / rad / turn to degrees in 0..360. */
function parseHueToken(token: string): number {
    if (token === 'none') return 0;

    const matched: RegExpMatchArray | null = token.match(HUE_PATTERN);

    if (matched === null) throw new Error('Failed to parse hue: \"' + token + '\".');

    const value: number = parseFloat(matched[1]);
    const unit: string = (matched[2] || 'deg').toLowerCase();

    if (isNotANumber(value)) throw new Error('Failed to parse hue: \"' + token + '\".');

    if (unit === 'grad') return mod360(value * 0.9);
    if (unit === 'rad') return mod360((value * 180) / Math.PI);
    if (unit === 'turn') return mod360(value * 360);

    return mod360(value);
}

function parseAlphaToken(token: string | undefined): number | undefined {
    if (token === undefined || token === 'none') return undefined;

    return clamp(parseNumberToken(token, 1));
}

/**
 * CMY(K)-only channel parser accepting three common idioms:
 * `'58%'` → 58, `0.58` (fraction ≤ 1) → 58, `58` (plain 0..100) → 58.
 */
function parseFractionOrPercent(token: string): number {
    const value: number = parseNumberToken(token, 100);

    return token.charAt(token.length - 1) !== '%' && Math.abs(value) <= 1 ? value * 100 : value;
}

/* ─────────────────── Per-notation component parsers ─────────────────── */

function parseRgbComponents(split: SplitResult): RGB {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('rgb() expects 3 channels.');

    return {
        r: parseNumberToken(normalized.components[0], 255),
        g: parseNumberToken(normalized.components[1], 255),
        b: parseNumberToken(normalized.components[2], 255),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

function parseHslComponents(split: SplitResult): HSL {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('hsl() expects 3 channels.');

    return {
        h: parseHueToken(normalized.components[0]),
        s: parseNumberToken(normalized.components[1], 100),
        l: parseNumberToken(normalized.components[2], 100),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

function parseHsvComponents(split: SplitResult): HSV {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('hsv()/hsb() expects 3 channels.');

    return {
        h: parseHueToken(normalized.components[0]),
        s: parseNumberToken(normalized.components[1], 100),
        v: parseNumberToken(normalized.components[2], 100),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

function parseHwbComponents(split: SplitResult): HWB {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('hwb() expects 3 channels.');

    return {
        h: parseHueToken(normalized.components[0]),
        w: parseNumberToken(normalized.components[1], 100),
        b: parseNumberToken(normalized.components[2], 100),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

function parseCmyComponents(split: SplitResult): CMY {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('cmy() expects 3 channels.');

    return {
        c: parseFractionOrPercent(normalized.components[0]),
        m: parseFractionOrPercent(normalized.components[1]),
        y: parseFractionOrPercent(normalized.components[2]),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

function parseCmykComponents(split: SplitResult): CMYK {
    const normalized: SplitResult = extractLegacyAlpha(split, 4);

    if (normalized.components.length !== 4) throw new Error('cmyk() expects 4 channels.');

    return {
        c: parseFractionOrPercent(normalized.components[0]),
        m: parseFractionOrPercent(normalized.components[1]),
        y: parseFractionOrPercent(normalized.components[2]),
        k: parseFractionOrPercent(normalized.components[3]),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

/** CSS Color 4 §9.3 — for lab(), 100% on a/b maps to ±125. */
function parseLabComponents(split: SplitResult): Lab {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('lab() expects 3 channels.');

    return {
        l: parseNumberToken(normalized.components[0], 100),
        a: parseNumberToken(normalized.components[1], 125),
        b: parseNumberToken(normalized.components[2], 125),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

/** CSS Color 4 §9.4 — for lch(), 100% on C maps to 150. */
function parseLchComponents(split: SplitResult): LCH {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('lch() expects 3 channels.');

    return {
        l: parseNumberToken(normalized.components[0], 100),
        c: parseNumberToken(normalized.components[1], 150),
        h: parseHueToken(normalized.components[2]),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

/** CSS Color 4 §9.5 — for oklab(), 100% on L maps to 1 and on a/b to ±0.4. */
function parseOklabComponents(split: SplitResult): OKLab {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('oklab() expects 3 channels.');

    return {
        l: parseNumberToken(normalized.components[0], 1),
        a: parseNumberToken(normalized.components[1], 0.4),
        b: parseNumberToken(normalized.components[2], 0.4),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

/** CSS Color 4 §9.6 — for oklch(), 100% on C maps to 0.4. */
function parseOklchComponents(split: SplitResult): OKLCH {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('oklch() expects 3 channels.');

    return {
        l: parseNumberToken(normalized.components[0], 1),
        c: parseNumberToken(normalized.components[1], 0.4),
        h: parseHueToken(normalized.components[2]),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

function parseYuvComponents(split: SplitResult): YUV {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('yuv() expects 3 channels.');

    return {
        y: parseNumberToken(normalized.components[0], 1),
        u: parseNumberToken(normalized.components[1], 1),
        v: parseNumberToken(normalized.components[2], 1),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

function parseYcbcrComponents(split: SplitResult): YCbCr {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('ycbcr() expects 3 channels.');

    return {
        y: parseNumberToken(normalized.components[0], 255),
        cb: parseNumberToken(normalized.components[1], 255),
        cr: parseNumberToken(normalized.components[2], 255),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

function parseYiqComponents(split: SplitResult): YIQ {
    const normalized: SplitResult = extractLegacyAlpha(split, 3);

    if (normalized.components.length !== 3) throw new Error('yiq() expects 3 channels.');

    return {
        y: parseNumberToken(normalized.components[0], 1),
        i: parseNumberToken(normalized.components[1], 1),
        q: parseNumberToken(normalized.components[2], 1),
        alpha: parseAlphaToken(normalized.alphaToken)
    };
}

/** Whether `color()` names a space this kit parses itself; any other is left to the browser. */
function isOwnColorFunctionSpace(split: SplitResult): boolean {
    const spaceId: string = (split.components[0] || '').toLowerCase();

    return spaceId === 'xyz' || spaceId === 'xyz-d65';
}

/** `color(xyz-d65 x y z / a)` — the first component is the space identifier. */
function parseColorFunction(split: SplitResult): XYZ {
    const spaceId: string = (split.components[0] || '').toLowerCase();

    if (split.components.length !== 4) throw new Error('color(' + spaceId + ') expects 3 channels.');

    return {
        x: parseNumberToken(split.components[1], 1),
        y: parseNumberToken(split.components[2], 1),
        z: parseNumberToken(split.components[3], 1),
        alpha: parseAlphaToken(split.alphaToken)
    };
}

/* ───────────── Hub 1 (sRGB 0..1) ↔ RGB-derived spokes ───────────── */

/** Parses `#RGB`, `#RGBA`, `#RRGGBB`, or `#RRGGBBAA` into sRGB 0..1. */
function hexToSrgb(hex: string): SRGB {
    let stripped: string = hex.replace(/^#/, '').trim();

    if (/^[0-9a-f]{3,4}$/i.test(stripped)) {
        let expanded: string = '';

        for (let index: number = 0; index < stripped.length; index++) expanded += stripped.charAt(index) + stripped.charAt(index);

        stripped = expanded;
    }

    if (!/^[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(stripped)) throw new Error('Invalid hex color: \"' + hex + '\".');

    const packed: number = parseInt(stripped.slice(0, 6), 16);
    const alpha: number | undefined = stripped.length === 8 ? parseInt(stripped.slice(6, 8), 16) / 255 : undefined;

    return {
        r: ((packed >> 16) & 255) / 255,
        g: ((packed >> 8) & 255) / 255,
        b: (packed & 255) / 255,
        alpha: alpha
    };
}

/** Serializes sRGB to `#rrggbb`, appending an alpha byte when alpha < 1. */
function srgbToHex(color: SRGB): string {
    function toHexPair(value: number): string {
        const hex: string = Math.round(clamp(value) * 255).toString(16);

        return hex.length === 1 ? '0' + hex : hex;
    }

    const base: string = '#' + toHexPair(color.r) + toHexPair(color.g) + toHexPair(color.b);

    return color.alpha !== undefined && color.alpha < 1 ? base + toHexPair(color.alpha) : base;
}

function rgbToSrgb(color: RGB): SRGB {
    return {r: color.r / 255, g: color.g / 255, b: color.b / 255, alpha: color.alpha};
}

function srgbToRgb(color: SRGB): RGB {
    return {r: clamp(color.r) * 255, g: clamp(color.g) * 255, b: clamp(color.b) * 255, alpha: color.alpha};
}

/** Hue in degrees of an sRGB color with a nonzero `delta` (max − min) — CSS Color 4 sample code (`rgbToHue`). */
function srgbHue(color: SRGB, max: number, delta: number): number {
    let hue: number;

    if (max === color.r) hue = (color.g - color.b) / delta + (color.g < color.b ? 6 : 0);
    else if (max === color.g) hue = (color.b - color.r) / delta + 2;
    else hue = (color.r - color.g) / delta + 4;

    return hue * 60;
}

/** CSS Color 4 §7.2 sample code (`rgbToHsl`); a powerless hue is reported as 0. */
function srgbToHsl(color: SRGB): HSL {
    const max: number = Math.max(color.r, color.g, color.b);
    const min: number = Math.min(color.r, color.g, color.b);
    const delta: number = max - min;
    const lightness: number = (max + min) / 2;
    let hue: number = 0;
    let saturation: number = 0;

    if (delta !== 0) {
        saturation = Math.abs(lightness) <= 1e-5 || Math.abs(1 - lightness) < 1e-5 ? 0 : ((max - lightness) / Math.min(lightness, 1 - lightness)) * 100;
        hue = srgbHue(color, max, delta);
    }

    // Far out of gamut the saturation turns negative: the spec turns the hue half round instead.
    if (saturation < 0) {
        hue += 180;
        saturation = -saturation;
    }

    if (saturation <= HSL_POWERLESS) {
        hue = 0;
        saturation = 0;
    }

    return {h: mod360(hue), s: saturation, l: lightness * 100, alpha: color.alpha};
}

function hslToSrgb(color: HSL): SRGB {
    const saturation: number = color.s / 100;
    const lightness: number = color.l / 100;
    const hue: number = mod360(color.h);

    function channel(n: number): number {
        const k: number = (n + hue / 30) % 12;
        const a: number = saturation * Math.min(lightness, 1 - lightness);

        return lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    }

    return {r: channel(0), g: channel(8), b: channel(4), alpha: color.alpha};
}

/** HSV is not CSS: its hue is taken as powerless at the saturation where HSL's is, and reported as 0. */
function srgbToHsv(color: SRGB): HSV {
    const max: number = Math.max(color.r, color.g, color.b);
    const min: number = Math.min(color.r, color.g, color.b);
    const delta: number = max - min;
    const saturation: number = max === 0 ? 0 : (delta / max) * 100;

    if (Math.abs(saturation) <= HSL_POWERLESS) return {h: 0, s: 0, v: max * 100, alpha: color.alpha};

    return {h: mod360(srgbHue(color, max, delta)), s: saturation, v: max * 100, alpha: color.alpha};
}

function hsvToSrgb(color: HSV): SRGB {
    const saturation: number = color.s / 100;
    const value: number = color.v / 100;
    const hue: number = mod360(color.h);

    function channel(n: number): number {
        const k: number = (n + hue / 60) % 6;

        return value - value * saturation * Math.max(0, Math.min(k, 4 - k, 1));
    }

    return {r: channel(5), g: channel(3), b: channel(1), alpha: color.alpha};
}

/** CSS Color 4 §8.2 sample code (`rgbToHwb`); a powerless hue is reported as 0. */
function srgbToHwb(color: SRGB): HWB {
    const max: number = Math.max(color.r, color.g, color.b);
    const min: number = Math.min(color.r, color.g, color.b);
    const whiteness: number = min * 100;
    const blackness: number = (1 - max) * 100;
    const hue: number = max === min || whiteness + blackness >= HWB_POWERLESS ? 0 : srgbHue(color, max, max - min);

    return {h: mod360(hue), w: whiteness, b: blackness, alpha: color.alpha};
}

function hwbToSrgb(color: HWB): SRGB {
    const whiteness: number = color.w / 100;
    const blackness: number = color.b / 100;

    if (whiteness + blackness >= 1) {
        const gray: number = whiteness / (whiteness + blackness);

        return {r: gray, g: gray, b: gray, alpha: color.alpha};
    }

    const base: SRGB = hslToSrgb({h: color.h, s: 100, l: 50});

    function mix(channel: number): number {
        return channel * (1 - whiteness - blackness) + whiteness;
    }

    return {r: mix(base.r), g: mix(base.g), b: mix(base.b), alpha: color.alpha};
}

/** Naive conversion — print-accurate CMY(K) requires ICC profiles; treat as an approximation. */
function srgbToCmy(color: SRGB): CMY {
    return {c: (1 - color.r) * 100, m: (1 - color.g) * 100, y: (1 - color.b) * 100, alpha: color.alpha};
}

function cmyToSrgb(color: CMY): SRGB {
    return {r: 1 - color.c / 100, g: 1 - color.m / 100, b: 1 - color.y / 100, alpha: color.alpha};
}

function srgbToCmyk(color: SRGB): CMYK {
    const key: number = 1 - Math.max(color.r, color.g, color.b);

    if (key >= 1) return {c: 0, m: 0, y: 0, k: 100, alpha: color.alpha};

    const denominator: number = 1 - key;

    return {
        c: ((1 - color.r - key) / denominator) * 100,
        m: ((1 - color.g - key) / denominator) * 100,
        y: ((1 - color.b - key) / denominator) * 100,
        k: key * 100,
        alpha: color.alpha
    };
}

function cmykToSrgb(color: CMYK): SRGB {
    const key: number = color.k / 100;

    return {
        r: (1 - color.c / 100) * (1 - key),
        g: (1 - color.m / 100) * (1 - key),
        b: (1 - color.y / 100) * (1 - key),
        alpha: color.alpha
    };
}

/** ITU-R BT.601 analog form (Y: 0..1, U: ±0.436, V: ±0.615). */
function srgbToYuv(color: SRGB): YUV {
    return {
        y: 0.299 * color.r + 0.587 * color.g + 0.114 * color.b,
        u: -0.14713 * color.r - 0.28886 * color.g + 0.436 * color.b,
        v: 0.615 * color.r - 0.51499 * color.g - 0.10001 * color.b,
        alpha: color.alpha
    };
}

function yuvToSrgb(color: YUV): SRGB {
    return {
        r: color.y + 1.13983 * color.v,
        g: color.y - 0.39465 * color.u - 0.58060 * color.v,
        b: color.y + 2.03211 * color.u,
        alpha: color.alpha
    };
}

/** JPEG (JFIF) full-range, 0..255 scale, Cb/Cr offset by 128. */
function srgbToYcbcr(color: SRGB): YCbCr {
    const red: number = color.r * 255;
    const green: number = color.g * 255;
    const blue: number = color.b * 255;

    return {
        y: 0.299 * red + 0.587 * green + 0.114 * blue,
        cb: 128 - 0.168736 * red - 0.331264 * green + 0.5 * blue,
        cr: 128 + 0.5 * red - 0.418688 * green - 0.081312 * blue,
        alpha: color.alpha
    };
}

function ycbcrToSrgb(color: YCbCr): SRGB {
    const cb: number = color.cb - 128;
    const cr: number = color.cr - 128;

    return {
        r: (color.y + 1.402 * cr) / 255,
        g: (color.y - 0.344136 * cb - 0.714136 * cr) / 255,
        b: (color.y + 1.772 * cb) / 255,
        alpha: color.alpha
    };
}

/** NTSC (FCC coefficients). */
function srgbToYiq(color: SRGB): YIQ {
    return {
        y: 0.299 * color.r + 0.587 * color.g + 0.114 * color.b,
        i: 0.595716 * color.r - 0.274453 * color.g - 0.321263 * color.b,
        q: 0.211456 * color.r - 0.522591 * color.g + 0.311135 * color.b,
        alpha: color.alpha
    };
}

function yiqToSrgb(color: YIQ): SRGB {
    return {
        r: color.y + 0.9563 * color.i + 0.6210 * color.q,
        g: color.y - 0.2721 * color.i - 0.6474 * color.q,
        b: color.y - 1.1070 * color.i + 1.7046 * color.q,
        alpha: color.alpha
    };
}

/* ───────────── Hub 1 (sRGB) ↔ Hub 2 (XYZ D65) bridge ───────────── */

/**
 * sRGB transfer function (IEC 61966-2-1), extended to negative values by
 * reflection about the origin — CSS Color 4 sample code (`lin_sRGB`, `gam_sRGB`).
 */
function linearizeChannel(channel: number): number {
    const magnitude: number = Math.abs(channel);

    if (magnitude <= 0.04045) return channel / 12.92;

    return (channel < 0 ? -1 : 1) * Math.pow((magnitude + 0.055) / 1.055, 2.4);
}

function delinearizeChannel(channel: number): number {
    const magnitude: number = Math.abs(channel);

    if (magnitude <= 0.0031308) return channel * 12.92;

    return (channel < 0 ? -1 : 1) * (1.055 * Math.pow(magnitude, 1 / 2.4) - 0.055);
}

function srgbToLinear(color: SRGB): LRGB {
    return {r: linearizeChannel(color.r), g: linearizeChannel(color.g), b: linearizeChannel(color.b), alpha: color.alpha};
}

function linearToSrgb(color: LRGB): SRGB {
    return {r: delinearizeChannel(color.r), g: delinearizeChannel(color.g), b: delinearizeChannel(color.b), alpha: color.alpha};
}

/**
 * Linear sRGB ↔ XYZ (D65) — CSS Color 4 sample code (`lin_sRGB_to_XYZ`, `XYZ_to_lin_sRGB`).
 * Its D65 white is the one its Bradford matrices below assume, so sRGB white stays neutral in Lab.
 */
function linearToXyz(color: LRGB): XYZ {
    return {
        x: 506752 / 1228815 * color.r + 87881 / 245763 * color.g + 12673 / 70218 * color.b,
        y: 87098 / 409605 * color.r + 175762 / 245763 * color.g + 12673 / 175545 * color.b,
        z: 7918 / 409605 * color.r + 87881 / 737289 * color.g + 1001167 / 1053270 * color.b,
        alpha: color.alpha
    };
}

function xyzToLinear(color: XYZ): LRGB {
    return {
        r: 12831 / 3959 * color.x - 329 / 214 * color.y - 1974 / 3959 * color.z,
        g: -851781 / 878810 * color.x + 1648619 / 878810 * color.y + 36519 / 878810 * color.z,
        b: 705 / 12673 * color.x - 2585 / 12673 * color.y + 705 / 667 * color.z,
        alpha: color.alpha
    };
}

function srgbToXyz(color: SRGB): XYZ {
    return linearToXyz(srgbToLinear(color));
}

function xyzToSrgb(color: XYZ): SRGB {
    return linearToSrgb(xyzToLinear(color));
}

/* ───────────── color() spaces a browser may compute, read into sRGB ───────────── */

/** Row-major 3×3 `matrix` applied to (r, g, b). */
function multiplyToXyz(matrix: number[], r: number, g: number, b: number, alpha: number | undefined): XYZ {
    return {
        x: matrix[0] * r + matrix[1] * g + matrix[2] * b,
        y: matrix[3] * r + matrix[4] * g + matrix[5] * b,
        z: matrix[6] * r + matrix[7] * g + matrix[8] * b,
        alpha: alpha
    };
}

function signedPow(value: number, exponent: number): number {
    return (value < 0 ? -1 : 1) * Math.pow(Math.abs(value), exponent);
}

function linearizeProPhoto(channel: number): number {
    return Math.abs(channel) <= 16 / 512 ? channel / 16 : signedPow(channel, 1.8);
}

// CSS Color 4 sample code: lin_P3_to_XYZ, lin_a98rgb_to_XYZ, lin_2020_to_XYZ (D65) and lin_ProPhoto_to_XYZ (D50).
const P3_TO_XYZ: number[] = [608311 / 1250200, 189793 / 714400, 198249 / 1000160, 35783 / 156275, 247089 / 357200, 198249 / 2500400, 0, 32229 / 714400, 5220557 / 5000800];
const A98_TO_XYZ: number[] = [573536 / 994567, 263643 / 1420810, 187206 / 994567, 591459 / 1989134, 6239551 / 9945670, 374412 / 4972835, 53769 / 1989134, 351524 / 4972835, 4929758 / 4972835];
const REC2020_TO_XYZ: number[] = [63426534 / 99577255, 20160776 / 139408157, 47086771 / 278816314, 26158966 / 99577255, 472592308 / 697040785, 8267143 / 139408157, 0, 19567812 / 697040785, 295819943 / 278816314];
const PROPHOTO_TO_XYZ_D50: number[] = [0.7977666449006423, 0.13518129740053308, 0.0313477341283922, 0.2880748288194013, 0.711835234241873, 0.00008993693872564, 0, 0, 0.8251046025104602];

/**
 * sRGB of a `color()` space's channels, by the CSS Color 4 sample code's
 * transfer functions and matrices; `undefined` for a space it does not define.
 * rec2020 is the spec's gamma 2.4 (BT.1886); Chromium 159 still decodes BT.2020's own curve.
 */
function predefinedToSrgb(space: string, r: number, g: number, b: number, alpha: number | undefined): SRGB | undefined {
    if (space === 'srgb') return {r: r, g: g, b: b, alpha: alpha};
    if (space === 'srgb-linear') return linearToSrgb({r: r, g: g, b: b, alpha: alpha});
    if (space === 'display-p3') return xyzToSrgb(multiplyToXyz(P3_TO_XYZ, linearizeChannel(r), linearizeChannel(g), linearizeChannel(b), alpha));
    if (space === 'display-p3-linear') return xyzToSrgb(multiplyToXyz(P3_TO_XYZ, r, g, b, alpha));
    if (space === 'a98-rgb') return xyzToSrgb(multiplyToXyz(A98_TO_XYZ, signedPow(r, 563 / 256), signedPow(g, 563 / 256), signedPow(b, 563 / 256), alpha));
    if (space === 'rec2020') return xyzToSrgb(multiplyToXyz(REC2020_TO_XYZ, signedPow(r, 2.4), signedPow(g, 2.4), signedPow(b, 2.4), alpha));
    if (space === 'prophoto-rgb') return xyzToSrgb(d50ToD65(multiplyToXyz(PROPHOTO_TO_XYZ_D50, linearizeProPhoto(r), linearizeProPhoto(g), linearizeProPhoto(b), alpha)));
    if (space === 'xyz-d50') return xyzToSrgb(d50ToD65({x: r, y: g, z: b, alpha: alpha}));
    if (space === 'xyz' || space === 'xyz-d65') return xyzToSrgb({x: r, y: g, z: b, alpha: alpha});

    return undefined;
}

/* ───────────── Hub 2 (XYZ) ↔ CIE / OK spokes ───────────── */

/** Bradford chromatic adaptation D65 → D50 — CSS Color 4 sample code (`D65_to_D50`). */
function d65ToD50(color: XYZ): XYZ {
    return {
        x: 1.0479297925449969 * color.x + 0.022946870601609652 * color.y - 0.05019226628920524 * color.z,
        y: 0.02962780877005599 * color.x + 0.9904344267538799 * color.y - 0.017073799063418826 * color.z,
        z: -0.009243040646204504 * color.x + 0.015055191490298152 * color.y + 0.7518742814281371 * color.z,
        alpha: color.alpha
    };
}

/** Bradford chromatic adaptation D50 → D65 — CSS Color 4 sample code (`D50_to_D65`). */
function d50ToD65(color: XYZ): XYZ {
    return {
        x: 0.955473421488075 * color.x - 0.02309845494876471 * color.y + 0.06325924320057072 * color.z,
        y: -0.0283697093338637 * color.x + 1.0099953980813041 * color.y + 0.021041441191917323 * color.z,
        z: 0.012314014864481998 * color.x - 0.020507649298898964 * color.y + 1.330365926242124 * color.z,
        alpha: color.alpha
    };
}

// CSS Color 4 defines lab() and lch() against D50, from the 4-figure CIE x,y chromaticities 0.3457, 0.3585.
const WHITE_D50_X: number = 0.3457 / 0.3585;
const WHITE_D50_Y: number = 1.0;
const WHITE_D50_Z: number = (1.0 - 0.3457 - 0.3585) / 0.3585;
const LAB_E: number = 216 / 24389;
const LAB_K: number = 24389 / 27;

/** XYZ (D65) → CIE Lab (D50), through Bradford adaptation as CSS Color 4 does. */
function xyzToLab(xyz: XYZ): Lab {
    const color: XYZ = d65ToD50(xyz);

    function forward(t: number): number {
        return t > LAB_E ? cubeRoot(t) : (LAB_K * t + 16) / 116;
    }

    const fx: number = forward(color.x / WHITE_D50_X);
    const fy: number = forward(color.y / WHITE_D50_Y);
    const fz: number = forward(color.z / WHITE_D50_Z);

    return {l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz), alpha: color.alpha};
}

/** CIE Lab (D50) → XYZ (D65). */
function labToXyz(color: Lab): XYZ {
    const fy: number = (color.l + 16) / 116;
    const fx: number = fy + color.a / 500;
    const fz: number = fy - color.b / 200;

    function inverse(t: number): number {
        const cubed: number = Math.pow(t, 3);

        return cubed > LAB_E ? cubed : (116 * t - 16) / LAB_K;
    }

    return d50ToD65({
        x: inverse(fx) * WHITE_D50_X,
        y: (color.l > LAB_K * LAB_E ? Math.pow(fy, 3) : color.l / LAB_K) * WHITE_D50_Y,
        z: inverse(fz) * WHITE_D50_Z,
        alpha: color.alpha
    });
}

/**
 * Cartesian → polar for Lab/LCH and OKLab/OKLCH — CSS Color 4 sample code
 * (`Lab_to_LCH`, `OKLab_to_OKLCH`), with a powerless hue (chroma ≤ `epsilon`) reported as 0.
 */
function toPolar(color: Lab | OKLab, epsilon: number): LCH {
    const chroma: number = Math.sqrt(color.a * color.a + color.b * color.b);

    return {
        l: color.l,
        c: chroma,
        h: chroma <= epsilon ? 0 : mod360((Math.atan2(color.b, color.a) * 180) / Math.PI),
        alpha: color.alpha
    };
}

function labToLch(color: Lab): LCH {
    return toPolar(color, LCH_POWERLESS);
}

function lchToLab(color: LCH): Lab {
    const radian: number = (mod360(color.h) * Math.PI) / 180;

    return {l: color.l, a: color.c * Math.cos(radian), b: color.c * Math.sin(radian), alpha: color.alpha};
}

/** OKLab — Ottosson (2020) reference matrices, computed from linear sRGB. */
function linearToOklab(color: LRGB): OKLab {
    const l: number = cubeRoot(0.4122214708 * color.r + 0.5363325363 * color.g + 0.0514459929 * color.b);
    const m: number = cubeRoot(0.2119034982 * color.r + 0.6806995451 * color.g + 0.1073969566 * color.b);
    const s: number = cubeRoot(0.0883024619 * color.r + 0.2817188376 * color.g + 0.6299787005 * color.b);

    return {
        l: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
        b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
        alpha: color.alpha
    };
}

function oklabToLinear(color: OKLab): LRGB {
    const l: number = Math.pow(color.l + 0.3963377774 * color.a + 0.2158037573 * color.b, 3);
    const m: number = Math.pow(color.l - 0.1055613458 * color.a - 0.0638541728 * color.b, 3);
    const s: number = Math.pow(color.l - 0.0894841775 * color.a - 1.2914855480 * color.b, 3);

    return {
        r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        b: -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
        alpha: color.alpha
    };
}

function xyzToOklab(color: XYZ): OKLab {
    return linearToOklab(xyzToLinear(color));
}

function oklabToXyz(color: OKLab): XYZ {
    return linearToXyz(oklabToLinear(color));
}

function oklabToOklch(color: OKLab): OKLCH {
    return toPolar(color, OKLCH_POWERLESS);
}

function oklchToOklab(color: OKLCH): OKLab {
    const radian: number = (mod360(color.h) * Math.PI) / 180;

    return {l: color.l, a: color.c * Math.cos(radian), b: color.c * Math.sin(radian), alpha: color.alpha};
}

/* ───────────── Composite perceptual spokes (for the sRGB hub) ───────────── */

function labToSrgbValue(color: Lab): SRGB {
    return xyzToSrgb(labToXyz(color));
}

function srgbToLabValue(color: SRGB): Lab {
    return xyzToLab(srgbToXyz(color));
}

function lchToSrgbValue(color: LCH): SRGB {
    return xyzToSrgb(labToXyz(lchToLab(color)));
}

function srgbToLchValue(color: SRGB): LCH {
    return labToLch(xyzToLab(srgbToXyz(color)));
}

function oklabToSrgbValue(color: OKLab): SRGB {
    return linearToSrgb(oklabToLinear(color));
}

function srgbToOklabValue(color: SRGB): OKLab {
    return linearToOklab(srgbToLinear(color));
}

function oklchToSrgbValue(color: OKLCH): SRGB {
    return linearToSrgb(oklabToLinear(oklchToOklab(color)));
}

function srgbToOklchValue(color: SRGB): OKLCH {
    return oklabToOklch(linearToOklab(srgbToLinear(color)));
}

/* ───────────── Spoke registry & universal convert() ───────────── */

interface Spoke {
    toSrgb: (value: any) => SRGB;
    fromSrgb: (value: SRGB) => any;
    /** True for perceptual/CIE spaces that natively route through XYZ (fast-path flag). */
    perceptual: boolean;
}

const SPOKES: Record<ColorSpace, Spoke> = {
    hex: {toSrgb: hexToSrgb, fromSrgb: srgbToHex, perceptual: false},
    rgb: {toSrgb: rgbToSrgb, fromSrgb: srgbToRgb, perceptual: false},
    hsl: {toSrgb: hslToSrgb, fromSrgb: srgbToHsl, perceptual: false},
    hsv: {toSrgb: hsvToSrgb, fromSrgb: srgbToHsv, perceptual: false},
    hwb: {toSrgb: hwbToSrgb, fromSrgb: srgbToHwb, perceptual: false},
    cmy: {toSrgb: cmyToSrgb, fromSrgb: srgbToCmy, perceptual: false},
    cmyk: {toSrgb: cmykToSrgb, fromSrgb: srgbToCmyk, perceptual: false},
    yuv: {toSrgb: yuvToSrgb, fromSrgb: srgbToYuv, perceptual: false},
    ycbcr: {toSrgb: ycbcrToSrgb, fromSrgb: srgbToYcbcr, perceptual: false},
    yiq: {toSrgb: yiqToSrgb, fromSrgb: srgbToYiq, perceptual: false},
    xyz: {toSrgb: xyzToSrgb, fromSrgb: srgbToXyz, perceptual: true},
    lab: {toSrgb: labToSrgbValue, fromSrgb: srgbToLabValue, perceptual: true},
    lch: {toSrgb: lchToSrgbValue, fromSrgb: srgbToLchValue, perceptual: true},
    oklab: {toSrgb: oklabToSrgbValue, fromSrgb: srgbToOklabValue, perceptual: true},
    oklch: {toSrgb: oklchToSrgbValue, fromSrgb: srgbToOklchValue, perceptual: true}
};

/** Direct perceptual ↔ perceptual routes (skips the sRGB gamma round trip and clamping). */
const PERCEPTUAL_TO_XYZ: Partial<Record<ColorSpace, (value: any) => XYZ>> = {
    xyz: function (value: XYZ): XYZ {
        return value;
    },
    lab: labToXyz,
    lch: function (value: LCH): XYZ {
        return labToXyz(lchToLab(value));
    },
    oklab: oklabToXyz,
    oklch: function (value: OKLCH): XYZ {
        return oklabToXyz(oklchToOklab(value));
    }
};

const XYZ_TO_PERCEPTUAL: Partial<Record<ColorSpace, (value: XYZ) => any>> = {
    xyz: function (value: XYZ): XYZ {
        return value;
    },
    lab: xyzToLab,
    lch: function (value: XYZ): LCH {
        return labToLch(xyzToLab(value));
    },
    oklab: xyzToOklab,
    oklch: function (value: XYZ): OKLCH {
        return oklabToOklch(xyzToOklab(value));
    }
};

function convert(value: ColorValue, from: ColorSpace, to: ColorSpace): ColorValue {
    const source: Spoke | undefined = SPOKES[from];
    const target: Spoke | undefined = SPOKES[to];

    if (source === undefined) throw new Error('Unknown source color space: \"' + from + '\".');
    if (target === undefined) throw new Error('Unknown target color space: \"' + to + '\".');

    const checked: ColorValue = checkedValue(value, from);

    if (from === to) return checked;

    if (source.perceptual && target.perceptual) {
        const toXyz: (value: any) => XYZ = PERCEPTUAL_TO_XYZ[from] as (value: any) => XYZ;
        const fromXyz: (value: XYZ) => any = XYZ_TO_PERCEPTUAL[to] as (value: XYZ) => any;

        return fromXyz(toXyz(checked));
    }

    return target.fromSrgb(source.toSrgb(checked));
}

/* ───────────── CSS / functional-notation serialization ───────────── */

function serializeAlpha(alpha: number | undefined): string {
    return alpha !== undefined && alpha < 1 ? ' / ' + round(alpha, 3) : '';
}

function toCss(value: ColorValue, space: ColorSpace): string {
    return serialize(checkedValue(value, space), space, false);
}

/** Whether the hue of `value` is powerless in `space` (CSS Color 4 §4.4.1). */
function isPowerlessHue(value: ColorValue, space: ColorSpace): boolean {
    if (space === 'hsl') return (value as HSL).s <= HSL_POWERLESS;
    if (space === 'hwb') return (value as HWB).w + (value as HWB).b >= HWB_POWERLESS;
    if (space === 'lch') return (value as LCH).c <= LCH_POWERLESS;
    if (space === 'oklch') return (value as OKLCH).c <= OKLCH_POWERLESS;

    return false;
}

/**
 * {@link ColorKitInstance.toCss}, with `none` for a powerless hue when `converted`: a color produced
 * by conversion has its powerless components missing (CSS Color 4 §4.4.1); one
 * given by the caller keeps the hue it was given.
 */
function serialize(value: ColorValue, space: ColorSpace, converted: boolean): string {
    const missingHue: boolean = converted && isPowerlessHue(value, space);

    if (space === 'hex') return value as string;

    if (space === 'rgb') {
        const color: RGB = value as RGB;

        return 'rgb(' + round(color.r, 0) + ' ' + round(color.g, 0) + ' ' + round(color.b, 0) + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'hsl') {
        const color: HSL = value as HSL;

        return 'hsl(' + (missingHue ? 'none' : round(color.h, 1) + 'deg') + ' ' + round(color.s, 1) + '% ' + round(color.l, 1) + '%' + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'hsv') {
        const color: HSV = value as HSV;

        return 'hsv(' + round(color.h, 1) + 'deg ' + round(color.s, 1) + '% ' + round(color.v, 1) + '%' + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'hwb') {
        const color: HWB = value as HWB;

        return 'hwb(' + (missingHue ? 'none' : round(color.h, 1)) + ' ' + round(color.w, 1) + '% ' + round(color.b, 1) + '%' + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'cmy') {
        const color: CMY = value as CMY;

        return 'cmy(' + round(color.c, 1) + '% ' + round(color.m, 1) + '% ' + round(color.y, 1) + '%' + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'cmyk') {
        const color: CMYK = value as CMYK;

        return 'device-cmyk(' + round(color.c, 1) + '% ' + round(color.m, 1) + '% ' + round(color.y, 1) + '% ' + round(color.k, 1) + '%' + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'lab') {
        const color: Lab = value as Lab;

        return 'lab(' + round(color.l, 2) + '% ' + round(color.a, 2) + ' ' + round(color.b, 2) + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'lch') {
        const color: LCH = value as LCH;

        return 'lch(' + round(color.l, 2) + '% ' + round(color.c, 2) + ' ' + (missingHue ? 'none' : round(color.h, 2)) + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'oklab') {
        const color: OKLab = value as OKLab;

        return 'oklab(' + round(color.l, 4) + ' ' + round(color.a, 4) + ' ' + round(color.b, 4) + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'oklch') {
        const color: OKLCH = value as OKLCH;

        return 'oklch(' + round(color.l, 4) + ' ' + round(color.c, 4) + ' ' + (missingHue ? 'none' : round(color.h, 2)) + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'xyz') {
        const color: XYZ = value as XYZ;

        return 'color(xyz-d65 ' + round(color.x, 4) + ' ' + round(color.y, 4) + ' ' + round(color.z, 4) + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'yuv') {
        const color: YUV = value as YUV;

        return 'yuv(' + round(color.y, 4) + ' ' + round(color.u, 4) + ' ' + round(color.v, 4) + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'ycbcr') {
        const color: YCbCr = value as YCbCr;

        return 'ycbcr(' + round(color.y, 1) + ' ' + round(color.cb, 1) + ' ' + round(color.cr, 1) + serializeAlpha(color.alpha) + ')';
    }

    if (space === 'yiq') {
        const color: YIQ = value as YIQ;

        return 'yiq(' + round(color.y, 4) + ' ' + round(color.i, 4) + ' ' + round(color.q, 4) + serializeAlpha(color.alpha) + ')';
    }

    throw new Error('\"' + space + '\" has no serialization.');
}

/* ───────────── Color factory (immutable, closure-based) ───────────── */

function extractAlpha(space: ColorSpace, value: ColorValue): number | undefined {
    if (space === 'hex') {
        const srgb: SRGB = hexToSrgb(value as string);

        return srgb.alpha;
    }

    return (value as { alpha?: number }).alpha;
}

/** `converted`: the channels came from a conversion, so a powerless hue is written as `none`. */
function createColor(space: ColorSpace, input: ColorValue, converted: boolean = false): Color {
    const found: Spoke | undefined = SPOKES[space];

    if (found === undefined) throw new Error('Unknown color space: \"' + space + '\".');

    const spoke: Spoke = found;
    // A copy, frozen where Object.freeze exists: the caller's object and the Color never change each other.
    const value: ColorValue = freeze(copyChannels(input));

    function to(target: ColorSpace): Color {
        return createColor(target, convert(value, space, target), converted || target !== space);
    }

    function css(target?: ColorSpace): string {
        if (target === undefined || target === space) return serialize(value, space, converted);

        return serialize(convert(value, space, target), target, true);
    }

    function inGamut(epsilon: number = 1e-6): boolean {
        const srgb: SRGB = spoke.toSrgb(value);

        return srgb.r >= -epsilon && srgb.r <= 1 + epsilon
            && srgb.g >= -epsilon && srgb.g <= 1 + epsilon
            && srgb.b >= -epsilon && srgb.b <= 1 + epsilon;
    }

    return freeze({
        space: space,
        value: value,
        alpha: extractAlpha(space, value),
        to: to,
        css: css,
        inGamut: inGamut,
        toString: function (): string {
            return css();
        }
    });
}

/* ───────────── Object input: key-signature space detection ───────────── */

/**
 * Sorted key signature (alpha excluded) → color space. The `a,b,l` and
 * `c,h,l` signatures are ambiguous (Lab/OKLab, LCH/OKLCH) and resolved in
 * detectObjectSpace() by an L-scale heuristic.
 */
const KEY_SIGNATURES: Record<string, ColorSpace> = {
    'b,g,r': 'rgb',
    'h,l,s': 'hsl',
    'h,s,v': 'hsv',
    'b,h,s': 'hsv',
    'b,h,w': 'hwb',
    'c,m,y': 'cmy',
    'c,k,m,y': 'cmyk',
    'x,y,z': 'xyz',
    'u,v,y': 'yuv',
    'cb,cr,y': 'ycbcr',
    'i,q,y': 'yiq'
};

// Each space's channel keys, sorted, alpha aside.
const SPACE_KEYS: Record<Exclude<ColorSpace, 'hex'>, string> = {
    rgb: 'b,g,r',
    hsl: 'h,l,s',
    hsv: 'h,s,v',
    hwb: 'b,h,w',
    cmy: 'c,m,y',
    cmyk: 'c,k,m,y',
    yuv: 'u,v,y',
    ycbcr: 'cb,cr,y',
    yiq: 'i,q,y',
    xyz: 'x,y,z',
    lab: 'a,b,l',
    lch: 'c,h,l',
    oklab: 'a,b,l',
    oklch: 'c,h,l'
};

function describe(value: unknown): string {
    if (typeof value === 'string') return '\"' + value + '\"';

    try {
        const json: string | undefined = typeof JSON !== 'undefined' ? JSON.stringify(value) : undefined;

        if (typeof json === 'string') return json;
    } catch (error: unknown) {
        // A cyclic object: written below.
    }

    return String(value);
}

/**
 * `value` checked as a value of `space` (from(), convert() and toCss() take no detection): a hex string for `hex`,
 * else an object with exactly the space's keys and numbers in them; `{h, s, b}` is read as `hsv`. An unknown space passes.
 */
function checkedValue(value: unknown, space: ColorSpace): ColorValue {
    if (space === 'hex') {
        if (typeof value !== 'string') throw new Error('Invalid hex color: ' + describe(value) + '.');

        hexToSrgb(value);

        return value;
    }

    if (!Object.prototype.hasOwnProperty.call(SPACE_KEYS, space)) return value as ColorValue;

    const keys: string = SPACE_KEYS[space];

    if (typeof value !== 'object' || value === null || Object.prototype.toString.call(value) === '[object Array]') {
        throw new Error(space + ' expects an object with keys \"' + keys + '\", not ' + describe(value) + '.');
    }

    const channels: Record<string, unknown> = value as Record<string, unknown>;
    const found: string[] = [];

    for (const key in channels) {
        if (Object.prototype.hasOwnProperty.call(channels, key) && key !== 'alpha') found.push(key);
    }

    const signature: string = found.sort().join(',');
    const hsb: boolean = space === 'hsv' && signature === 'b,h,s';

    if (signature !== keys && !hsb) throw new Error(space + ' expects keys \"' + keys + '\", not \"' + signature + '\".');

    for (let index: number = 0; index < found.length; index++) {
        const channel: unknown = channels[found[index]];

        if (typeof channel !== 'number' || isNotANumber(channel)) throw new Error(space + ' channel \"' + found[index] + '\" is not a number: ' + describe(channel) + '.');
    }

    if (channels.alpha !== undefined && (typeof channels.alpha !== 'number' || isNotANumber(channels.alpha))) {
        throw new Error(space + ' channel \"alpha\" is not a number: ' + describe(channels.alpha) + '.');
    }

    return hsb ? {h: channels.h as number, s: channels.s as number, v: channels.b as number, alpha: channels.alpha as number | undefined} : value as ColorValue;
}

function objectSignature(input: ColorObjectInput): string {
    const keys: string[] = [];

    for (const key in input) {
        if (Object.prototype.hasOwnProperty.call(input, key) && key !== 'alpha' && !isNotANumber((input as Record<string, number>)[key])) keys.push(key);
    }

    return keys.sort().join(',');
}

/**
 * Disambiguation heuristic for Lab/OKLab and LCH/OKLCH:
 * the OK family uses L in 0..1 while the CIE family uses L* in 0..100,
 * so |L| ≤ 1 selects the OK family. To force a near-black CIE value
 * (e.g. L* = 0.5), pass the space explicitly via {@link ColorKitInstance.from}.
 */
function detectObjectSpace(input: ColorObjectInput): Detected {
    const signature: string = objectSignature(input);

    if (signature === 'a,b,l') {
        const lightness: number = (input as Lab).l;

        return {space: Math.abs(lightness) <= 1 ? 'oklab' : 'lab', value: input as ColorValue};
    }

    if (signature === 'c,h,l') {
        const lightness: number = (input as LCH).l;

        return {space: Math.abs(lightness) <= 1 ? 'oklch' : 'lch', value: input as ColorValue};
    }

    const space: ColorSpace | undefined = KEY_SIGNATURES[signature];

    if (space === undefined) throw new Error('Failed to detect color space from keys: \"' + signature + '\".');

    // HSB notation ({h, s, b}) is normalized into an hsv value.
    if (signature === 'b,h,s') {
        const hsb: { h: number; s: number; b: number; alpha?: number } = input as { h: number; s: number; b: number; alpha?: number };

        return {space: 'hsv', value: {h: hsb.h, s: hsb.s, v: hsb.b, alpha: hsb.alpha}};
    }

    return {space: space, value: input as ColorValue};
}

/* ───────────── String input: auto-detecting parser ───────────── */

interface Detected {
    space: ColorSpace;
    value: ColorValue;
}

const FUNCTION_PARSERS: Record<string, (split: SplitResult) => Detected> = {
    'rgb': function (split: SplitResult): Detected {
        return {space: 'rgb', value: parseRgbComponents(split)};
    },
    'rgba': function (split: SplitResult): Detected {
        return {space: 'rgb', value: parseRgbComponents(split)};
    },
    'hsl': function (split: SplitResult): Detected {
        return {space: 'hsl', value: parseHslComponents(split)};
    },
    'hsla': function (split: SplitResult): Detected {
        return {space: 'hsl', value: parseHslComponents(split)};
    },
    'hsv': function (split: SplitResult): Detected {
        return {space: 'hsv', value: parseHsvComponents(split)};
    },
    'hsb': function (split: SplitResult): Detected {
        return {space: 'hsv', value: parseHsvComponents(split)};
    },
    'hwb': function (split: SplitResult): Detected {
        return {space: 'hwb', value: parseHwbComponents(split)};
    },
    'cmy': function (split: SplitResult): Detected {
        return {space: 'cmy', value: parseCmyComponents(split)};
    },
    'cmyk': function (split: SplitResult): Detected {
        return {space: 'cmyk', value: parseCmykComponents(split)};
    },
    'device-cmyk': function (split: SplitResult): Detected {
        return {space: 'cmyk', value: parseCmykComponents(split)};
    },
    'lab': function (split: SplitResult): Detected {
        return {space: 'lab', value: parseLabComponents(split)};
    },
    'lch': function (split: SplitResult): Detected {
        return {space: 'lch', value: parseLchComponents(split)};
    },
    'oklab': function (split: SplitResult): Detected {
        return {space: 'oklab', value: parseOklabComponents(split)};
    },
    'oklch': function (split: SplitResult): Detected {
        return {space: 'oklch', value: parseOklchComponents(split)};
    },
    'yuv': function (split: SplitResult): Detected {
        return {space: 'yuv', value: parseYuvComponents(split)};
    },
    'ycbcr': function (split: SplitResult): Detected {
        return {space: 'ycbcr', value: parseYcbcrComponents(split)};
    },
    'yiq': function (split: SplitResult): Detected {
        return {space: 'yiq', value: parseYiqComponents(split)};
    },
    'color': function (split: SplitResult): Detected {
        return {space: 'xyz', value: parseColorFunction(split)};
    }
};

/** Detection pipeline: hex pattern → functional-notation registry → DOM fallback. */
function detect(color: string): Detected {
    const trimmed: string = color.trim();

    if (HEX_PATTERN.test(trimmed)) return {space: 'hex', value: trimmed.toLowerCase()};

    const matched: RegExpMatchArray | null = trimmed.match(FUNCTION_PATTERN);

    if (matched !== null) {
        const name: string = matched[1].toLowerCase();
        const parser: ((split: SplitResult) => Detected) | undefined = FUNCTION_PARSERS[name];
        const split: SplitResult = splitComponents(matched[2]);
        // Relative color syntax (`rgb(from red r g b)`) and color() spaces other than xyz are the browser's to resolve.
        const relative: boolean = split.components.length > 0 && split.components[0].toLowerCase() === 'from';
        const own: boolean = name !== 'color' || isOwnColorFunctionSpace(split);

        if (parser !== undefined && !relative && own) return parser(split);
    }

    // Remaining CSS strings (named colors, relative colors, etc.) fall back to canvas / getComputedStyle.
    const fallback: RGB = parseColor(trimmed);

    return {space: 'rgb', value: fallback};
}

/* ───────────── Public entry points — every return is a Color ───────────── */

function parse(input: string | ColorObjectInput): Color {
    if (typeof input === 'string') {
        const detected: Detected = detect(input);

        return createColor(detected.space, detected.value);
    }

    const found: Detected = detectObjectSpace(input);

    return createColor(found.space, checkedValue(found.value, found.space));
}

function from(value: ColorValue, space: ColorSpace): Color {
    return createColor(space, checkedValue(value, space));
}

function to(input: string | ColorObjectInput, space: ColorSpace): Color {
    return parse(input).to(space);
}

const ColorKit: ColorKitInstance = {
    version: packageJSON.version,
    parse: parse,
    from: from,
    to: to,
    convert: convert,
    toCss: toCss,
};

if (typeof Object.freeze === 'function') Object.freeze(ColorKit);

export default ColorKit;
