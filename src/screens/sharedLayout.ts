import { StyleSheet } from 'react-native';

export const sharedLayout = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F3F5FF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  mainCard: {
    alignSelf: 'center',
    width: '90%',
  },
  authFormContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    marginBottom: 104,
  },
});
