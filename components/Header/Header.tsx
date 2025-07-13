import { BORDER_RADIUS, FONT_SIZES, SPACING } from '@/constants/AppConstants'
import { Colors } from '@/constants/Colors'
import { loadTodos } from '@/services/storageService'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import { usePathname, useRouter } from 'expo-router'
import React from 'react'
import { StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native'

interface HeaderProps {
  title?: string
  showBackButton?: boolean
  rightComponent?: React.ReactNode
}

const Header: React.FC<HeaderProps> = ({
  title,
  showBackButton = true,
  rightComponent
}) => {
  const router = useRouter()
  const pathname = usePathname()

  const isHomeScreen = pathname === '/' || pathname === '/index'
  const shouldShowBackButton = showBackButton && !isHomeScreen

  const handleBackPress = () => {
    if (router.canGoBack()) {
      router.back()
      loadTodos()
    } else {
      router.push('/')
    }
  }

  const getScreenTitle = () => {
    if (title) return title

    switch (pathname) {
      case '/todo':
        return 'Todo Listesi'
      case '/':
      case '/index':
        return 'MotivAI'
      default:
        return 'MotivAI'
    }
  }

  const displayTitle = getScreenTitle()
  const isMainTitle = displayTitle === 'MotivAI'

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.content}>
        {shouldShowBackButton ? (
          <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
            <FontAwesome name="chevron-left" size={18} color={Colors.textPrimary} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 44 }} />
        )}

        <View style={[styles.titleContainer]}>
          {isMainTitle ? (
            <View style={styles.logoContainer}>
              <Text style={[styles.title, styles.mainTitle]}>
                <Text style={{ color: Colors.accent }}>Motiv</Text>
                <Text style={{ color: Colors.textSecondary }}>AI</Text>
              </Text>
            </View>
          ) : (
            <Text style={styles.title}>{displayTitle}</Text>
          )}
        </View>

        <View style={styles.rightContainer}>{rightComponent}</View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background,
    paddingTop: SPACING.huge,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSecondary,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    minHeight: 44,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  titleWithBack: {
    marginRight: 44, // Balance the back button
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'lato-regular',
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    alignSelf:"center",
  },
  mainTitle: {
    fontSize: FONT_SIZES.huge,
    fontFamily: 'azonix',
    fontWeight: '600',
    letterSpacing: 1.5,
  },
  rightContainer: {
    width: 44,
    alignItems: 'flex-end',
  },
})

export default Header
