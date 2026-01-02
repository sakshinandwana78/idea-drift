import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = {
  visible: boolean;
  message: string;
};

export const Popup = ({ visible, message }: Props) => {
  if (!visible) return null;
  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  );
};

export type SuccessPopupProps = { visible: boolean; message: string };
export const SuccessPopup = ({ visible, message }: SuccessPopupProps) => (
  <Popup visible={visible} message={message} />
);

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  card: {
    backgroundColor: '#D8D8EF',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    minWidth: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});
