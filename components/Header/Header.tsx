import { Colors } from '@/constants/Colors'
import { scale } from '@/utils/utils'
import React from 'react'
import { StyleSheet, Text } from 'react-native'


const Header = () => {
  return (
           <Text style={styles.title}>MOTIVATION</Text>
  )
}
const styles = StyleSheet.create({

  title: {
    fontSize: scale(88),
    fontFamily: 'azonix',
    color:Colors.dark,
    opacity: 0.1,
    textAlign: 'center',
  },
})
export default Header