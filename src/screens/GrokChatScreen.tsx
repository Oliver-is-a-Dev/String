import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, PhosphorName } from '../components/Icon';
import { useKeyboard } from '../components/useKeyboard';
import { useTabBarClearance } from '../navigation/insets';
import { useNav } from '../navigation/Navigator';
import { useStore } from '../state/StoreContext';
import {
  askGrok,
  type GrokChatMessage,
} from '../services/ai';
import { askTheFeed } from '../services/feedChat';
import { colors, fonts } from '../theme';

const FEED_SUGGESTIONS: Array<{ text: string; icon: PhosphorName; isImage: boolean }> = [
  { text: "What did people post today?", icon: 'clipboard-text', isImage: false },
  { text: 'Summarize recent community topics', icon: 'sparkle', isImage: false },
  { text: 'Did anyone post about travel or trails?', icon: 'compass', isImage: false },
  {
    text: 'What topics are people discussing?',
    icon: 'lock',
    isImage: false,
  },
];

const GROK_SUGGESTIONS: Array<{ text: string; icon: PhosphorName; isImage: boolean }> = [
  { text: 'Explain how a feed works', icon: 'sparkle', isImage: false },
  { text: 'Tell me something wildly interesting', icon: 'chat-circle-dots', isImage: false },
  { text: 'Explain quantum computing in simple terms', icon: 'question', isImage: false },
];

export function GrokChatScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance(12);
  const keyboard = useKeyboard();
  const nav = useNav();
  const { posts } = useStore();
  const listRef = useRef<FlatList>(null);
  const lastCallTime = useRef(0);

  const [mode, setMode] = useState<'feed' | 'fun' | 'think'>('feed');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState<GrokChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        "Welcome to Ask the Feed! 🤖\n\nI answer questions about the community's posts. Answers may cite posts such as [P1], which you can tap to view.\n\nSwitch to Chat for general questions. AI can make mistakes.",
      createdAt: Date.now(),
    },
  ]);

  // When keyboard opens or new messages arrive, scroll to latest
  useEffect(() => {
    const t = setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 80);
    return () => clearTimeout(t);
  }, [keyboard.visible, messages.length, loading]);

  const streamReply = async (
    fullAnswer: string,
    postMap?: Record<string, string>,
  ) => {
    const aiMsgId = `a-${Date.now()}`;
    const words = fullAnswer.split(' ');
    let current = '';

    setMessages(prev => [
      ...prev,
      {
        id: aiMsgId,
        role: 'assistant',
        content: '',
        postMap,
        createdAt: Date.now(),
      },
    ]);

    for (let i = 0; i < words.length; i++) {
      current += (i === 0 ? '' : ' ') + words[i];
      setMessages(prev =>
        prev.map(m => (m.id === aiMsgId ? { ...m, content: current } : m)),
      );
      await new Promise<void>(resolve => setTimeout(resolve, 22));
    }
  };

  const send = useCallback(
    async (textOverride?: string) => {
      const q = (textOverride || input).trim();
      if (!q || loading) {
        return;
      }

      setInput('');

      const userMsg: GrokChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: q,
        createdAt: Date.now(),
      };

      const updatedHistory = [...messages, userMsg];
      setMessages(updatedHistory);
      setLoading(true);

      // Rate limit cooldown check (2.5 seconds)
      const now = Date.now();
      if (now - lastCallTime.current < 2500) {
        const warningMsg: GrokChatMessage = {
          id: `cd-${Date.now()}`,
          role: 'assistant',
          content:
            'String AI is cooling down. Please wait 2 seconds before asking again.',
          createdAt: Date.now(),
        };
        setMessages(prev => [...prev, warningMsg]);
        setLoading(false);
        return;
      }
      lastCallTime.current = now;

      // Ask the Feed (grounded on community posts)
      if (mode === 'feed') {
        try {
          const historyForLLM = updatedHistory
            .filter(m => m.id !== 'welcome')
            .map(m => ({
              role: m.role,
              content: m.content,
            }));

          const { answer, postMap } = await askTheFeed(q, posts, historyForLLM);
          await streamReply(answer, postMap);
        } catch (err: any) {
          const errorMsg: GrokChatMessage = {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content:
              err.message ||
              'String AI is resting or rate limit reached. Please try again in a moment.',
            createdAt: Date.now(),
          };
          setMessages(prev => [...prev, errorMsg]);
        } finally {
          setLoading(false);
        }
        return;
      }

      // General AI chat
      try {
        const historyForLLM = updatedHistory
          .filter(m => m.id !== 'welcome')
          .map(m => ({
            role: m.role,
            content: m.content,
          }));

        const answer = await askGrok(
          historyForLLM,
          mode === 'think' ? 'think' : 'fun',
        );
        await streamReply(answer);
      } catch {
        const errorMsg: GrokChatMessage = {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'Could not reach the AI service. Check setup and try again.',
          createdAt: Date.now(),
        };
        setMessages(prev => [...prev, errorMsg]);
      } finally {
        setLoading(false);
      }
    },
    [input, loading, messages, mode, posts],
  );

  const resetChat = () => {
    setMessages([
      {
        id: `w-${Date.now()}`,
        role: 'assistant',
        content:
          mode === 'feed'
            ? "Ask the Feed reset! 🤖\nWhat questions do you have about the community's posts? (I will cite posts like [P1] for you to open!)"
            : 'Chat reset. What would you like to ask?',
        createdAt: Date.now(),
      },
    ]);
  };

  const renderMessageContent = (item: GrokChatMessage) => {
    if (!item.content && item.role === 'assistant') {
      return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={[styles.messageText, styles.textAssistant]}>
            Streaming reply...
          </Text>
        </View>
      );
    }

    if (!item.postMap || !item.content.includes('[P')) {
      return (
        <Text
          style={[
            styles.messageText,
            item.role === 'user' ? styles.textUser : styles.textAssistant,
          ]}
          selectable
        >
          {item.content}
        </Text>
      );
    }

    const parts = item.content.split(/(\[P\d+\])/g);
    return (
      <Text
        style={[
          styles.messageText,
          item.role === 'user' ? styles.textUser : styles.textAssistant,
        ]}
        selectable
      >
        {parts.map((part, idx) => {
          const match = part.match(/^\[(P\d+)\]$/);
          if (match) {
            const tag = match[1];
            const postId = item.postMap?.[tag];
            if (postId) {
              return (
                <Text
                  key={idx}
                  onPress={() => nav.push({ name: 'Post', postId })}
                  style={styles.citationBadgeText}
                >
                  {' '}[{tag} ↗]{' '}
                </Text>
              );
            }
          }
          return <Text key={idx}>{part}</Text>;
        })}
      </Text>
    );
  };

  const inputBottom = keyboard.visible ? keyboard.height + 8 : clearance + 10;
  const listPaddingBottom =
    (keyboard.visible ? keyboard.height : clearance) + 85;

  const currentSuggestions =
    mode === 'feed' ? FEED_SUGGESTIONS : GROK_SUGGESTIONS;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.grokBadge,
              mode === 'feed' && { backgroundColor: '#4F46E5' },
            ]}
          >
            <Text style={styles.grokBadgeText}>
              {mode === 'feed' ? '🤖' : '⚡'}
            </Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>
              {mode === 'feed'
                ? 'Ask the Feed'
                : mode === 'think'
                ? 'String Think'
                : 'String AI'}
            </Text>
            <Text style={styles.headerSub}>
              {mode === 'feed'
                ? 'Grounded on posts • Cites [P1]'
                : 'AI answers can contain mistakes'}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {/* Mode Switcher */}
          <View style={styles.modePill}>
            <TouchableOpacity
              style={[styles.modeBtn, mode === 'feed' && styles.modeBtnActive]}
              onPress={() => setMode('feed')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.modeText,
                  mode === 'feed' && styles.modeTextActive,
                ]}
              >
                Feed
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeBtn, mode === 'fun' && styles.modeBtnActive]}
              onPress={() => setMode('fun')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.modeText,
                  mode === 'fun' && styles.modeTextActive,
                ]}
              >
                Chat
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeBtn, mode === 'think' && styles.modeBtnActive]}
              onPress={() => setMode('think')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.modeText,
                  mode === 'think' && styles.modeTextActive,
                ]}
              >
                Think
              </Text>
            </TouchableOpacity>
          </View>

          {/* Reset button */}
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={resetChat}
            activeOpacity={0.7}
          >
            <Icon name="arrow-clockwise" size={19} color={colors.ink} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Messages Stream */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={item => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: listPaddingBottom },
        ]}
        onContentSizeChange={() =>
          listRef.current?.scrollToEnd({ animated: true })
        }
        ListHeaderComponent={
          messages.length <= 2 ? (
            <View style={styles.suggestionHeaderBox}>
              <Text style={styles.suggestionTitle}>
                {mode === 'feed'
                  ? 'COMMUNITY FEED QUESTIONS'
                  : 'POPULAR TOPICS & PROMPTS'}
              </Text>
              <View style={styles.suggestionGrid}>
                {currentSuggestions.map(item => (
                  <TouchableOpacity
                    key={item.text}
                    style={[
                      styles.suggestionChip,
                      item.isImage && styles.suggestionChipImage,
                    ]}
                    activeOpacity={0.7}
                    onPress={() => send(item.text)}
                  >
                    <Icon
                      name={item.icon as any}
                      size={14}
                      color={
                        item.isImage
                          ? '#8B5CF6'
                          : mode === 'feed'
                          ? '#4F46E5'
                          : colors.accent
                      }
                      weight="fill"
                    />
                    <Text
                      style={[
                        styles.suggestionText,
                        item.isImage && styles.suggestionTextImage,
                      ]}
                    >
                      {item.text}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : undefined
        }
        ListFooterComponent={
          loading ? (
            <View style={styles.thinkingContainer}>
              <View style={styles.avatarMini}>
                <Text style={styles.avatarMiniText}>⚡</Text>
              </View>
              <View style={styles.thinkingBubble}>
                <ActivityIndicator size="small" color={colors.accent} />
                <Text style={styles.thinkingText}>
                  Thinking...
                </Text>
              </View>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const isUser = item.role === 'user';
          return (
            <View
              style={[
                styles.messageRow,
                isUser ? styles.rowUser : styles.rowAssistant,
              ]}
            >
              {!isUser && (
                <View style={styles.avatarMini}>
                  <Text style={styles.avatarMiniText}>⚡</Text>
                </View>
              )}

              <View
                style={[
                  styles.bubble,
                  isUser ? styles.bubbleUser : styles.bubbleAssistant,
                ]}
              >
                {renderMessageContent(item)}


              </View>
            </View>
          );
        }}
      />

      {/* Floating Input Area (dynamically rides up above the keyboard) */}
      <View style={[styles.inputBar, { bottom: inputBottom }]}>
        {/* Input */}
        <TextInput
          style={styles.textInput}
          placeholder="Ask a question..."
          placeholderTextColor={colors.sub}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={() => send()}
          returnKeyType="send"
          multiline={false}
        />

        {/* Send Button */}
        <TouchableOpacity
          style={[
            styles.sendBtn,
            (!input.trim() || loading) && styles.sendBtnDisabled,
          ]}
          onPress={() => send()}
          disabled={!input.trim() || loading}
          activeOpacity={0.8}
        >
          <Icon
            name="arrow-up"
            size={18}
            color="#FFFFFF"
            weight="bold"
          />
        </TouchableOpacity>
      </View>


    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    backgroundColor: colors.bg,
    zIndex: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  grokBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  grokBadgeText: {
    fontSize: 20,
  },
  headerTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.ink,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.sub,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modePill: {
    flexDirection: 'row',
    backgroundColor: colors.bg,
    borderRadius: 18,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.line,
  },
  modeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  modeBtnActive: {
    backgroundColor: colors.accent,
  },
  modeText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.sub,
  },
  modeTextActive: {
    color: '#FFFFFF',
    fontFamily: fonts.bold,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  messageRow: {
    flexDirection: 'row',
    marginVertical: 6,
    gap: 8,
    maxWidth: '100%',
  },
  rowUser: {
    justifyContent: 'flex-end',
  },
  rowAssistant: {
    justifyContent: 'flex-start',
  },
  avatarMini: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  avatarMiniText: {
    fontSize: 14,
  },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxWidth: '82%',
  },
  bubbleUser: {
    backgroundColor: colors.accent,
    borderBottomRightRadius: 4,
  },
  bubbleAssistant: {
    backgroundColor: colors.bg,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
  },
  messageText: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  textUser: {
    color: '#FFFFFF',
  },
  textAssistant: {
    color: colors.ink,
  },
  citationBadgeText: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    color: '#4338CA',
    backgroundColor: '#EEF2FF',
    textDecorationLine: 'underline',
  },
  imageCard: {
    marginTop: 10,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.line,
  },
  generatedImage: {
    width: 250,
    height: 250,
  },
  imageBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
  },
  imageBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: fonts.medium,
  },
  thinkingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
    gap: 8,
  },
  thinkingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.bg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
  },
  thinkingText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.sub,
  },
  suggestionHeaderBox: {
    marginBottom: 12,
    paddingBottom: 8,
  },
  suggestionTitle: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.sub,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  suggestionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
  },
  suggestionChipImage: {
    borderColor: '#C4B5FD',
    backgroundColor: '#FAF5FF',
  },
  suggestionText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.ink,
  },
  suggestionTextImage: {
    color: '#6D28D9',
  },
  inputBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: 28,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.line,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
    gap: 6,
    zIndex: 20,
  },
  imageModeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  imageModeBtnActive: {
    backgroundColor: '#8B5CF6',
  },
  textInput: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.ink,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.35,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    width: '90%',
    height: '70%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalImage: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  modalCloseBtn: {
    position: 'absolute',
    top: -44,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
