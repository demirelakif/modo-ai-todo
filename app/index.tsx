import Header from '@/components/Header/Header';
import LargeMainButton from '@/components/layout/Buttons/LargeMainButton';
import TodoSummary from '@/components/Todo/TodoSummary';
import MotivationalQuote from '@/components/Views/MotivationalQuote/MotivationalQuote';
import { scale } from '@/utils/utils';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';


export default function HomeScreen() {
  const router = useRouter();


  return (
    <View style={styles.container}>
      <Header />
      <View style={styles.topRow}>
      <LargeMainButton onPress={() => router.push('/detail')} iconName='sticky-note-o' title="Notlarım" />
      <LargeMainButton onPress={() => router.push('/detail')} iconName='plus-circle' title="Yeni Ekle" />
      </View>
      <MotivationalQuote quote="Motivational Quote"/>
      <TodoSummary />
    </View>
  );



}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: scale(48),
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
});