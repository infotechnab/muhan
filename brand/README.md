# Muhan logo (मुहान)

Version A from the "Muhan Logo Drafts" design: a snow-capped Himal behind a green hill, with thin streams that join into one river.

## Files

| Folder | What's in it |
| --- | --- |
| `svg/` | Vector logos. Use these in the app wherever you can. The text has been converted to outlines, so it looks right without the font installed. |
| `png/` | The same logos as PNGs, for places that can't take SVG. |
| `app-icons/` | App icon, Android adaptive icon, splash and favicon PNGs, with the SVG sources they were made from. |

- `muhan-mark.svg`: the mark on its own, for light backgrounds.
- `muhan-mark-on-dark.svg`: the mark on its own, for dark backgrounds.
- `muhan-logo-vertical.svg`: the mark with मुहान, MUHAN and the line मुहानदेखि समुद्रसम्म, for the welcome screen and splash.
- `muhan-logo-vertical-no-tagline.svg`: the same without the tagline.
- `muhan-logo-horizontal.svg` / `-on-dark.svg`: the mark beside the name, for app headers.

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
| River | `#1F7FC4`, fading from `#CBEBFB` |
| Hill greens | `#2E7D46`, `#1F5C34`, `#5FA36A` |
| Himal slate | `#3E5C70` |
| Snow | `#FFFFFF`, `#D4E1EA` |
| Background | `#F5F7F4` |
| Tagline grey | `#4A6470` |

Font: Mukta (Nepali and English). Name in Bold 700, MUHAN in Medium 500 with wide letter spacing, tagline in Regular 400.
