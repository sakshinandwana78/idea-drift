

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Animated,
  Text,
  StatusBar,
  FlatList,
  TouchableOpacity,
  TextInput,
  ImageBackground,
  Image,
  Platform,
  Dimensions,
  ActivityIndicator,
  Share,
  Alert,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Feather, FontAwesome, Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import { RootStackParamList, MainTabParamList } from '../navigation/types';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SuccessPopup } from '../components/Popup';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../auth/AuthContext';
import { API_ENDPOINTS } from '../../constants/apiConfig';
import { listenUserIdeas, type Idea, setFavorite, deleteIdea as deleteIdeaSvc } from '../services/ideasService';
 

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const DashboardScreen = ({ navigation, route }: Props) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [searchText, setSearchText] = useState<string>('');
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
  const [loginSuccessVisible, setLoginSuccessVisible] = useState<boolean>(false);
  const loginTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { user } = useAuth();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [pressed, setPressed] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const favoritesCount = useMemo(() => ideas.filter(i => Boolean(i.isFavorite ?? i.favorite)).length, [ideas]);

  useEffect(() => {
    const show = (route?.params as any)?.showLoginPopup;
    if (show) {
      setLoginSuccessVisible(true);
      loginTimerRef.current = setTimeout(() => {
        setLoginSuccessVisible(false);
        navigation.setParams({ showLoginPopup: undefined } as any);
        loginTimerRef.current = null;
      }, 2000);
    }
    return () => {
      if (loginTimerRef.current) {
        clearTimeout(loginTimerRef.current);
        loginTimerRef.current = null;
      }
    };
  }, [route?.params, navigation]);

  const formatRelativeTime = (ms: number) => {
    const diff = Date.now() - ms;
    const s = Math.floor(diff / 1000);
    if (s < 60) return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
  };

  useEffect(() => {
    if (!user?.uid) return;
    setIsLoading(true);
    const unsub = listenUserIdeas(user.uid, (items) => {
      setIdeas(items);
      setIsLoading(false);
    });
    return () => {
      unsub && unsub();
    };
  }, [user?.uid]);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 1200, useNativeDriver: true }),
      ])
    ).start();
  }, [pulseAnim]);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, [fadeAnim]);

  const fourCardsBottom = useMemo(() => {
    const h = Dimensions.get('window').height;
    const t = Platform.OS === 'android' ? 389 : 399;
    const b = Math.max(0, Math.round(h - t - 88 * 4));
    return b;
  }, []);

  const filteredIdeas = useMemo(() => {
    const needle = searchText.toLowerCase().trim();
    return ideas.filter((i) => {
      const fav = Boolean(i.isFavorite ?? i.favorite);
      if (favoritesOnly && !fav) return false;
      if (!needle) return true;
      const title = (i.title || '').toLowerCase();
      const desc = (i.description || i.text || '').toLowerCase();
      return title.includes(needle) || desc.includes(needle);
    });
  }, [ideas, searchText, favoritesOnly]);

  const sortedIdeas = useMemo(() => {
    return [...filteredIdeas].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [filteredIdeas]);
  const ideasToday = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    const start = d.getTime();
    const end = start + 24 * 60 * 60 * 1000;
    return ideas.filter(i => i.createdAt >= start && i.createdAt < end);
  }, [ideas]);

  const streakDays = useMemo(() => {
    const set = new Set<string>();
    ideas.forEach(i => {
      const d = new Date(i.createdAt);
      d.setHours(0, 0, 0, 0);
      set.add(d.toISOString());
    });
    let streak = 0;
    let cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    while (set.has(cursor.toISOString())) {
      streak += 1;
      cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
    }
    return streak;
  }, [ideas]);

  const firstName = useMemo(() => String(user?.displayName || '').split(' ')[0] || 'User', [user?.displayName]);
  const dateLabel = useMemo(() => {
    const d = new Date();
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric' });
  }, []);
  // restore original date style only
  useEffect(() => {
    if (!user?.uid) return;
    const poll = async () => {
      try {
        const token = await user.getIdToken?.();
        const res = await fetch(API_ENDPOINTS.PUSH_POLL, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await res.json();
        if (Array.isArray(data?.items) && data.items.length > 0) {
          setUnreadCount(data.items.length);
        }
      } catch {}
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => clearInterval(id);
  }, [user?.uid]);

  const toggleFavorite = async (ideaId: string) => {
    if (!user?.uid) return;
    const idea = ideas.find(i => i.id === ideaId);
    const isFav = Boolean(idea?.isFavorite ?? idea?.favorite);
    await setFavorite(user.uid, ideaId, !isFav);
  };

  const shareIdea = async (idea: Idea) => {
    const title = idea.title?.trim() || idea.text?.trim() || 'Untitled';
    const description = (idea.description || idea.text || '').trim();
    await Share.share({
      message: `${title}\n\n${description}\n\nGenerated by IdeaSpark ✨`,
    });
  };

  const renderIdeaCard = ({ item, index }: { item: Idea; index: number }) => {
    const title = item.title?.trim() || item.text?.trim() || 'Untitled';
    const created = formatRelativeTime(item.createdAt);
    const fav = Boolean(item.isFavorite ?? item.favorite);
    const darkerPastels = ['#E8F0FE', '#FFE8E8', '#E0F7FA', '#E8F5E8', '#FCE4EC'];
    const bgColor = darkerPastels[index % darkerPastels.length];

    return (
      <TouchableOpacity
        style={[styles.ideaCard, styles.cardGradient, { backgroundColor: bgColor }]}
        onPress={() => navigation.navigate('IdeaDetail' as any, { id: item.id })}
        activeOpacity={0.9}
      >
        <View style={styles.iconsRight}>
          <TouchableOpacity
            style={styles.actionIcon}
            onPress={(e) => {
              e.stopPropagation();
              toggleFavorite(item.id);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={fav ? 'star' : 'star-outline'}
              size={18}
              color={fav ? '#FFD700' : '#666'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionIcon}
            onPress={(e) => {
              e.stopPropagation();
              shareIdea(item);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="share-outline" size={18} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionIcon}
            onPress={(e) => {
              e.stopPropagation();
              if (!user?.uid) return;
              Alert.alert('Delete Idea', 'Are you sure you want to delete this idea?', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: async () => {
                    await deleteIdeaSvc(user.uid, item.id);
                  },
                },
              ]);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="trash-outline" size={18} color="#FF4444" />
          </TouchableOpacity>
        </View>
        <Text style={styles.tinyTitle} numberOfLines={1}>{title}</Text>
        <Text style={styles.tinySubtitle} numberOfLines={1}>
          {(item.description || item.text || '').trim()}
        </Text>
        <Text style={styles.tinyTime}>{created}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={[]} style={styles.container}>
      <StatusBar backgroundColor="transparent" barStyle="dark-content" translucent />
      
      {/* Background Image */}
      <ImageBackground
        source={require('../../assets/homeeebgggg (20).png')}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        {/* Header Section - Hello User + Right Elements */}
        <View style={styles.headerContainer}>
          <View>
            <Text style={styles.headerTitle}>HELLO, {firstName}</Text>
            <Text style={styles.headerSubtitle}>Tap + to capture new idea</Text>
          </View>
          
          <View style={styles.rightHeader}>
            <View style={styles.dateRow}>
              <Feather name="calendar" size={14} color="rgba(255,255,255,0.9)" />
              <Text style={styles.dateText}>{dateLabel}</Text>
            </View>
            <TouchableOpacity
              style={[styles.bellContainer, styles.yellow3DBell]}
              onPress={() => { const c = unreadCount || 0; Alert.alert('Notifications', `You have ${c} new resurfaced ideas!`); if (c > 0) setUnreadCount(0); }}
              activeOpacity={0.9}
            >
              <Ionicons name="notifications-outline" size={26} color="#FFD700" />
              {unreadCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : String(unreadCount)}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
        </View>

        <Animated.View style={styles.floatingPlusButton}>
          <Animated.View
            style={{
              transform: [
                {
                  scale: pulseAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.06],
                  }),
                },
              ],
            }}
          >
            <TouchableOpacity
              style={[styles.plusButton, pressed && styles.pressedAnim]}
              onPressIn={() => setPressed(true)}
              onPressOut={() => setPressed(false)}
              onPress={() => navigation.navigate('NewIdea' as any)}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#FF4444', '#FF6666', '#FF8888']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.plusButtonGradient}
              >
                <Ionicons name="add" size={32} color="#FFFFFF" style={{ fontWeight: '900' }} />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>

        {/* Compact Search Bar - Right below + button */}
        <View style={styles.searchContainer}>
          <Feather name="search" size={18} color="#64748B" />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search your captured ideas..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
          {searchText ? (
            <TouchableOpacity onPress={() => setSearchText('')} style={styles.clearBtn}>
              <Feather name="x" size={16} color="#64748B" />
            </TouchableOpacity>
          ) : null}
        </View>

        <Image
          source={require('../../assets/Untitled design (5).png')}
          style={styles.illustration}
        />
        {/* <Text style={styles.illustrationText}>
          catch every wandering thought before it quietly disappears
        </Text> */}

        <View style={styles.recentLabelWrap}>
          <Text style={styles.recentLabel}>Recent Ideas</Text>
        </View>
        

        {!user?.uid ? (
          <View
            style={{
              position: 'absolute',
              top: Platform.OS === 'android' ? 435 : 445,
              left: 0,
              right: 0,
              bottom: 100,
              zIndex: 10,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={styles.emptyText}>Login to view ideas.</Text>
          </View>
        ) : isLoading ? (
          <View
            style={{
              position: 'absolute',
              top: Platform.OS === 'android' ? 435 : 445,
              left: 0,
              right: 0,
              bottom: 100,
              zIndex: 10,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ActivityIndicator size="large" color="#544CD8" />
          </View>
        ) : (
          <View
            style={{
              position: 'absolute',
              top: Platform.OS === 'android' ? 389 : 399,
              left: 0,
              right: 0,
              bottom: 90,
              zIndex: 10,
            }}
          >
            <View style={styles.masterContainer}>
              {searchText.trim().length && filteredIdeas.length === 0 ? (
                <View style={styles.emptyContentStyle}>
                  <Image
                    source={require('../../assets/curiosity search-cuate.png')}
                    style={styles.emptyIllustrationSmall}
                  />
                  <Text style={styles.searchEmptyText}>Sorry, no result found</Text>
                </View>
              ) : ideas.length === 0 ? (
                <View style={styles.emptyContentStyle}>
                  <Image
                    source={require('../../assets/curiosity search-cuate.png')}
                    style={styles.emptyIllustrationPerfect}
                  />
                  <View style={{ alignItems: 'center', marginTop:0 }}>
                    <Text style={styles.emptyLightTitle}>No ideas yet !</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                      {/* <Ionicons name="moon-outline" size={20} color="#8A8A8A" />
                      <Text style={styles.emptyDoNotDisturb}>Do Not Disturb</Text> */}
                    </View>
                  </View>
                </View>
              ) : (
                <FlatList
                  style={{ flex: 1, alignSelf: 'stretch' }}
                  data={sortedIdeas}
                  renderItem={renderIdeaCard}
                  keyExtractor={(item, index) => `idea-${item.id || index}`}
                  showsVerticalScrollIndicator={false}
                  scrollEnabled={true}
                  contentContainerStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 40, minHeight: '100%', flexGrow: 1 }}
                  removeClippedSubviews={false}
                  maxToRenderPerBatch={4}
                  initialNumToRender={4}
                  windowSize={12}
                  getItemLayout={(data, index) => ({
                    length: 88,
                    offset: 88 * index,
                    index,
                  })}
                />
              )}
            </View>
          </View>
        )}
      </ImageBackground>
      <SuccessPopup visible={loginSuccessVisible} message="Logged in successfully." />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  masterContainer: {
    flex: 1,
    marginHorizontal: 14,
    marginVertical: 16,
    paddingHorizontal: 20,
    paddingVertical: 28,
    borderRadius: 30,
    marginBottom:90,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    alignItems: 'stretch',
    justifyContent: 'flex-start',
  },
  emptyContentStyle: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 0,
  },
  emptyIllustrationSmall: {
    width: 200,
    height: 200,
    resizeMode: 'contain',
  },
  backgroundImage: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 40,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 22,
    letterSpacing: 0.2,
  },
  rightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    color: 'rgba(255,255,255,0.95)',
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 6,
  },
  modernDate: {
    alignSelf: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: 'rgba(216,191,216,0.20)',
    borderRadius: 20,
  },
  timeTextGlass: {
    color: 'rgba(255,255,255,0.95)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  bellContainer: {
    marginLeft: 12,
    padding: 4,
  },
  yellow3DBell: {
    padding: 6,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    borderRadius: 20,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  badge: {
    position: 'absolute',
    right: -6,
    top: -6,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  floatingPlusButton: {
    position: 'absolute',
    bottom: 113,
    left: Dimensions.get('window').width / 2 - 30,
    zIndex: 2000,
  },
  plusButtonGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plusButton: {
    shadowColor: '#FF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  plusHalo: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(30,58,138,0.16)',
    top: -10,
    left: -10,
  },
  plusText: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '300',
  },
  pressedAnim: {
    transform: [{ scale: 0.92 }],
  },
  recentLabelWrap: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 365 : 375,
    left: 20,
    right: 20,
    zIndex: 10,
  },
  recentLabel: {
    fontSize: 20,
    marginTop:8,
    fontFamily: 'Poppins-Regular',
    fontWeight: '700',
    color: '#1A1A1A',
    letterSpacing: 0.5,
    textAlign: 'left',
  },
  searchContainer: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 145 : 145,
    left: 32,
    right: 32,
    height: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.4)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    color: '#1E293B',
    fontSize: 16,
    lineHeight: 20,
    paddingVertical: 12,
    height: 48,
    textAlignVertical: 'center',
    fontWeight: '600',
  },
  clearBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    marginRight: 8,
  },
  mainContent: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    paddingTop: Platform.OS === 'android' ? 217 : 227,
    paddingLeft: Platform.OS === 'android' ? 8 : 12,
    paddingRight: 20,
    marginTop: 0,
  },
  cardsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingTop: 20,
    paddingBottom: 240,
    overflow: 'visible',
  },
  ideaCard: {
    alignSelf: 'center',
    height: 69,
    marginBottom: 8,
    marginHorizontal: 0,
    width: '99%',
  },
  cardGradient: {
    flex: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  timeText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 16,
  },
  imageBox: {
    marginTop: 18,
    width: '100%',
    height: 85,
    borderRadius: 20,
    overflow: 'hidden',
  },
  tinyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
    marginTop: 2,
    marginBottom: 0,
  },
  tinySubtitle: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 0,
  },
  tinyTime: {
    fontSize: 11,
    color: '#999999',
    alignSelf: 'flex-end',
    marginTop: 1,
  },
  iconsRight: {
    flexDirection: 'row',
    position: 'absolute',
    top: 12,
    right: 12,
    gap: 8,
    zIndex: 10,
  },
  actionIcon: {
    width: 25,
    height: 25,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.9)',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: 'rgba(30,41,59,0.75)',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 24,
  },
  emptyStateOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyIllustration: {
    width: 240,
    height: 240,
    marginBottom: 32,
    resizeMode: 'contain',
  },
  emptyIllustrationDown: {
    width: 240,
    height: 240,
    marginTop: 60,
    marginBottom: 0,
    resizeMode: 'contain',
  },
  emptyIllustrationPerfect: {
    width: 220,
    height: 180,
    marginTop: 20,
    
    resizeMode: 'contain',
  },
  emptyLightTitle: {
      fontSize: 14, fontWeight: '500', color: '#6B7280',marginBottom:20, textAlign: 'center', lineHeight: 24, maxWidth: 280 
  },
  emptyDoNotDisturb: {
    fontSize: 14,
    color: '#8A8A8A',
    marginLeft: 8,
    letterSpacing: 0.3,
    fontFamily: 'Poppins-Regular',
  },
  emptyTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: '#666666',
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyHint: {
    fontSize: 14,
    fontWeight: '500',
    color: '#888888',
    textAlign: 'center',
  },
  searchEmptyText: {
    fontSize: 17,
    letterSpacing: 0.5,
    color: '#8A8A8A',
    textAlign: 'center',
    lineHeight: 26,
    marginTop:20,
    marginBottom: 60,
    fontFamily: 'Poppins-Regular',
  },
  emptyCtaButton: {
    backgroundColor: '#3d60d5',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 25,
    elevation: 8,
    marginTop: 12,
  },
  emptyCtaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  illustration: {
    position: 'absolute',
    top: 223,
    right: 32,
    width: 180,
    height: 126,
  },
  illustrationText: {
    position: 'absolute',
    top: 245,
    left: 32,
    maxWidth: 220,
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.98)',
    lineHeight: 22,
  },
});
