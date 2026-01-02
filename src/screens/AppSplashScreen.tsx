import React, { useEffect } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AppSplashScreen'>;

export const AppSplashScreen = ({ navigation }: Props) => {
  useEffect(() => {
    const timer = setTimeout(() => {}, 6000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/Black And Beige  Minimalist Aesthetic Modern Simple Typography Salt Logo (1080 x 1920 px) (1).png')}
        style={styles.image}
        resizeMode="cover"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
