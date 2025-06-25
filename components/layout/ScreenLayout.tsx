import { scale } from '@/utils/utils';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React from 'react';
import { StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';

type Props = {
  children: React.ReactNode;
};

export default function ScreenLayout({ children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const isHomeScreen = pathname === '/' || pathname === '/index';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#B5D7E2" />
      
      {/* Back Button - sadece ana ekran değilse göster */}
      {!isHomeScreen && (
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#2D3748" />
        </TouchableOpacity>
      )}
      
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#B5D7E2',
    paddingHorizontal: scale(80),
    paddingTop: scale(80),
  },
  backButton: {
    position: 'absolute',
    top: 24,
    left: 24,
    zIndex: 1000,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
});