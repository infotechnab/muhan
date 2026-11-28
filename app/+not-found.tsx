import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Colors, { Fonts } from '@/constants/Colors';

export default function NotFoundScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ title: t('notFound.title') }} />
      <View style={styles.container}>
        <Text style={styles.text}>{t('notFound.body')}</Text>
        <Link href="/" style={styles.link}>
          {t('notFound.home')}
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: Colors.ground,
  },
  text: {
    fontFamily: Fonts.semibold,
    fontSize: 20,
    lineHeight: 28,
    color: Colors.ink,
  },
  link: {
    marginTop: 12,
    paddingVertical: 12,
    fontFamily: Fonts.medium,
    fontSize: 16,
    color: Colors.primary,
    textDecorationLine: 'underline',
  },
});
