import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../theme';
import { Icon, PressableScale, UnreadDot } from '../ui';

type Props = { unreadCount: number; unreadMessages: boolean; onNotifications: () => void; onMessages: () => void };

/** Compact header with the app name and direct access to activity and messages. */
export function FeedHeader({ unreadCount, unreadMessages, onNotifications, onMessages }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <PressableScale onPress={onNotifications} accessibilityLabel={unreadCount ? `Activity, ${unreadCount} new` : 'Activity'} style={styles.action}>
        <Icon name="bell" size={22} />
        {unreadCount > 0 ? <UnreadDot size={8} style={styles.dot} /> : null}
      </PressableScale>
      <Text accessibilityRole="header" style={styles.title}>string</Text>
      <PressableScale onPress={onMessages} accessibilityLabel={unreadMessages ? 'Messages, unread chats' : 'Messages'} style={styles.action}>
        <Icon name="paper-plane-tilt" size={22} />
        {unreadMessages ? <UnreadDot size={8} style={styles.dot} /> : null}
      </PressableScale>
    </View>
  );
}
const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20, backgroundColor: colors.bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  title: { fontFamily: fonts.bold, fontSize: 23, letterSpacing: -1, color: colors.ink },
  action: { width: 56, height: 52, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', right: 14, top: 11 },
});
