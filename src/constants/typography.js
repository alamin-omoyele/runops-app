// FILE: src/constants/typography.js

import { colors } from './colors';

const base = {
  color: colors.textPrimary,
};

export const typography = {
  displayLarge: {
    ...base,
    fontFamily: 'DMSans_700Bold',
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  displayMedium: {
    ...base,
    fontFamily: 'DMSans_700Bold',
    fontSize: 28,
    lineHeight: 36,
  },
  headlineMedium: {
    ...base,
    fontFamily: 'DMSans_700Bold',
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.3,
  },
  titleLarge: {
    ...base,
    fontFamily: 'DMSans_700Bold',
    fontSize: 20,
    lineHeight: 28,
  },
  titleMedium: {
    ...base,
    fontFamily: 'DMSans_500Medium',
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.1,
  },
  bodyLarge: {
    ...base,
    fontFamily: 'DMSans_400Regular',
    fontSize: 16,
    lineHeight: 24,
  },
  bodyMedium: {
    ...base,
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  bodySmall: {
    ...base,
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    lineHeight: 16,
  },
  labelLarge: {
    ...base,
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  labelSmall: {
    ...base,
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
};