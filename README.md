![npm](https://img.shields.io/npm/v/web-color-kit)
![bundle size](https://img.shields.io/bundlephobia/minzip/web-color-kit)
![types](https://img.shields.io/npm/types/web-color-kit)

*English · [한국어](./README.ko.md)*

# web-color-kit

A TypeScript color library for every browser from IE 9 up.

- Parses color strings and channel objects in 15 color spaces.
- Converts a color between any two of them.
- Writes a color as a CSS string.
- Resolves named colors, `color-mix()` and other CSS colors through the browser.

```bash
npm install web-color-kit
```

## API at a glance

| Member | Type | Description |
| --- | --- | --- |
| `ColorKit.version` | `string` | Installed package version |
| `ColorKit.parse(input)` | `Color` | Color of a string or channel object, in the space detected |
| `ColorKit.from(value, space)` | `Color` | Color of a value in `space`, without detection |
| `ColorKit.to(input, space)` | `Color` | `parse(input).to(space)` |
| `ColorKit.convert(value, from, to)` | `ColorValue` | Value in `from` converted to `to` |
| `ColorKit.toCss(value, space)` | `string` | String of a value in `space` |

`Color`

| Member | Type | Description |
| --- | --- | --- |
| `space` | `ColorSpace` | Space of `value` |
| `value` | `ColorValue` | Channels in `space` · a string in `'hex'` |
| `alpha` | `number \| undefined` | Alpha, 0–1 · `undefined` when the input has none |
| `to(space)` | `Color` | New Color converted to `space` |
| `css(space?)` | `string` | String in `space` (default: the Color's own `space`) |
| `inGamut(epsilon?)` | `boolean` | Whether the color is inside the sRGB gamut, within `epsilon` (default `1e-6`) |
| `toString()` | `string` | Same as `css()` |

| Type | Definition |
| --- | --- |
| `ColorSpace` | `'hex' \| 'rgb' \| 'hsl' \| 'hsv' \| 'hwb' \| 'cmy' \| 'cmyk' \| 'yuv' \| 'ycbcr' \| 'yiq' \| 'xyz' \| 'lab' \| 'lch' \| 'oklab' \| 'oklch'` |
| `ColorValue` | A hex string or a channel object of any space |
| `ColorObjectInput` | A channel object of any space, or `{h, s, b}` (HSB) |
| `RGB`, `HSL`, `HSV`, `HWB`, `CMY`, `CMYK`, `YUV`, `YCbCr`, `YIQ`, `XYZ`, `Lab`, `LCH`, `OKLab`, `OKLCH` | Channel object of each space, `alpha` optional |
| `Color` | Type of a color |
| `ColorKitInstance` | Type of `ColorKit` |

---

## ESM

```js
import ColorKit from 'web-color-kit'

const color = ColorKit.parse('#ff6b35')

color.css('rgb')       // 'rgb(255 107 53)'
color.css('oklch')     // 'oklch(0.7045 0.1926 39.23)'
color.to('hsl').value  // { h: 16.03960396039605, s: 100, l: 60.3921568627451, alpha: undefined }
String(color)          // '#ff6b35'
```

## CommonJS

```js
const { default: ColorKit } = require('web-color-kit')

ColorKit.to('rgb(255 107 53)', 'hex').css()  // '#ff6b35'
```

## UMD (browser `<script>`)

```html
<script src="https://unpkg.com/web-color-kit/dist/color-kit.umd.min.js"></script>
<script>
    var colorKit = window.ColorKit.default

    document.body.style.backgroundColor = colorKit.parse('hsl(16, 100%, 60%)').css('hex') // '#ff6933'
</script>
```

## TypeScript

```ts
import ColorKit, {
  type Color,
  type ColorKitInstance,
  type ColorSpace,
  type OKLCH,
} from 'web-color-kit'

function lighten(input: string, amount: number): string {
  const { l, c, h, alpha } = ColorKit.to(input, 'oklch').value as OKLCH

  return ColorKit.toCss({ l: Math.min(1, l + amount), c, h, alpha }, 'oklch')
}

const space: ColorSpace = 'lab'
const color: Color = ColorKit.parse({ r: 255, g: 107, b: 53 }).to(space)

lighten('#ff6b35', 0.1)  // 'oklch(0.8045 0.1926 39.23)'
```

## Color spaces

| `space` | Object keys | Strings parsed |
| --- | --- | --- |
| `hex` | — (a string) | `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa` |
| `rgb` | `r` `g` `b` 0–255 | `rgb()`, `rgba()` |
| `hsl` | `h` 0–360, `s` `l` 0–100 | `hsl()`, `hsla()` |
| `hsv` | `h` 0–360, `s` `v` 0–100 · `{h, s, b}` (HSB) | `hsv()`, `hsb()` |
| `hwb` | `h` 0–360, `w` `b` 0–100 | `hwb()` |
| `cmy` | `c` `m` `y` 0–100 | `cmy()` |
| `cmyk` | `c` `m` `y` `k` 0–100 | `cmyk()`, `device-cmyk()` |
| `yuv` | `y` 0–1, `u` ±0.436, `v` ±0.615 (ITU-R BT.601) | `yuv()` |
| `ycbcr` | `y` `cb` `cr` 0–255, `cb` `cr` offset by 128 (JPEG full range) | `ycbcr()` |
| `yiq` | `y` 0–1, `i`, `q` (NTSC) | `yiq()` |
| `xyz` | `x` `y` `z` (D65, white at `y` = 1) | `color(xyz …)`, `color(xyz-d65 …)` |
| `lab` | `l` 0–100, `a` `b` (CIE Lab, D50 white as in CSS `lab()`) | `lab()` |
| `lch` | `l` 0–100, `c` 0 and up, `h` 0–360 (D50) | `lch()` |
| `oklab` | `l` 0–1, `a` `b` | `oklab()` |
| `oklch` | `l` 0–1, `c` 0 and up, `h` 0–360 | `oklch()` |

Every channel object takes an optional `alpha`, 0–1.

`cmy` and `cmyk` are computed from sRGB without a color profile.

## Parsing strings

```js
ColorKit.parse('#F638').value                     // '#f638'
ColorKit.parse('rgba(255, 107, 53, 0.5)').value   // { r: 255, g: 107, b: 53, alpha: 0.5 }
ColorKit.parse('rgb(100% 50% 0% / 50%)').value    // { r: 255, g: 127.5, b: 0, alpha: 0.5 }
ColorKit.parse('hsl(0.5turn 100% 50%)').value     // { h: 180, s: 100, l: 50, alpha: undefined }
ColorKit.parse('lab(64.17% 55.56 57.81)').space   // 'lab'
ColorKit.parse('hsb(16 79% 100%)').space          // 'hsv'
ColorKit.parse('device-cmyk(0% 58% 79.2% 0%)').space  // 'cmyk'
```

- Spaces around the string are ignored. Function names and hex digits may be in any case; `hex` is stored in lower case.
- Commas and spaces both separate channels: the legacy and the modern syntax are both parsed.
- Percentages scale to these values at 100%:

  | Channel | 100% |
  | --- | --- |
  | `rgb` `r` `g` `b`, `ycbcr` `y` `cb` `cr` | 255 |
  | `hsl` `s` `l`, `hsv` `s` `v`, `hwb` `w` `b`, `lab` and `lch` `l`, `cmy` and `cmyk` channels | 100 |
  | `lab` `a` `b` | 125 |
  | `lch` `c` | 150 |
  | `oklab` and `oklch` `l`, `yuv`, `yiq` and `xyz` channels | 1 |
  | `oklab` `a` `b`, `oklch` `c` | 0.4 |

- A hue takes `deg` (the default), `grad`, `rad` or `turn`, and is stored as degrees in 0–360.
- `none` is `0` for a channel.
- In `cmy()` and `cmyk()`, a channel of 1 or below without `%` is a fraction: `58%`, `0.58` and `58` are the same.
- A string in one of these notations with a wrong channel count or a channel that is not a number throws. It is not passed to the browser.
- Any other string is resolved by the browser ([Colors resolved by the browser](#colors-resolved-by-the-browser)).

## Parsing objects

```js
ColorKit.parse({ r: 255, g: 107, b: 53 }).space          // 'rgb'
ColorKit.parse({ h: 16, s: 79.2, b: 100 }).value         // { h: 16, s: 79.2, v: 100, alpha: undefined }
ColorKit.parse({ l: 64.17, a: 55.56, b: 57.81 }).space   // 'lab'
ColorKit.parse({ l: 0.7045, a: 0.1492, b: 0.1218 }).space  // 'oklab'

ColorKit.parse({ l: 0.5, a: 10, b: 10 }).space           // 'oklab'
ColorKit.from({ l: 0.5, a: 10, b: 10 }, 'lab').space     // 'lab'
```

- The space is detected from the object's keys, `alpha` aside, in any order.
- `{l, a, b}` and `{l, c, h}` are OKLab and OKLCH when `l` is between -1 and 1, CIE Lab and LCH otherwise.
- `{h, s, b}` is HSB, stored as `hsv` with `v` in place of `b`.
- A missing or extra key throws, and so does a channel that is not a number.
- A Color keeps a copy of the object. Changing the object afterwards does not change the Color.

`from(value, space)` takes `value` as a value of `space`, without detection. Use it for a CIE Lab or LCH color with `l` of 1 or below.

- `value` must be an object with exactly the keys of `space`, `alpha` aside, each a number. `{h, s, b}` is taken for `'hsv'`. Anything else throws:

  ```js
  ColorKit.from({ r: 255, g: 0, b: 0 }, 'hsl')  // throws Error: hsl expects keys "h,l,s", not "b,g,r".
  ```

- In `'hex'`, `value` is a hex string, stored as written. Anything else throws.
- `convert()` and `toCss()` check `value` the same way.

## Converting

```js
const color = ColorKit.parse('#ff6b35')

color.to('oklch').css()  // 'oklch(0.7045 0.1926 39.23)'
color.css('lab')         // 'lab(64.17% 55.56 57.81)'

ColorKit.to({ r: 255, g: 107, b: 53 }, 'hwb').value  // { h: 16.03960396039605, w: 20.784313725490197, b: 0, alpha: undefined }
ColorKit.convert('#ff6b35', 'hex', 'oklch')          // { l: 0.7045166705279484, c: 0.19259458989549297, h: 39.230788982124295, alpha: undefined }
```

- `value` and the result of `convert()` are not rounded. Only the strings are.
- `to()` always returns a new Color. `convert()` returns `value` itself when `from` and `to` are the same.
- Alpha is carried over unchanged. `hex` stores it as a byte.

### Colors outside sRGB

Converting into `rgb` or `hex` clamps each channel into the sRGB gamut. Every other space keeps it, with channels outside their ranges.

```js
const wide = ColorKit.parse('oklch(0.7 0.4 150)')

wide.inGamut()   // false
wide.css('rgb')  // 'rgb(0 214 0)'
wide.css('hsl')  // 'hsl(131.5deg 614.7% 11.7%)'
wide.css('lab')  // 'lab(69.76% -130.77 123.4)'
```

### Hue of a gray

A gray has no hue. A conversion stores its hue as `0`, and `css()` writes it as `none` in `hsl`, `hwb`, `lch` and `oklch`. `toCss()` writes the number. `css()` writes a hue the input gave as given.

```js
const white = ColorKit.to('#ffffff', 'hsl')

white.css()                             // 'hsl(none 0% 100%)'
ColorKit.toCss(white.value, white.space)  // 'hsl(0deg 0% 100%)'
ColorKit.parse('lch(50% 0 120)').css()  // 'lch(50% 0 120)'
```

## CSS strings

| `space` | `css()` of `#ff6b35` | Decimals | CSS |
| --- | --- | --- | --- |
| `hex` | `#ff6b35` | — | Yes |
| `rgb` | `rgb(255 107 53)` | 0 | Yes |
| `hsl` | `hsl(16deg 100% 60.4%)` | 1 | Yes |
| `hsv` | `hsv(16deg 79.2% 100%)` | 1 | No |
| `hwb` | `hwb(16 20.8% 0%)` | 1 | Yes |
| `cmy` | `cmy(0% 58% 79.2%)` | 1 | No |
| `cmyk` | `device-cmyk(0% 58% 79.2% 0%)` | 1 | CSS Color 5 · read by no browser |
| `yuv` | `yuv(0.569 -0.1777 0.3781)` | 4 | No |
| `ycbcr` | `ycbcr(145.1 76 206.4)` | 1 | No |
| `yiq` | `yiq(0.569 0.4138 0.0568)` | 4 | No |
| `xyz` | `color(xyz-d65 0.4714 0.3204 0.0707)` | 4 | Yes |
| `lab` | `lab(64.17% 55.56 57.81)` | 2 | Yes |
| `lch` | `lch(64.17% 80.18 46.14)` | 2 | Yes |
| `oklab` | `oklab(0.7045 0.1492 0.1218)` | 4 | Yes |
| `oklch` | `oklch(0.7045 0.1926 39.23)` | `l` `c` 4, `h` 2 | Yes |

- `hex` is written as stored. A converted `hex` is `#rrggbb`.
- Alpha below 1 is written as ` / a` with three decimals, or as an alpha byte in `hex` (`#rrggbbaa`). Alpha 1 is not written.
- `toCss(value, space)` writes a value without making a Color.

## Alpha

```js
ColorKit.parse('rgb(255 107 53 / 50%)').alpha                    // 0.5
ColorKit.parse('rgb(255 107 53)').alpha                          // undefined
ColorKit.parse('rgb(255 107 53 / 1)').alpha                      // 1
ColorKit.parse('rgb(255 107 53 / 1)').css()                      // 'rgb(255 107 53)'
ColorKit.parse('#ff6b3580').alpha                                // 0.5019607843137255
ColorKit.parse('#ff6b3580').css('rgb')                           // 'rgb(255 107 53 / 0.502)'
ColorKit.parse({ r: 255, g: 0, b: 0, alpha: 0.25 }).css('hex')  // '#ff000040'
```

- In a string, alpha follows `/`, or is the extra last argument of the legacy syntax (`rgba(r, g, b, a)`). A number or a percentage, clamped to 0–1. `none` gives no alpha.
- In an object, alpha is the `alpha` key, clamped to 0–1.
- `Color.alpha` is `undefined` when the input has no alpha. A color resolved by the browser has `undefined` when it is opaque.
- In `hex`, alpha is a byte: `80` is 128/255.

## Colors resolved by the browser

A string the kit does not parse itself goes to the browser: named colors, `transparent`, `color-mix()`, relative colors (`rgb(from red r g b)`), `color()` in a space other than `xyz` and `xyz-d65` (`srgb`, `display-p3`, …), and any other color the browser reads.

```js
ColorKit.parse('tomato').css()                                    // 'rgb(255 99 71)'
ColorKit.parse('color-mix(in srgb, red 50%, transparent)').css()  // 'rgb(255 0 0 / 0.5)'
ColorKit.parse('color(display-p3 1 0 0)').css()                   // 'rgb(255 0 0)'
ColorKit.parse('notacolor')                                       // throws Error: Not supported color: "notacolor".
```

- The result is an `rgb` Color: 8-bit channels inside the sRGB gamut, alpha with two decimals.
- A browser reads only the colors it supports ([Browser support](#browser-support)).
- A value that depends on where it is used throws `Not supported color`: `inherit`, `initial`, `unset`, `revert`, `revert-layer`, `currentcolor`, and any string with `var()`, `env()` or `attr()`.
- Without a DOM (Node, a worker), these strings throw `Cannot resolve color without a DOM: "red".`

## Errors

Every error is an `Error` with one of these messages.

| Message | Thrown by |
| --- | --- |
| `Failed to detect color space from keys: "b,g,r,x".` | `parse()` and `to()` with an object whose keys match no space |
| `rgb() expects 3 channels.` | A wrong channel count in a notation the kit parses (`hsl() expects 3 channels.`, `cmyk() expects 4 channels.`, `color(xyz) expects 3 channels.`, …) |
| `Failed to parse component: "a".` | A channel or alpha that is not a number or a percentage |
| `Failed to parse hue: "1x".` | A hue that is not an angle |
| `Not supported color: "notacolor".` | A string the browser does not read as a color, or a value that depends on where it is used (`inherit`, `currentcolor`, `var()`, …) |
| `Cannot resolve color without a DOM: "red".` | A string for the browser, where there is no DOM |
| `Invalid hex color: "red".` | `from()`, `convert()` and `toCss()` with `'hex'` and a value that is not a hex string |
| `hsl expects keys "h,l,s", not "b,g,r".` | `from()`, `convert()` and `toCss()` with an object whose keys are not the space's |
| `hsl expects an object with keys "h,l,s", not "#ff0000".` | `from()`, `convert()` and `toCss()` with a value that is not an object |
| `rgb channel "r" is not a number: "255".` | A channel or alpha in an object that is not a number |
| `Unknown color space: "foo".` | `from()` with an unknown space |
| `Unknown source color space: "foo".` | `convert()` with an unknown `from` |
| `Unknown target color space: "foo".` | `convert()`, `to()` and `css()` with an unknown target space |
| `"foo" has no serialization.` | `toCss()` with an unknown space |

## Notes

- `ColorKit`, every `Color` and its `value` are frozen. Assigning to a member does not change it, and throws a `TypeError` in strict mode.
- Importing does not throw in Node or during server-side rendering. Everything but [Colors resolved by the browser](#colors-resolved-by-the-browser) works there.

## Browser support

Runs down to **IE 9**. Parsing the notations in [Color spaces](#color-spaces), converting and writing strings work the same in every browser and in Node.

Parsing a color the browser does not support throws `Not supported color`.

| String resolved by the browser | Read by |
| --- | --- |
| Named colors, `transparent` | Every browser · `rebeccapurple`: Chrome 38+, Edge 12+, Firefox 33+, Safari 9+, IE 11 |
| `color()` | Chrome and Edge 111+, Firefox 113+, Safari 15+ |
| `color-mix()` | Chrome and Edge 111+, Firefox 113+, Safari 16.2+ |
| Relative colors | Chrome and Edge 119+ (`color()`, `lab()`, `lch()`), 122+ (`rgb()`, `oklab()`, `oklch()`), 125+ (`hsl()`, `hwb()`) · Firefox 128+ · Safari 16.4+ (`lab()`, `oklab()`), 18+ (the others) |

| `css()` string in a style | Read by |
| --- | --- |
| `#rgb`, `#rrggbb` | Every browser |
| `#rgba`, `#rrggbbaa` | Chrome 62+, Edge 79+, Firefox 49+, Safari 10+, iOS Safari 9.3+ · not IE |
| `rgb()`, `hsl()` | Chrome 65+, Edge 79+, Firefox 52+, Safari 12.1+, iOS Safari 12.2+ · not IE |
| `hwb()` | Chrome and Edge 101+, Firefox 96+, Safari 15+ |
| `lab()`, `lch()`, `color(xyz-d65 …)` | Chrome and Edge 111+, Firefox 113+, Safari 15+ |
| `oklab()`, `oklch()` | Chrome and Edge 111+, Firefox 113+, Safari 15.4+ |
| `device-cmyk()` | No browser |

IE 9–11 read only `#rgb` and `#rrggbb` of these. A hue written as `none` (`hsl(none 0% 100%)`) has no entry of its own in MDN's browser-compat-data.

Versions are from MDN's browser-compat-data.
