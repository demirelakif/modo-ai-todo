import { BORDER_RADIUS, FONT_SIZES, MOTIVATIONAL_QUOTES, SPACING } from '@/constants/AppConstants'
import { Colors } from '@/constants/Colors'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import React, { useEffect, useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'

interface MotivationalQuoteProps {
  quote?: string
}

const MotivationalQuote: React.FC<MotivationalQuoteProps> = ({ quote }) => {
  const [currentQuote, setCurrentQuote] = useState('')
  const [quoteIndex, setQuoteIndex] = useState(0)

  useEffect(() => {
    if (quote) {
      setCurrentQuote(quote)
    } else {
      const randomIndex = Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)
      setQuoteIndex(randomIndex)
      setCurrentQuote(MOTIVATIONAL_QUOTES[randomIndex])
    }
  }, [quote])

  const getNewQuote = () => {
    let newIndex = quoteIndex
    while (newIndex === quoteIndex) {
      newIndex = Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)
    }
    setQuoteIndex(newIndex)
    setCurrentQuote(MOTIVATIONAL_QUOTES[newIndex])
  }

  return (
    <View style={styles.container}>
      <View style={styles.quoteHeader}>
        <View style={styles.iconContainer}>
          <FontAwesome name="quote-left" size={FONT_SIZES.lg} color={Colors.accent} />
        </View>
        <Text style={styles.headerText}>Günün Motivasyonu</Text>
      </View>
      
      <Text style={styles.quoteText}>{currentQuote}</Text>
      
      <TouchableOpacity 
        style={styles.refreshButton}
        onPress={getNewQuote}
        activeOpacity={0.8}
      >
        <FontAwesome name="refresh" size={FONT_SIZES.md} color={Colors.accent} />
        <Text style={styles.refreshText}>Yeni Söz</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    marginHorizontal: SPACING.xl,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  quoteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  iconContainer: {
    width: SPACING.xxxl,
    height: SPACING.xxxl,
    borderRadius: SPACING.lg,
    backgroundColor: Colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'lato-regular',
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  quoteText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'lato-regular',
    color: Colors.textPrimary,
    lineHeight: 24,
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: SPACING.lg,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    backgroundColor: Colors.accentLight,
    borderRadius: BORDER_RADIUS.xl,
    alignSelf: 'center',
  },
  refreshText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'lato-regular',
    color: Colors.accent,
    fontWeight: '600',
  },
})

export default MotivationalQuote