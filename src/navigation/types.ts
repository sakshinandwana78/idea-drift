import type { NavigatorScreenParams } from '@react-navigation/native';
export type RootStackParamList = {
  AppSplashScreen: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  AuthStack: undefined;
  CaptureMethod: undefined;
  LoginScreen: undefined;
  SignupScreen: undefined;
  ForgotPasswordScreen: undefined;
  Onboarding: undefined;
  Home: undefined;
  NewIdea: { id?: string } | undefined;
  IdeaDetail: { id: string } | undefined;
  AIResurfaceDetail: { title: string; category: string; notes: string } | undefined;
  ResurfaceIdea: { ideaText: string; ideaCategory: string };
  Favorites: undefined;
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
  Achieved: undefined;
  Favorites: undefined;
  Settings: undefined;
};
