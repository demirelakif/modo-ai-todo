import Typography from '@/components/Typography/Typography';
import { Colors } from '@/constants/Colors';
import { scale } from '@/utils/utils';
import React from 'react';
import { StyleSheet, View } from 'react-native';


interface MotivationalQuoteProps {
  quote: string;
}

const MotivationalQuote = ({ quote }: MotivationalQuoteProps) => {
  return (
    <View style={styles.container}>
      <Typography text={quote} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: scale(104),
    backgroundColor: Colors.dark,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 18,
    color: Colors.light,
    textAlign: 'center',
  },
});

export default MotivationalQuote