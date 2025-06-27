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
        return 'MOTIVATION'
      default:
        return 'MOTIVATION'
    }
  }

  const displayTitle = getScreenTitle()
  const isMainTitle = displayTitle === 'MOTIVATION'

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.container}>
        <View style={styles.content}>
          {shouldShowBackButton && (
            <TouchableOpacity 
              style={styles.backButton}
              onPress={handleBackPress}
              activeOpacity={0.7}
            >
              <FontAwesome name="chevron-left" size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
          )}
          
          <View style={[styles.titleContainer, shouldShowBackButton && styles.titleWithBack]}>
            <Text style={[styles.title, isMainTitle && styles.mainTitle]}>
              {displayTitle}
            </Text>
          </View>
          
          {rightComponent && (
            <View style={styles.rightContainer}>
              {rightComponent}
            </View>
          )}
        </View>
      </View>
    </>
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
  title: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'lato-regular',
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  mainTitle: {
    fontSize: FONT_SIZES.huge,
    fontFamily: 'azonix',
    opacity: 0.15,
    fontWeight: 'normal',
  },
  rightContainer: {
    width: 44,
    alignItems: 'flex-end',
  },
})

export default Header