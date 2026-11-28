import React from 'react';
import { StyleSheet, View } from 'react-native';

import Colors from '@/constants/Colors';

/** A thin bar for "have of need". Its label is on the row it sits in. */
export default function Meter({
  have,
  need,
  done = have >= need,
}: {
  have: number;
  need: number;
  done?: boolean;
}) {
  const share = need > 0 ? Math.min(Math.max(have / need, 0), 1) : 1;
  return (
    <View style={styles.track}>
      <View
        style={[
          styles.fill,
          done && styles.fillDone,
          { width: `${share * 100}%` },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primaryTint,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 3, backgroundColor: Colors.primary },
  fillDone: { backgroundColor: Colors.success },
});
