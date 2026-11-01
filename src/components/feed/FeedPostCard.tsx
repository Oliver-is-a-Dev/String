import React, { memo, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { aspectRatioOf, postImages, type Post, type User } from '../../data/types';
import { postTime } from '../../data/time';
import { colors, fonts, type } from '../../theme';
import { fmtCount } from '../post/format';
import { ImageCarousel } from '../post/ImageCarousel';
import { Avatar, Icon, IconButton, type IconName } from '../ui';

type Props = {
  post: Post; author: User;
  onOpen: (postId: string) => void; onComment: (postId: string) => void;
  onLike: (postId: string) => void; onDoubleTapLike: (postId: string) => void;
  onShare: (postId: string) => void; onMore: (postId: string) => void;
  onAuthor: (userId: string) => void;
};

/** Compact thread with accessible profile, post and action controls. */
export const FeedPostCard = memo(function FeedPostCard({ post, author, onOpen, onComment, onLike, onDoubleTapLike, onShare, onMore, onAuthor }: Props) {
  const { id, likedByMe, authorId } = post;
  const images = postImages(post);
  const pending = !!post.pending;
  const open = useCallback(() => onOpen(id), [onOpen, id]);
  const comment = useCallback(() => onComment(id), [onComment, id]);
  const like = useCallback(() => onLike(id), [onLike, id]);
  const share = useCallback(() => onShare(id), [onShare, id]);
  const more = useCallback(() => onMore(id), [onMore, id]);
  const profile = useCallback(() => onAuthor(authorId), [onAuthor, authorId]);
  const doubleTap = useCallback(() => { if (!likedByMe) onDoubleTapLike(id); }, [onDoubleTapLike, id, likedByMe]);
  return (
    <View style={[styles.article, pending && styles.pending]} accessibilityState={{ busy: pending }}>
      <Pressable onPress={profile} accessibilityRole="button" accessibilityLabel={`View ${author.name}'s profile`} style={styles.avatar}>
        <Avatar uri={author.photoUrl} name={author.name} size={40} />
      </Pressable>
      <View style={styles.content}>
        <View style={styles.header}>
          <Pressable onPress={profile} accessibilityRole="button" style={styles.name}>
            <Text style={type.name} numberOfLines={1}>{author.name}</Text>
          </Pressable>
          <Text style={type.meta}>{postTime(post.createdAt)}</Text>
          <IconButton icon="dots-three" iconSize={20} color={colors.muted} size={40} disabled={pending} accessibilityLabel="More options" onPress={more} />
        </View>
        {post.text ? <Pressable onPress={open} disabled={pending} accessibilityRole="button" accessibilityHint="Opens the post"><Text style={type.body}>{post.text}</Text></Pressable> : null}
        {images.length > 0 ? <ImageCarousel compact images={images} aspectRatio={aspectRatioOf(post.aspect)} onDoubleTap={doubleTap} showCount ownerName={author.name} style={styles.images} /> : null}
        <View style={styles.actions}>
          <Action icon="heart" label={likedByMe ? 'Unlike' : 'Like'} selected={likedByMe} disabled={pending} onPress={like} />
          <Action icon="chat-circle" label="Reply" disabled={pending} onPress={comment} />
          <Action icon="paper-plane-tilt" label="Share" disabled={pending} onPress={share} />
        </View>
        <Pressable onPress={open} disabled={pending} accessibilityRole="button" accessibilityLabel={`${post.commentCount} replies, ${post.likeCount} likes`} style={styles.counts}>
          <Text style={styles.countText}>{fmtCount(post.commentCount)} replies · {fmtCount(post.likeCount)} likes</Text>
        </Pressable>
      </View>
    </View>
  );
});

function Action({ icon, label, selected, disabled, onPress }: { icon: IconName; label: string; selected?: boolean; disabled: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected, disabled }} style={styles.action}><Icon name={icon} size={23} weight={selected ? 'fill' : 'regular'} color={selected ? '#E5484D' : colors.ink} /></Pressable>;
}
const styles = StyleSheet.create({
  article: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, backgroundColor: colors.bg },
  pending: { opacity: 0.6 }, avatar: { paddingTop: 1 }, content: { flex: 1, minWidth: 0 },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 40, marginTop: -6 }, name: { flex: 1, paddingVertical: 8 },
  images: { marginTop: 10, borderRadius: 12, overflow: 'hidden' },
  actions: { flexDirection: 'row', marginLeft: -10, marginTop: 3 }, action: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  counts: { alignSelf: 'flex-start', paddingVertical: 4 }, countText: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
});
