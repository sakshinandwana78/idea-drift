import type { NavigatorScreenParams } from '@react-navigation/native';
export type RootStackParamList = {
  AppSplashScreen: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  AuthStack: undefined;
  CaptureMethod: undefined;
  LoginScreen: undefined;
  SignupScreen: undefined;
  ForgotPasswordScreen: undefined;
};

export type AuthStackParamList = {
  LoginScreen: undefined;
  SignupScreen: undefined;
  ForgotPasswordScreen: undefined;
};

export type IdeasStackParamList = {
  IdeasTabs: undefined;
  NoteIdea: undefined;
  RecordIdea: undefined;
  SavedNotes: undefined;
  SavedRecordings: undefined;
  IdeaDetail: { id: string } | undefined;
};

export type MainTabParamList = {
  Home: { showLoginPopup?: boolean } | undefined;
  Ideas: NavigatorScreenParams<IdeasStackParamList> | undefined;
  Settings: undefined;
};
