import { Colors } from '@/constants/Colors';
import React from 'react';
import { StyleSheet, Text } from 'react-native';

const Typography = ({ text }: { text: string }) => {
  return (
      <Text style={styles.text}>{text}</Text>
  )
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: Colors.dark,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 18,
    color: Colors.text,
    textAlign: 'center',
  },
});
export default Typography