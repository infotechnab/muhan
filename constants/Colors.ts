// Shared HWC Nepal palette, the same tokens as the web dashboard and web quiz.
// Text colours meet WCAG AA on `ground` and `surface`.
const Colors = {
  // Forest greens
  primary: '#1E5A38',     // forest-700: buttons, links, selected states
  primaryDark: '#0F3B24', // forest-900: headers, pressed states
  primaryLine: '#BFD8C7', // forest-200: borders on green tints
  primaryTint: '#D7E6DC', // forest-100
  primarySoft: '#EEF5F0', // forest-50: selected option background

  // Text
  ink: '#17201A',
  inkSoft: '#33403A',
  muted: '#55625A',
  onDark: '#FFFFFF',
  onDarkMuted: '#D7E6DC',

  // Surfaces and borders
  ground: '#FAFAF7',
  surface: '#FFFFFF',
  line: '#DCE3DD',
  lineStrong: '#C9D3CC',

  // Accent (safety / attention)
  accent: '#B45309',
  accentInk: '#7C3A06',
  accentBg: '#FFF7ED',
  accentLine: '#F3D3B3',

  // Feedback
  success: '#1E7A46',
  error: '#B42318',
  errorBg: '#FEF3F2',
  errorLine: '#FBD5D0',
  disabled: '#C9D3CC',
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
