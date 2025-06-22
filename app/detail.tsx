import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

export default function DetailScreen() {
  const { from } = useLocalSearchParams();

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Detay Sayfası</Text>
      {from && <Text>Geldiği yer: {from}</Text>}
    </View>
  );
}
