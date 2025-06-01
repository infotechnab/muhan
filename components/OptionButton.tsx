import React from 'react';
import { TouchableOpacity, Text, Image, StyleSheet, View } from 'react-native';
import Colors from '@/constants/Colors';

interface OptionButtonProps {
  label: string;
  optionKey: string; // A, B, C, D
  selected: boolean;
  imageUrl?: string;
  onPress: () => void;
}

const OptionButton: React.FC<OptionButtonProps> = ({
  label,
  optionKey,
  selected,
  imageUrl,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={[
        styles.container,
        selected && styles.selectedContainer,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={[
          styles.optionKey,
          selected && styles.selectedOptionKey,
        ]}>
          <Text style={[
            styles.optionKeyText,
            selected && styles.selectedOptionKeyText,
          ]}>
            {optionKey}
          </Text>
        </View>
        
        <View style={styles.optionContent}>
          {label && <Text style={styles.label}>{label}</Text>}
          {imageUrl && (
            <Image
              source={{ uri: imageUrl }}
              style={styles.image}
              resizeMode="cover"
            />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  selectedContainer: {
    borderColor: Colors.primary,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
  },
  optionKey: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  selectedOptionKey: {
    backgroundColor: Colors.primary,
  },
  optionKeyText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    color: Colors.darkGray,
  },
  selectedOptionKeyText: {
    color: 'white',
  },
  optionContent: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontFamily: 'Poppins-Regular',
    color: Colors.dark,
  },
  image: {
    width: '100%',
    height: 150,
    borderRadius: 8,
    marginTop: 10,
  },
});

export default OptionButton;