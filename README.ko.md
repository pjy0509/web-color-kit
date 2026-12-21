![npm](https://img.shields.io/npm/v/web-color-kit)
![bundle size](https://img.shields.io/bundlephobia/minzip/web-color-kit)
![types](https://img.shields.io/npm/types/web-color-kit)

*[English](./README.md) · 한국어*

# web-color-kit

IE 9 이상의 모든 브라우저에서 동작하는 TypeScript 색 라이브러리입니다.

- 15개 색 공간의 색 문자열과 채널 객체를 파싱합니다.
- 두 색 공간 사이에서 색을 변환합니다.
- 색의 CSS 문자열을 생성합니다.
- 색 이름, `color-mix()` 등 기타 CSS 색은 브라우저로 해석합니다.

```bash
npm install web-color-kit
```

## API 한눈에 보기

| 멤버 | 타입 | 설명 |
| --- | --- | --- |
| `ColorKit.version` | `string` | 설치된 패키지 버전 |
| `ColorKit.parse(input)` | `Color` | 문자열 또는 채널 객체의 색(감지한 색 공간) |
| `ColorKit.from(value, space)` | `Color` | `space` 값의 색(감지 없음) |
| `ColorKit.to(input, space)` | `Color` | `parse(input).to(space)` |
| `ColorKit.convert(value, from, to)` | `ColorValue` | `from` 값을 `to`로 변환한 값 |
| `ColorKit.toCss(value, space)` | `string` | `space` 값의 CSS 문자열 |

`Color`

| 멤버 | 타입 | 설명 |
| --- | --- | --- |
| `space` | `ColorSpace` | `value`의 색 공간 |
| `value` | `ColorValue` | `space`의 채널 · `'hex'`는 문자열 |
| `alpha` | `number \| undefined` | 알파(0–1) · 입력에 알파가 없으면 `undefined` |
| `to(space)` | `Color` | `space`로 변환한 새 Color |
| `css(space?)` | `string` | `space`의 CSS 문자열(기본값: Color의 `space`) |
| `inGamut(epsilon?)` | `boolean` | sRGB 색역 안의 색인지 여부(허용 오차 `epsilon`, 기본값 `1e-6`) |
| `toString()` | `string` | `css()`와 같음 |

| 타입 | 정의 |
| --- | --- |
| `ColorSpace` | `'hex' \| 'rgb' \| 'hsl' \| 'hsv' \| 'hwb' \| 'cmy' \| 'cmyk' \| 'yuv' \| 'ycbcr' \| 'yiq' \| 'xyz' \| 'lab' \| 'lch' \| 'oklab' \| 'oklch'` |
| `ColorValue` | hex 문자열 또는 각 색 공간의 채널 객체 |
| `ColorObjectInput` | 각 색 공간의 채널 객체 또는 `{h, s, b}`(HSB) |
| `RGB`, `HSL`, `HSV`, `HWB`, `CMY`, `CMYK`, `YUV`, `YCbCr`, `YIQ`, `XYZ`, `Lab`, `LCH`, `OKLab`, `OKLCH` | 각 색 공간의 채널 객체(`alpha` 선택) |
| `Color` | 색의 타입 |
| `ColorKitInstance` | `ColorKit`의 타입 |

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

## UMD (브라우저 `<script>`)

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

## 색 공간

| `space` | 객체 키 | 파싱하는 문자열 |
| --- | --- | --- |
| `hex` | —(문자열) | `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa` |
| `rgb` | `r` `g` `b` 0–255 | `rgb()`, `rgba()` |
| `hsl` | `h` 0–360, `s` `l` 0–100 | `hsl()`, `hsla()` |
| `hsv` | `h` 0–360, `s` `v` 0–100 · `{h, s, b}`(HSB) | `hsv()`, `hsb()` |
| `hwb` | `h` 0–360, `w` `b` 0–100 | `hwb()` |
| `cmy` | `c` `m` `y` 0–100 | `cmy()` |
| `cmyk` | `c` `m` `y` `k` 0–100 | `cmyk()`, `device-cmyk()` |
| `yuv` | `y` 0–1, `u` ±0.436, `v` ±0.615(ITU-R BT.601) | `yuv()` |
| `ycbcr` | `y` `cb` `cr` 0–255, `cb` `cr` 오프셋 128(JPEG 전체 범위) | `ycbcr()` |
| `yiq` | `y` 0–1, `i`, `q`(NTSC) | `yiq()` |
| `xyz` | `x` `y` `z`(D65, 백색점 `y` = 1) | `color(xyz …)`, `color(xyz-d65 …)` |
| `lab` | `l` 0–100, `a` `b`(CIE Lab, CSS `lab()`과 같은 D50 백색점) | `lab()` |
| `lch` | `l` 0–100, `c` 0 이상, `h` 0–360(D50) | `lch()` |
| `oklab` | `l` 0–1, `a` `b` | `oklab()` |
| `oklch` | `l` 0–1, `c` 0 이상, `h` 0–360 | `oklch()` |

모든 채널 객체에는 `alpha`(0–1)를 선택적으로 지정합니다.

`cmy`와 `cmyk`는 색 프로필 없이 sRGB에서 계산합니다.

## 문자열 파싱

```js
ColorKit.parse('#F638').value                     // '#f638'
ColorKit.parse('rgba(255, 107, 53, 0.5)').value   // { r: 255, g: 107, b: 53, alpha: 0.5 }
ColorKit.parse('rgb(100% 50% 0% / 50%)').value    // { r: 255, g: 127.5, b: 0, alpha: 0.5 }
ColorKit.parse('hsl(0.5turn 100% 50%)').value     // { h: 180, s: 100, l: 50, alpha: undefined }
ColorKit.parse('lab(64.17% 55.56 57.81)').space   // 'lab'
ColorKit.parse('hsb(16 79% 100%)').space          // 'hsv'
ColorKit.parse('device-cmyk(0% 58% 79.2% 0%)').space  // 'cmyk'
```

- 문자열 앞뒤의 공백은 무시합니다. 함수 이름과 hex 숫자는 대소문자를 구분하지 않고, `hex`는 소문자로 저장합니다.
- 쉼표와 공백 모두 채널 구분자입니다. 레거시 구문과 최신 구문을 모두 파싱합니다.
- 퍼센트는 100%를 다음 값으로 환산합니다.

  | 채널 | 100% |
  | --- | --- |
  | `rgb` `r` `g` `b`, `ycbcr` `y` `cb` `cr` | 255 |
  | `hsl` `s` `l`, `hsv` `s` `v`, `hwb` `w` `b`, `lab`·`lch` `l`, `cmy`·`cmyk` 채널 | 100 |
  | `lab` `a` `b` | 125 |
  | `lch` `c` | 150 |
  | `oklab`·`oklch` `l`, `yuv`·`yiq`·`xyz` 채널 | 1 |
  | `oklab` `a` `b`, `oklch` `c` | 0.4 |

- hue에는 `deg`(기본값), `grad`, `rad`, `turn`을 지정합니다. 0–360의 도 단위로 저장합니다.
- `none`은 채널 값 `0`입니다.
- `cmy()`와 `cmyk()`에서 `%` 없는 1 이하의 채널은 비율입니다. `58%`, `0.58`, `58`은 같은 값입니다.
- 위 표기법에서 채널 수가 틀리거나 채널이 숫자가 아니면 예외가 발생합니다. 브라우저로 해석하지 않습니다.
- 나머지 문자열은 브라우저로 해석합니다([브라우저로 해석하는 색](#브라우저로-해석하는-색)).

## 객체 파싱

```js
ColorKit.parse({ r: 255, g: 107, b: 53 }).space          // 'rgb'
ColorKit.parse({ h: 16, s: 79.2, b: 100 }).value         // { h: 16, s: 79.2, v: 100, alpha: undefined }
ColorKit.parse({ l: 64.17, a: 55.56, b: 57.81 }).space   // 'lab'
ColorKit.parse({ l: 0.7045, a: 0.1492, b: 0.1218 }).space  // 'oklab'

ColorKit.parse({ l: 0.5, a: 10, b: 10 }).space           // 'oklab'
ColorKit.from({ l: 0.5, a: 10, b: 10 }, 'lab').space     // 'lab'
```

- 색 공간은 `alpha`를 제외한 객체의 키로 감지합니다. 키 순서는 관계없습니다.
- `{l, a, b}`와 `{l, c, h}`는 `l`이 -1에서 1 사이면 OKLab과 OKLCH, 아니면 CIE Lab과 LCH입니다.
- `{h, s, b}`는 HSB입니다. `b` 대신 `v`를 사용한 `hsv`로 저장합니다.
- 키가 빠지거나 남으면 예외가 발생합니다. 숫자가 아닌 채널도 예외가 발생합니다.
- Color는 객체의 복사본을 저장합니다. 이후에 객체를 변경해도 Color는 바뀌지 않습니다.

`from(value, space)`는 감지 없이 `value`를 `space`의 값으로 사용합니다. `l`이 1 이하인 CIE Lab·LCH 색에 사용합니다.

- `value`는 `alpha`를 제외하고 `space`의 키만 가진 객체여야 하고, 채널은 모두 숫자여야 합니다. `'hsv'`에는 `{h, s, b}`도 지정할 수 있습니다. 그 외의 값은 예외가 발생합니다.

  ```js
  ColorKit.from({ r: 255, g: 0, b: 0 }, 'hsl')  // Error 발생: hsl expects keys "h,l,s", not "b,g,r".
  ```

- `'hex'`의 `value`는 hex 문자열이고, 표기한 대로 저장합니다. 그 외의 값은 예외가 발생합니다.
- `convert()`와 `toCss()`도 `value`를 같은 방식으로 검사합니다.

## 변환

```js
const color = ColorKit.parse('#ff6b35')

color.to('oklch').css()  // 'oklch(0.7045 0.1926 39.23)'
color.css('lab')         // 'lab(64.17% 55.56 57.81)'

ColorKit.to({ r: 255, g: 107, b: 53 }, 'hwb').value  // { h: 16.03960396039605, w: 20.784313725490197, b: 0, alpha: undefined }
ColorKit.convert('#ff6b35', 'hex', 'oklch')          // { l: 0.7045166705279484, c: 0.19259458989549297, h: 39.230788982124295, alpha: undefined }
```

- `value`와 `convert()`의 결과는 반올림하지 않습니다. 문자열만 반올림합니다.
- `to()`는 항상 새 Color를 반환합니다. `convert()`는 `from`과 `to`가 같으면 `value` 자체를 반환합니다.
- 알파는 변환해도 바뀌지 않습니다. `hex`는 알파를 바이트로 저장합니다.

### sRGB 밖의 색

`rgb`나 `hex`로 변환하면 각 채널을 sRGB 색역 안으로 제한합니다. 다른 색 공간은 범위를 벗어난 채널 값으로 색을 유지합니다.

```js
const wide = ColorKit.parse('oklch(0.7 0.4 150)')

wide.inGamut()   // false
wide.css('rgb')  // 'rgb(0 214 0)'
wide.css('hsl')  // 'hsl(131.5deg 614.7% 11.7%)'
wide.css('lab')  // 'lab(69.76% -130.77 123.4)'
```

### 무채색의 hue

무채색에는 hue가 없습니다. 변환한 무채색의 hue는 `0`으로 저장하고, `css()`는 `hsl`, `hwb`, `lch`, `oklch`에서 `none`으로 표기합니다. `toCss()`는 숫자로 표기합니다. 입력에 지정한 hue는 `css()`도 지정한 대로 표기합니다.

```js
const white = ColorKit.to('#ffffff', 'hsl')

white.css()                             // 'hsl(none 0% 100%)'
ColorKit.toCss(white.value, white.space)  // 'hsl(0deg 0% 100%)'
ColorKit.parse('lch(50% 0 120)').css()  // 'lch(50% 0 120)'
```

## CSS 문자열

| `space` | `#ff6b35`의 `css()` | 소수 자릿수 | CSS 여부 |
| --- | --- | --- | --- |
| `hex` | `#ff6b35` | — | 예 |
| `rgb` | `rgb(255 107 53)` | 0 | 예 |
| `hsl` | `hsl(16deg 100% 60.4%)` | 1 | 예 |
| `hsv` | `hsv(16deg 79.2% 100%)` | 1 | 아니요 |
| `hwb` | `hwb(16 20.8% 0%)` | 1 | 예 |
| `cmy` | `cmy(0% 58% 79.2%)` | 1 | 아니요 |
| `cmyk` | `device-cmyk(0% 58% 79.2% 0%)` | 1 | CSS Color 5 · 지원 브라우저 없음 |
| `yuv` | `yuv(0.569 -0.1777 0.3781)` | 4 | 아니요 |
| `ycbcr` | `ycbcr(145.1 76 206.4)` | 1 | 아니요 |
| `yiq` | `yiq(0.569 0.4138 0.0568)` | 4 | 아니요 |
| `xyz` | `color(xyz-d65 0.4714 0.3204 0.0707)` | 4 | 예 |
| `lab` | `lab(64.17% 55.56 57.81)` | 2 | 예 |
| `lch` | `lch(64.17% 80.18 46.14)` | 2 | 예 |
| `oklab` | `oklab(0.7045 0.1492 0.1218)` | 4 | 예 |
| `oklch` | `oklch(0.7045 0.1926 39.23)` | `l` `c` 4, `h` 2 | 예 |

- `hex`는 저장한 대로 표기합니다. 변환한 `hex`는 `#rrggbb`입니다.
- 1 미만의 알파는 ` / a`(소수 세 자리)로, `hex`에서는 알파 바이트(`#rrggbbaa`)로 표기합니다. 알파 1은 표기하지 않습니다.
- `toCss(value, space)`는 Color를 생성하지 않고 값의 문자열을 생성합니다.

## 알파

```js
ColorKit.parse('rgb(255 107 53 / 50%)').alpha                    // 0.5
ColorKit.parse('rgb(255 107 53)').alpha                          // undefined
ColorKit.parse('rgb(255 107 53 / 1)').alpha                      // 1
ColorKit.parse('rgb(255 107 53 / 1)').css()                      // 'rgb(255 107 53)'
ColorKit.parse('#ff6b3580').alpha                                // 0.5019607843137255
ColorKit.parse('#ff6b3580').css('rgb')                           // 'rgb(255 107 53 / 0.502)'
ColorKit.parse({ r: 255, g: 0, b: 0, alpha: 0.25 }).css('hex')  // '#ff000040'
```

- 문자열에서 알파는 `/` 뒤의 값, 또는 레거시 구문의 마지막 추가 인수(`rgba(r, g, b, a)`)입니다. 숫자나 퍼센트로 지정하고, 0–1로 제한합니다. `none`은 알파 없음입니다.
- 객체에서 알파는 `alpha` 키이고, 0–1로 제한합니다.
- 입력에 알파가 없으면 `Color.alpha`는 `undefined`입니다. 브라우저로 해석한 색은 불투명하면 `undefined`입니다.
- `hex`의 알파는 바이트입니다. `80`은 128/255입니다.

## 브라우저로 해석하는 색

라이브러리가 직접 파싱하지 않는 문자열은 브라우저로 해석합니다. 색 이름, `transparent`, `color-mix()`, 상대 색 구문(`rgb(from red r g b)`), `xyz`·`xyz-d65` 외 색 공간의 `color()`(`srgb`, `display-p3` 등), 기타 브라우저가 지원하는 색이 해당합니다.

```js
ColorKit.parse('tomato').css()                                    // 'rgb(255 99 71)'
ColorKit.parse('color-mix(in srgb, red 50%, transparent)').css()  // 'rgb(255 0 0 / 0.5)'
ColorKit.parse('color(display-p3 1 0 0)').css()                   // 'rgb(255 0 0)'
ColorKit.parse('notacolor')                                       // Error 발생: Not supported color: "notacolor".
```

- 결과는 `rgb` Color입니다. 채널은 sRGB 색역 안의 8비트 값이고, 알파는 소수 두 자리입니다.
- 브라우저는 지원하는 색만 해석합니다([브라우저 지원](#브라우저-지원)).
- 쓰이는 위치에 따라 값이 달라지는 문자열은 `Not supported color` 예외가 발생합니다. `inherit`, `initial`, `unset`, `revert`, `revert-layer`, `currentcolor`, 그리고 `var()`, `env()`, `attr()`이 포함된 문자열입니다.
- DOM이 없는 환경(Node, 워커)에서는 `Cannot resolve color without a DOM: "red".` 예외가 발생합니다.

## 오류

오류는 모두 `Error`이고, 메시지는 다음 중 하나입니다.

| 메시지 | 발생 조건 |
| --- | --- |
| `Failed to detect color space from keys: "b,g,r,x".` | 어떤 색 공간의 키와도 맞지 않는 객체를 지정한 `parse()`, `to()` |
| `rgb() expects 3 channels.` | 라이브러리가 파싱하는 표기법의 채널 수 오류(`hsl() expects 3 channels.`, `cmyk() expects 4 channels.`, `color(xyz) expects 3 channels.` 등) |
| `Failed to parse component: "a".` | 숫자나 퍼센트가 아닌 채널 또는 알파 |
| `Failed to parse hue: "1x".` | 각도가 아닌 hue |
| `Not supported color: "notacolor".` | 브라우저가 색으로 해석하지 못하는 문자열, 쓰이는 위치에 따라 값이 달라지는 문자열(`inherit`, `currentcolor`, `var()` 등) |
| `Cannot resolve color without a DOM: "red".` | DOM이 없는 환경에서 브라우저로 해석할 문자열 |
| `Invalid hex color: "red".` | `'hex'`에 hex 문자열이 아닌 값을 지정한 `from()`, `convert()`, `toCss()` |
| `hsl expects keys "h,l,s", not "b,g,r".` | 색 공간의 키와 다른 키를 가진 객체를 지정한 `from()`, `convert()`, `toCss()` |
| `hsl expects an object with keys "h,l,s", not "#ff0000".` | 객체가 아닌 값을 지정한 `from()`, `convert()`, `toCss()` |
| `rgb channel "r" is not a number: "255".` | 객체의 채널이나 알파가 숫자가 아님 |
| `Unknown color space: "foo".` | 지원하지 않는 색 공간을 지정한 `from()` |
| `Unknown source color space: "foo".` | 지원하지 않는 `from`을 지정한 `convert()` |
| `Unknown target color space: "foo".` | 지원하지 않는 대상 색 공간을 지정한 `convert()`, `to()`, `css()` |
| `"foo" has no serialization.` | 지원하지 않는 색 공간을 지정한 `toCss()` |

## 참고

- `ColorKit`, 모든 `Color`와 `value`는 동결된 객체입니다. 멤버에 값을 할당해도 바뀌지 않고, strict 모드에서는 `TypeError`가 발생합니다.
- Node나 서버 사이드 렌더링에서 import해도 예외가 발생하지 않습니다. [브라우저로 해석하는 색](#브라우저로-해석하는-색) 외의 기능은 모두 동작합니다.

## 브라우저 지원

**IE 9**까지 동작합니다. [색 공간](#색-공간)의 표기법 파싱, 변환, 문자열 생성은 모든 브라우저와 Node에서 동일하게 동작합니다.

브라우저가 지원하지 않는 색을 파싱하면 `Not supported color` 예외가 발생합니다.

| 브라우저로 해석하는 문자열 | 지원 버전 |
| --- | --- |
| 색 이름, `transparent` | 모든 브라우저 · `rebeccapurple`: Chrome 38+, Edge 12+, Firefox 33+, Safari 9+, IE 11 |
| `color()` | Chrome·Edge 111+, Firefox 113+, Safari 15+ |
| `color-mix()` | Chrome·Edge 111+, Firefox 113+, Safari 16.2+ |
| 상대 색 구문 | Chrome·Edge 119+(`color()`, `lab()`, `lch()`), 122+(`rgb()`, `oklab()`, `oklch()`), 125+(`hsl()`, `hwb()`) · Firefox 128+ · Safari 16.4+(`lab()`, `oklab()`), 18+(나머지) |

| 스타일에 지정한 `css()` 문자열 | 지원 버전 |
| --- | --- |
| `#rgb`, `#rrggbb` | 모든 브라우저 |
| `#rgba`, `#rrggbbaa` | Chrome 62+, Edge 79+, Firefox 49+, Safari 10+, iOS Safari 9.3+ · IE 미지원 |
| `rgb()`, `hsl()` | Chrome 65+, Edge 79+, Firefox 52+, Safari 12.1+, iOS Safari 12.2+ · IE 미지원 |
| `hwb()` | Chrome·Edge 101+, Firefox 96+, Safari 15+ |
| `lab()`, `lch()`, `color(xyz-d65 …)` | Chrome·Edge 111+, Firefox 113+, Safari 15+ |
| `oklab()`, `oklch()` | Chrome·Edge 111+, Firefox 113+, Safari 15.4+ |
| `device-cmyk()` | 지원 브라우저 없음 |

IE 9–11에서는 `#rgb`와 `#rrggbb`만 지원합니다. `none`으로 표기한 hue(`hsl(none 0% 100%)`)는 MDN browser-compat-data에 별도 항목이 없습니다.

버전은 MDN browser-compat-data 기준입니다.
