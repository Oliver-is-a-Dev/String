import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  collection,
  getFirestore,
  limit,
  onSnapshot,
  query,
  where,
} from '@react-native-firebase/firestore';
import { useNav } from '../navigation/Navigator';
import { colors, fonts } from '../theme';
import { DEMO_MODE } from '../config';
import { seedPosts, users } from '../data/mock';

type PublicPost = {
  id: string;
  text: string;
  authorName: string;
  imageUrl?: string;
};

/** Guests never mount authenticated stores or receive write-capable controls. */
export function GuestScreen() {
  const nav = useNav();
  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [pageSize, setPageSize] = useState(100);
  useEffect(() => {
    if (DEMO_MODE) {
      setPosts(
        seedPosts
          .filter(p => p.audience === 'public')
          .map(p => ({
            ...p,
            authorName: users[p.authorId]?.name || 'String user',
          })),
      );
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    return onSnapshot(
      query(
        collection(getFirestore(), 'posts'),
        where('audience', '==', 'public'),
        limit(pageSize),
      ),
      snapshot => {
        setPosts(
          snapshot.docs.map(d => {
            const p = d.data();
            return {
              id: d.id,
              text: typeof p.text === 'string' ? p.text : '',
              authorName:
                typeof p.authorName === 'string' ? p.authorName : 'String user',
              imageUrl: typeof p.imageUrl === 'string' ? p.imageUrl : undefined,
            };
          }),
        );
        setLoading(false);
      },
      () => {
        setError(
          'Public posts could not be loaded. Check your connection and try again.',
        );
        setLoading(false);
      },
    );
  }, [retry, pageSize]);
  const requireAccount = () =>
    Alert.alert(
      'Join String',
      'Create an account or sign in to interact. You can keep browsing and searching as a guest.',
      [
        { text: 'Keep browsing', style: 'cancel' },
        { text: 'Sign in', onPress: () => nav.push({ name: 'SignIn' }) },
        { text: 'Create account', onPress: () => nav.push({ name: 'SignUp' }) },
      ],
    );
  const filtered = posts.filter(p =>
    `${p.text} ${p.authorName}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.title}>String</Text>
        <Pressable accessibilityRole="button" onPress={requireAccount}>
          <Text style={styles.link}>Sign in / Join</Text>
        </Pressable>
      </View>
      <Text style={styles.notice}>
        Guest browsing · Public posts only{DEMO_MODE ? ' · Demo data' : ''}
      </Text>
      <TextInput
        accessibilityLabel="Search public posts"
        placeholder="Search loaded posts and authors"
        value={search}
        onChangeText={setSearch}
        style={styles.search}
      />
      <FlatList
        data={filtered}
        refreshing={loading}
        onRefresh={() => setRetry(x => x + 1)}
        ListFooterComponent={
          !DEMO_MODE && posts.length === pageSize ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setPageSize(n => n + 100)}
            >
              <Text style={styles.link}>Load more public posts</Text>
            </Pressable>
          ) : undefined
        }
        keyExtractor={p => p.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.notice}>
            {loading
              ? 'Loading public posts…'
              : error ||
                (search ? 'No matching posts.' : 'No public posts yet.')}
          </Text>
        }
        ListHeaderComponent={
          error ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setRetry(x => x + 1)}
            >
              <Text style={styles.link}>Try again</Text>
            </Pressable>
          ) : undefined
        }
        renderItem={({ item }) => (
          <View style={styles.post}>
            <Text style={styles.author}>{item.authorName}</Text>
            <Text style={styles.body}>{item.text}</Text>
            {item.imageUrl ? (
              <Image
                accessibilityLabel="Post image"
                source={{ uri: item.imageUrl }}
                style={styles.image}
              />
            ) : null}
            <View style={styles.actions}>
              {['Like', 'Comment', 'Share', 'Follow'].map(label => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  accessibilityLabel={`${label} — sign in required`}
                  onPress={requireAccount}
                  style={styles.action}
                >
                  <Text style={styles.link}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      />
      <View style={styles.actions}>
        {['Create post', 'Messages', 'AI', 'Profile'].map(label => (
          <Pressable
            key={label}
            accessibilityRole="button"
            onPress={requireAccount}
            style={styles.action}
          >
            <Text style={styles.link}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink },
  notice: { marginHorizontal: 20, marginBottom: 12, color: colors.sub },
  search: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: colors.fill,
    padding: 14,
    color: colors.ink,
  },
  list: { paddingBottom: 24 },
  post: { padding: 20, borderBottomWidth: 1, borderBottomColor: colors.line },
  author: { fontFamily: fonts.bold, color: colors.ink, marginBottom: 8 },
  body: { fontSize: 16, lineHeight: 24, color: colors.ink },
  image: { width: '100%', height: 240, borderRadius: 12, marginTop: 12 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
  },
  action: { minHeight: 48, justifyContent: 'center', padding: 8 },
  link: { color: colors.ink, fontFamily: fonts.semibold },
});
