// The Muhan kit's colours (brand/README.md), the same tokens as the Muhan
// dashboard (its tailwind.config.js). Text colours meet WCAG AA (4.5:1) on
// `ground`, `surface` and `primarySoft`, and `onDark` on every dark colour
// here. The kit's river blue #1F7FC4 is too light for white text, so buttons
// and links use the darker river-700.
const Colors = {
  // River blues
  primary: '#165D91',     // river-700: buttons, links, selected states
  primaryDark: '#12333F', // the kit's ink: headers, pressed states
  primaryLine: '#B0D8F2', // river-200: borders on blue tints
  primaryTint: '#D6EBF9', // river-100
  primarySoft: '#EEF7FD', // river-50: selected option background

  // Text: ink, Himal slate and the tagline grey
  ink: '#12333F',
  inkSoft: '#3E5C70',
  muted: '#4A6470',
  onDark: '#FFFFFF',
  onDarkMuted: '#D7E3EA',

  // Surfaces and borders
  ground: '#F5F7F4',
  surface: '#FFFFFF',
  line: '#D4E1EA',
  lineStrong: '#B9CBD8',

  // The kit's dark hill green, for the home screen's banners
  hill: '#1F5C34',

  // Behind dialogs and on photos: the ink, see-through
  scrim: 'rgba(18,51,63,0.45)',
  scrimStrong: 'rgba(18,51,63,0.75)',

  // Accent (safety / attention)
  accent: '#B45309',
  accentInk: '#7C3A06',
  accentBg: '#FFF7ED',
  accentLine: '#F3D3B3',

  // Feedback
  success: '#2E7D46',     // the kit's hill green
  error: '#B42318',
  errorBg: '#FEF3F2',
  errorLine: '#FBD5D0',
  disabled: '#B9CBD8',
};

export const Fonts = {
  regular: 'Mukta-Regular',
  medium: 'Mukta-Medium',
  semibold: 'Mukta-SemiBold',
  bold: 'Mukta-Bold',
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
};

export default Colors;
