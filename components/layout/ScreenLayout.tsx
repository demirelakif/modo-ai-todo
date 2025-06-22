import { scale } from '@/utils/utils';
import React from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';

type Props = {
  children: React.ReactNode;
};

export default function ScreenLayout({ children }: Props) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#B5D7E2" />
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
});
