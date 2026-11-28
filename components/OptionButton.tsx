import React from 'react';
import { Pressable, Text, Image, StyleSheet, View } from 'react-native';
import Colors, { Fonts, Radius } from '@/constants/Colors';

interface OptionButtonProps {
  label?: string | null;
  optionKey: string; // A, B, C, D
  selected: boolean;
  multiple?: boolean;
  imageUrl?: string | null;
  onPress: () => void;
}

const OptionButton: React.FC<OptionButtonProps> = ({
  label,
  optionKey,
  selected,
  multiple = false,
  imageUrl,
  onPress,
}) => {
  return (
    <Pressable
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityState={multiple ? { checked: selected } : { selected }}
      accessibilityLabel={`${optionKey}. ${label ?? ''}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        pressed && !selected && styles.pressed,
        selected && styles.selected,
      ]}
    >
      <View style={styles.content}>
        <View style={[styles.key, multiple && styles.keySquare, selected && styles.keySelected]}>
          <Text style={[styles.keyText, selected && styles.keyTextSelected]}>{optionKey}</Text>
        </View>

        <View style={styles.body}>
          {label ? <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text> : null}
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    marginBottom: 10,
  },
  pressed: {
    backgroundColor: Colors.ground,
  },
  selected: {
    borderColor: Colors.primary,
    borderWidth: 2,
    backgroundColor: Colors.primarySoft,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: 56,
  },
  key: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  keySquare: {
    borderRadius: Radius.sm,
  },
  keySelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  keyText: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.inkSoft,
  },
  keyTextSelected: {
    color: Colors.onDark,
  },
  body: {
    flex: 1,
  },
  label: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.ink,
  },
  labelSelected: {
    fontFamily: Fonts.medium,
    color: Colors.primaryDark,
  },
  image: {
    width: '100%',
    height: 150,
    borderRadius: Radius.sm,
    marginTop: 8,
  },
});

export default OptionButton;
