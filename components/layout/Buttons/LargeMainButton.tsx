import { Colors } from '@/constants/Colors';
import { scale } from '@/utils/utils';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface LargeMainButtonProps {
  onPress: () => void;
  iconName: React.ComponentProps<typeof FontAwesome>['name'];
  title: string;
}

const LargeMainButton = ({ onPress, iconName ,title}: LargeMainButtonProps) => {
  return (
    <TouchableOpacity
      style={styles.buttonContainer}
      onPress={onPress}
      activeOpacity={0.7}
    >
    <View style={styles.button}>
      <FontAwesome name={iconName} style={styles.buttonIcon} />
    </View>
    <Text style={styles.buttonText}>
        {title}
    </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
    buttonContainer: {
    alignItems: 'center',
  },
  button: {
    backgroundColor: Colors.dark,
    padding: scale(15),
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    color: Colors.light,
    fontSize: scale(64),
    paddingVertical: scale(40),
    paddingHorizontal: scale(96),
  },
  buttonText: {
    fontSize: scale(32),
    fontFamily:'lato-regular',
    color: Colors.black,
    textAlign: 'center',
    marginTop: scale(6),
  },
});

export default LargeMainButton;
