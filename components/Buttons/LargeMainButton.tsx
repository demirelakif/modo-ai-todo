import { BORDER_RADIUS, FONT_SIZES, SPACING } from '@/constants/AppConstants'
import { Colors } from '@/constants/Colors'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import React from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'

interface LargeMainButtonProps {
  onPress: () => void
  iconName: React.ComponentProps<typeof FontAwesome>['name']
  title: string
  variant?: 'primary' | 'secondary'
  disabled?: boolean
}

const LargeMainButton: React.FC<LargeMainButtonProps> = ({ 
  onPress, 
  iconName, 
  title, 
  variant = 'primary',
  disabled = false 
}) => {
  const buttonStyle = variant === 'primary' ? styles.primaryButton : styles.secondaryButton
  const iconColor = variant === 'primary' ? Colors.white : Colors.primary
  const textColor = variant === 'primary' ? Colors.textPrimary : Colors.primary

  return (
    <TouchableOpacity
      style={[styles.container, disabled && styles.disabled]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={disabled}
    >
      <View style={[styles.button, buttonStyle]}>
        <View style={styles.iconContainer}>
          <FontAwesome name={iconName} size={FONT_SIZES.huge} color={iconColor} />
        </View>
      </View>
      <Text style={[styles.title, { color: textColor }]}>
        {title}
      </Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  button: {
    width: '100%',
    aspectRatio: 1.2,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
  },
  secondaryButton: {
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.primaryLight,
    shadowColor: Colors.black,
  },
  iconContainer: {
    padding: SPACING.xl,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'lato-regular',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: SPACING.md,
  },
  disabled: {
    opacity: 0.5,
  },
})

export default LargeMainButton