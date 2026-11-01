import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ComposerRow } from '../components/feed/ComposerRow';
import { FeedHeader } from '../components/feed/FeedHeader';
import { FeedPostCard } from '../components/feed/FeedPostCard';
import { FeedSkeleton, PostSkeleton } from '../components/feed/FeedSkeleton';
import { Icon } from '../components/Icon';
import { EmptyState, ErrorState, useToast } from '../components/ui';
import { firstNameOf, type Post } from '../data/types';
import { useTabBarClearance } from '../navigation/insets';
import { useNav } from '../navigation/Navigator';
import { useScrollToTop } from '../navigation/TabBarContext';
import { useOpenProfile } from '../navigation/useOpenProfile';
import {
  useChats,
  useMe,
  useNotifications,
  usePeople,
} from '../state/SocialContext';
import { useStore } from '../state/StoreContext';
import { colors, fonts } from '../theme';
import { messageOf } from '../utils/errors';

/**
 * The Home tab (SPEC 3.04): composer row, stories rail, String Brief card
 * and the post list under a floating, translucent header. Pull to refresh,
 * load more at the end, and the "all caught up" cap once there is no more.
 */
export function HomeScreen() {
  const nav = useNav();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarClearance(38);
  const {
    posts,
    feedState,
    feedError,
    hasMore,
    refreshFeed,
    loadMore,
    isMe,
    toggleLike,
    deletePost,
  } = useStore();
  const me = useMe();
  const person = usePeople();
  const { unreadCount } = useNotifications();
  const { unreadCount: unreadChats } = useChats();
  const openAuthor = useOpenProfile();
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const listRef = useRef<FlatList<Post>>(null);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const topPad = insets.top + 60;
  const coldLoad = feedState === 'loading' && posts.length === 0;
  const coldError = feedState === 'error' && posts.length === 0;

  const scrollToTop = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);
  useScrollToTop('home', scrollToTop);

  // When one of my posts finishes sharing, bring the top of the feed (where
  // it lands) into view. A failed post just disappears.
  const sharing = useRef(new Set<string>());
  useEffect(() => {
    let shared = false;
    for (const p of posts) {
      if (p.pending && isMe(p.authorId)) {
        sharing.current.add(p.id);
      } else if (sharing.current.has(p.id)) {
        sharing.current.delete(p.id);
        shared = true;
      }
    }
    if (shared) {
      scrollToTop();
    }
  }, [posts, isMe, scrollToTop]);

  // An error while posts are already on screen is a toast, not a state.
  const lastError = useRef<string | undefined>(undefined);
  useEffect(() => {
    const current = feedState === 'error' ? feedError : undefined;
    if (current && posts.length > 0 && lastError.current !== current) {
      toast.show(current, { icon: 'warning-circle' });
    }
    lastError.current = current;
  }, [feedState, feedError, posts.length, toast]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshFeed();
    } catch (e) {
      toast.show(messageOf(e, "Couldn't refresh your feed."), {
        icon: 'warning-circle',
      });
    } finally {
      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }, [refreshFeed, toast]);

  const onEndReached = useCallback(async () => {
    if (!hasMore || loadingMore || feedState !== 'ready') {
      return;
    }
    setLoadingMore(true);
    try {
      await loadMore();
    } catch (e) {
      toast.show(messageOf(e, "Couldn't load more posts."), {
        icon: 'warning-circle',
      });
    } finally {
      if (mounted.current) {
        setLoadingMore(false);
      }
    }
  }, [feedState, hasMore, loadMore, loadingMore, toast]);

  const retry = useCallback(() => {
    refreshFeed().catch(e =>
      toast.show(messageOf(e, "Couldn't load your feed."), {
        icon: 'warning-circle',
      }),
    );
  }, [refreshFeed, toast]);

  // ---- navigation ----------------------------------------------------------
  const compose = useCallback(() => {
    if (me.disabled) {
      Alert.alert(
        'Account Disabled',
        'Your account has been disabled by an administrator. You cannot create or publish posts.',
      );
      return;
    }
    nav.push({ name: 'NewPost' }, 'modal');
  }, [me.disabled, nav]);

  const composePhoto = useCallback(() => {
    if (me.disabled) {
      Alert.alert(
        'Account Disabled',
        'Your account has been disabled by an administrator. You cannot create or publish posts.',
      );
      return;
    }
    nav.push({ name: 'NewPost', withPhoto: true }, 'modal');
  }, [me.disabled, nav]);
  const openNotifications = useCallback(
    () => nav.push({ name: 'Notifications' }),
    [nav],
  );
  const openMessages = useCallback(() => nav.push({ name: 'Messages' }), [nav]);

  // ---- post actions (id-based and stable, so memo cards skip renders) -----
  const open = useCallback(
    (postId: string) => nav.push({ name: 'Post', postId }),
    [nav],
  );
  const comment = useCallback(
    (postId: string) => nav.push({ name: 'Post', postId, focusComment: true }),
    [nav],
  );
  const like = useCallback(
    (postId: string) => {
      toggleLike(postId).catch(e =>
        toast.show(messageOf(e, "Couldn't update that like."), {
          icon: 'warning-circle',
        }),
      );
    },
    [toggleLike, toast],
  );
  const share = useCallback((postId: string) => {
    const post = posts.find(p => p.id === postId);
    if (post) {
      Share.share({ message: post.text || 'A post on String' }).catch(e =>
        toast.show(messageOf(e, "Couldn't share the post."), { icon: 'warning-circle' }),
      );
    }
  }, [posts, toast]);

  // Read through a ref so the More handler stays stable while posts change.
  const postsRef = useRef(posts);
  useEffect(() => {
    postsRef.current = posts;
  }, [posts]);
  const more = useCallback(
    (postId: string) => {
      const post = postsRef.current.find(p => p.id === postId);
      if (!post || !isMe(post.authorId)) {
        Alert.alert('Post options', 'No additional options are available for this post.');
        return;
      }
      // My own posts: author can Edit or Delete
      Alert.alert('Post Options', 'Choose an action for your post', [
        {
          text: 'Edit Post',
          onPress: () => {
            nav.push({
              name: 'NewPost',
              editPostId: post.id,
              initialText: post.text,
            });
          },
        },
        {
          text: 'Delete Post',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Delete Post?',
              'Are you sure you want to delete this post? This cannot be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => {
                    deletePost(postId).catch(e =>
                      toast.show(messageOf(e, "Couldn't delete the post."), {
                        icon: 'warning-circle',
                      }),
                    );
                  },
                },
              ],
            );
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    },
    [deletePost, isMe, nav, toast],
  );

  const renderItem = useCallback(
    ({ item }: { item: Post }) => (
      <FeedPostCard
        post={item}
        author={person(item.authorId)}
        onOpen={open}
        onComment={comment}
        onLike={like}
        onDoubleTapLike={like}
        onShare={share}
        onMore={more}
        onAuthor={openAuthor}
      />
    ),
    [person, open, comment, like, share, more, openAuthor],
  );

  const header = useMemo(
    () => (
      <>
        {me.disabled ? (
          <View style={styles.disabledNoticeBanner}>
            <Icon
              name="warning-circle"
              size={22}
              color="#DC2626"
              weight="fill"
            />
            <View style={styles.disabledNoticeContent}>
              <Text style={styles.disabledNoticeTitle}>Account Disabled</Text>
              <Text style={styles.disabledNoticeText}>
                Your account was disabled by an administrator. You can view
                posts, but creating new posts is restricted.
              </Text>
            </View>
          </View>
        ) : null}

        <ComposerRow
          firstName={firstNameOf(me.name)}
          photoUrl={me.photoUrl}
          name={me.name}
          onCompose={compose}
          onComposePhoto={composePhoto}
        />


      </>
    ),
    [
      me.name,
      me.photoUrl,
      me.disabled,
      compose,
      composePhoto,
    ],
  );

  const empty = coldLoad ? (
    <FeedSkeleton />
  ) : coldError ? (
    <View style={styles.section}>
      <ErrorState
        title="Couldn't load your feed"
        message={feedError ?? 'Check your connection and try again.'}
        onRetry={retry}
      />
    </View>
  ) : (
    <View style={styles.section}>
      <EmptyState
        icon="users"
        title="Your feed is quiet"
        body="Posts from your friends show up here."
        actionLabel="Create post"
        onAction={compose}
      />
    </View>
  );

  const footer =
    posts.length === 0 ? undefined : loadingMore ? (
      <PostSkeleton />
    ) : hasMore ? undefined : (
      <View style={styles.endCap}>
        <Text style={styles.endText}>
          You're all caught up.
        </Text>
      </View>
    );

  return (
    <View style={styles.flex}>
      <FlatList
        ref={listRef}
        data={posts}
        keyExtractor={keyOf}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.6}
        contentContainerStyle={{ paddingTop: topPad, paddingBottom: bottom }}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        initialNumToRender={4}
        windowSize={7}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.muted}
            colors={[colors.accent]}
            progressViewOffset={topPad}
          />
        }
      />
      <FeedHeader
        unreadCount={unreadCount}
        unreadMessages={unreadChats > 0}
        onNotifications={openNotifications}
        onMessages={openMessages}
      />
    </View>
  );
}

const keyOf = (p: Post) => p.id;

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  disabledNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 6,
  },
  disabledNoticeContent: {
    flex: 1,
  },
  disabledNoticeTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: '#991B1B',
    marginBottom: 2,
  },
  disabledNoticeText: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 17,
    color: '#7F1D1D',
  },
  section: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  endCap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  endText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
  },
});
