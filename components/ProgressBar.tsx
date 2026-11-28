import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import Colors, { Fonts } from '@/constants/Colors';

interface ProgressBarProps {
  progress: number; // value from 0 to 1
  total: number;
  current: number;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ progress, total, current }) => {
  const { t } = useTranslation();
  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  const label = t('game.progress', { current, total });

  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: current }}
      accessibilityLabel={label}
    >
      <Text style={styles.progressText}>{label}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${clampedProgress * 100}%` }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  progressText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.muted,
    marginBottom: 6,
  },
  track: {
    height: 8,
    backgroundColor: Colors.primaryTint,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
});

export default ProgressBar;
