import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import type { TabKey } from '../navigation/TabBarContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

type Props = {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  onCreate: () => void;
  avatarUri?: string;
  avatarName?: string;
};

type Item = { key: TabKey; label: string; icon: IconName };
const ITEMS: Item[] = [
  { key: 'home', label: 'Home', icon: 'house' },
  { key: 'search', label: 'Search', icon: 'magnifying-glass' },
  { key: 'explore', label: 'AI assistant', icon: 'sparkle' },
  { key: 'activity', label: 'Activity', icon: 'heart' },
  { key: 'profile', label: 'Profile', icon: 'user' },
];

/** Navigation keeps String's existing screens while presenting a compact social layout. */
export function FloatingTabBar({ active, onChange, onCreate }: Props) {
  const insets = useSafeAreaInsets();
  const item = (entry: Item) => {
    const selected = entry.key === active;
    return (
      <Pressable
        key={entry.key}
        accessibilityRole="tab"
        accessibilityLabel={entry.label}
        accessibilityState={{ selected }}
        onPress={() => onChange(entry.key)}
        style={styles.item}
      >
        <Icon name={entry.icon} size={26} weight={selected ? 'fill' : 'regular'} color={selected ? colors.ink : colors.muted} />
      </Pressable>
    );
  };
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]} accessibilityRole="tablist">
      {ITEMS.slice(0, 2).map(item)}
      <Pressable accessibilityRole="button" accessibilityLabel="Create post" onPress={onCreate} style={styles.item}>
        <Icon name="note-pencil" size={27} color={colors.ink} />
      </Pressable>
      {ITEMS.slice(2).map(item)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg, borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth },
  item: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
});
