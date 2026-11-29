# Muhan logo (मुहान)

The Muhan badge: a snow-capped Himal behind green hills, with thin streams that join into one river, inside a round sky. The name मुहान and MUHAN and the line मुहानदेखि समुद्रसम्म go beside it or below it.

## Files

| Folder | What's in it |
| --- | --- |
| `svg/` | Vector logos, as designed. Use these wherever you can. The text is drawn as outlines, so it looks right without the font installed. |
| `png/` | The same logos as large PNGs, for places that can't take SVG. |
| `app-icons/` | App icon, Android adaptive icon, splash and favicon PNGs, with the SVG sources they were made from. |

- `muhan-badge.svg`: the badge on its own. Its round sky makes it work on light and dark backgrounds.
- `muhan-logo-vertical.svg`: the badge above मुहान, MUHAN and the tagline, for light backgrounds.
- `muhan-logo-horizontal.svg`: the badge beside the name and tagline, for light backgrounds.
- `muhan-logo-vertical-white.svg` / `muhan-logo-horizontal-white.svg`: the same with white lettering, for dark backgrounds.
- `png/muhan-badge-192.png` to `png/muhan-badge-2048.png`: the badge at four sizes.

The app icons are the badge on the background colour (`#F5F7F4`, or `#12333F` for `icon-dark.png`). The Android adaptive icon keeps the badge inside the 66 dp safe zone, so no launcher mask cuts it. `icon.png`, `icon-dark.png`, `icon-192.png` and `icon-512.png` have no transparency, as app stores require.

To make the PNGs again after changing a source SVG, render it at the PNG's size, for example with Chromium or `rsvg-convert -w 1024 -h 1024 icon-source.svg -o icon.png`.

In the app, the home screen header uses a smaller copy of the white horizontal logo, `assets/images/muhan-logo-horizontal-white.png` (420 × 209), so phones don't load the 2400-pixel PNG.

## Using it in an Expo app

```json
{
  "expo": {
    "icon": "./brand/app-icons/icon.png",
    "splash": {
      "image": "./brand/app-icons/splash-icon.png",
      "resizeMode": "contain",
      "backgroundColor": "#F5F7F4"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./brand/app-icons/adaptive-icon.png",
        "backgroundColor": "#F5F7F4"
      }
    },
    "web": { "favicon": "./brand/app-icons/favicon.png" }
  }
}
```

To draw the logo inside the app, use `react-native-svg` (with `react-native-svg-transformer`) to import the SVGs, or use the PNGs with `<Image>`.

## Colours

| Use | Hex |
| --- | --- |
| Ink (name, dark backgrounds) | `#12333F` |
| Sky (inside the badge) | `#DCEEF8` |
| River | `#1F7FC4`, fading from `#CBEBFB` |
| Hill greens | `#2E7D46`, `#1F5C34`, `#5FA36A` |
| Himal slate | `#3E5C70` |
| Snow | `#FFFFFF`, `#D4E1EA` |
| Background | `#F5F7F4` |
| Tagline grey | `#4A6470` (on dark: `#D7E3EA`) |

Font: Mukta (Nepali and English). Name in Bold 700, MUHAN in Medium 500 with wide letter spacing, tagline in Regular 400.
