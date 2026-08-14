import { BORDER_RADIUS, FONT_SIZES, SPACING } from '@/constants/AppConstants'
import { Colors } from '@/constants/Colors'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import { usePathname, useRouter } from 'expo-router'
import React from 'react'
import { Image, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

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
  const insets = useSafeAreaInsets()

  const isHomeScreen = pathname === '/' || pathname === '/index'
  const shouldShowBackButton = showBackButton && !isHomeScreen

  const handleBackPress = () => {
    if (router.canGoBack()) {
      router.back()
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
        return 'MoDo'
      default:
        return 'MoDo'
    }
  }

  const displayTitle = getScreenTitle()
  const isMainTitle = displayTitle === 'MoDo'

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.sm }]}>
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
              <Image
                source={require('@/assets/icons/icon-png.png')}
                style={{ width: 160,height:64, marginRight: SPACING.sm,opacity:0.7 }}
              />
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
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    minHeight: 40,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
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
    fontSize: FONT_SIZES.xxxl,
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
    width: 40,
    alignItems: 'flex-end',
  },
})

export default Header
