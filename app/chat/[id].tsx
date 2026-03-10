import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  FlatList,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useChatContext, Message } from "@/context/ChatContext";

function timeLabel(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function getOtherParticipant(chatId: string, myId: string): string {
  const parts = chatId.split("__");
  return parts.find((p) => p !== myId) || parts[0];
}

function avatarColor(cryptId: string): string {
  const colors = [Colors.primaryDeep, Colors.primary, Colors.accent, "#6633FF", "#0066DD"];
  let hash = 0;
  for (let i = 0; i < cryptId.length; i++) {
    hash = (hash * 31 + cryptId.charCodeAt(i)) & 0xffffffff;
  }
  return colors[Math.abs(hash) % colors.length];
}

function MessageBubble({ msg, isMe }: { msg: Message; isMe: boolean }) {
  return (
    <View style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowOther]}>
      {!isMe && (
        <View style={[styles.msgAvatar, { backgroundColor: avatarColor(msg.senderId) }]}>
          <Text style={styles.msgAvatarText}>
            {msg.senderId.replace("id-", "").substring(0, 2).toUpperCase()}
          </Text>
        </View>
      )}
      <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
        <Text style={[styles.bubbleText, isMe ? styles.bubbleTextMe : styles.bubbleTextOther]}>
          {msg.text}
        </Text>
        <Text style={[styles.bubbleTime, isMe ? styles.bubbleTimeMe : styles.bubbleTimeOther]}>
          {timeLabel(msg.timestamp)}
        </Text>
      </View>
    </View>
  );
}

function LockScreen({
  onUnlock,
  contactName,
}: {
  onUnlock: (input: string) => boolean;
  contactName: string;
}) {
  const [input, setInput] = useState("");
  const [showInput, setShowInput] = useState(false);
  const [mode, setMode] = useState<"password" | "key">("password");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const shakeAnim = useSharedValue(0);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeAnim.value }],
  }));

  const handleUnlock = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    setTimeout(() => {
      const success = onUnlock(input.trim());
      setLoading(false);
      if (!success) {
        setError("Invalid credential");
        setInput("");
        shakeAnim.value = withSpring(0, { damping: 4, stiffness: 400 });
        shakeAnim.value = withTiming(10, { duration: 60 });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    }, 400);
  };

  return (
    <View style={styles.lockScreen}>
      <View style={styles.lockGlow} />
      <View style={styles.lockContent}>
        <View style={styles.lockIconWrap}>
          <LinearGradient
            colors={[Colors.primaryDeep, Colors.primary]}
            style={styles.lockIconGrad}
          >
            <Ionicons name="lock-closed" size={32} color={Colors.white} />
          </LinearGradient>
        </View>

        <Text style={styles.lockTitle}>Encrypted Channel</Text>
        <Text style={styles.lockSubtitle}>
          Enter your password or frequency key{"\n"}to decrypt this conversation
        </Text>
        <Text style={styles.lockContact}>{contactName}</Text>

        <View style={styles.lockModeTabs}>
          <Pressable
            style={[styles.lockModeTab, mode === "password" && styles.lockModeTabActive]}
            onPress={() => { setMode("password"); setError(""); setInput(""); }}
          >
            <Text style={[styles.lockModeText, mode === "password" && styles.lockModeTextActive]}>
              Password
            </Text>
          </Pressable>
          <Pressable
            style={[styles.lockModeTab, mode === "key" && styles.lockModeTabActive]}
            onPress={() => { setMode("key"); setError(""); setInput(""); }}
          >
            <Text style={[styles.lockModeText, mode === "key" && styles.lockModeTextActive]}>
              Frequency Key
            </Text>
          </Pressable>
        </View>

        <Animated.View style={[styles.lockInputSection, shakeStyle]}>
          <View style={[styles.lockInputWrap, error ? styles.lockInputWrapError : undefined]}>
            <Ionicons
              name={mode === "password" ? "lock-closed-outline" : "key-outline"}
              size={18}
              color={Colors.textMuted}
            />
            <TextInput
              style={[styles.lockInput, mode === "key" && { fontSize: 12 }]}
              placeholder={mode === "password" ? "Enter your password" : "64-char frequency key"}
              placeholderTextColor={Colors.textMuted}
              value={input}
              onChangeText={(t) => { setInput(t); setError(""); }}
              secureTextEntry={mode === "password" && !showInput}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {mode === "password" && (
              <Pressable onPress={() => setShowInput(!showInput)}>
                <Ionicons
                  name={showInput ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color={Colors.textMuted}
                />
              </Pressable>
            )}
          </View>

          {!!error && (
            <View style={styles.lockErrorRow}>
              <Ionicons name="alert-circle-outline" size={14} color={Colors.error} />
              <Text style={styles.lockErrorText}>{error}</Text>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [styles.unlockBtn, pressed && { opacity: 0.85 }, !input && styles.unlockBtnDisabled]}
            onPress={handleUnlock}
            disabled={!input || loading}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.primaryDeep]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.unlockBtnInner}
            >
              {loading ? (
                <ActivityIndicator color={Colors.white} size="small" />
              ) : (
                <>
                  <Ionicons name="lock-open-outline" size={18} color={Colors.white} />
                  <Text style={styles.unlockBtnText}>Decrypt</Text>
                </>
              )}
            </LinearGradient>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, verifySession, verifySessionKey } = useAuth();
  const { getMessages, sendMessage, unlockedChatIds, unlockChat } = useChatContext();
  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(true);

  const isUnlocked = unlockedChatIds.has(id || "");
  const contactId = id ? getOtherParticipant(id, user?.cryptId || "") : "";

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const loadMessages = useCallback(async () => {
    if (!id) return;
    const msgs = await getMessages(id);
    setMessages(msgs);
    setLoadingMsgs(false);
  }, [id, getMessages]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    if (isUnlocked) {
      loadMessages();
    }
  }, [isUnlocked]);

  const handleUnlock = (credential: string): boolean => {
    if (!user || !id) return false;
    const byPassword = verifySession(credential);
    const byKey = verifySessionKey(credential);
    if (byPassword || byKey) {
      unlockChat(id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return true;
    }
    return false;
  };

  const handleSend = async () => {
    if (!inputText.trim() || !id || !user || sending) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const text = inputText.trim();
    setInputText("");
    setSending(true);
    try {
      await sendMessage(id, user.cryptId, text);
      const updated = await getMessages(id);
      setMessages(updated);
    } finally {
      setSending(false);
    }
  };

  const sortedMessages = [...messages].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <View style={[styles.container, { backgroundColor: Colors.gradientStart }]}>
      <LinearGradient
        colors={[Colors.gradientStart, Colors.pearl]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={[styles.header, { paddingTop: topInset + 8 }]}>
        <Pressable
          style={styles.backBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
        >
          <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
        </Pressable>

        <View style={[styles.headerAvatar, { backgroundColor: avatarColor(contactId) }]}>
          <Text style={styles.headerAvatarText}>
            {contactId.replace("id-", "").substring(0, 2).toUpperCase()}
          </Text>
        </View>

        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>{contactId}</Text>
          <View style={styles.headerStatus}>
            <Ionicons
              name={isUnlocked ? "lock-open-outline" : "lock-closed"}
              size={11}
              color={isUnlocked ? Colors.success : Colors.primary}
            />
            <Text style={[styles.headerStatusText, { color: isUnlocked ? Colors.success : Colors.primary }]}>
              {isUnlocked ? "Decrypted" : "Encrypted"}
            </Text>
          </View>
        </View>
      </View>

      {!isUnlocked ? (
        <LockScreen onUnlock={handleUnlock} contactName={contactId} />
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={0}
        >
          {loadingMsgs ? (
            <View style={styles.loadingState}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : (
            <FlatList
              data={sortedMessages}
              keyExtractor={(item) => item.id}
              inverted
              contentContainerStyle={[
                styles.msgList,
                { paddingBottom: 16 },
              ]}
              showsVerticalScrollIndicator={false}
              scrollEnabled={!!sortedMessages.length}
              ListEmptyComponent={
                <View style={styles.emptyChat}>
                  <Ionicons name="chatbubbles-outline" size={36} color={Colors.silver} />
                  <Text style={styles.emptyChatText}>
                    Channel decrypted. Send the first message.
                  </Text>
                </View>
              }
              renderItem={({ item }) => (
                <MessageBubble msg={item} isMe={item.senderId === user?.cryptId} />
              )}
            />
          )}

          <View style={[styles.inputBar, { paddingBottom: bottomInset + 8 }]}>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.msgInput}
                placeholder="Write an encrypted message..."
                placeholderTextColor={Colors.textMuted}
                value={inputText}
                onChangeText={setInputText}
                multiline
                maxLength={2000}
              />
              <Pressable
                style={({ pressed }) => [
                  styles.sendBtn,
                  !inputText.trim() && styles.sendBtnDisabled,
                  pressed && { opacity: 0.8 },
                ]}
                onPress={handleSend}
                disabled={!inputText.trim() || sending}
              >
                {sending ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Ionicons name="arrow-up" size={20} color={Colors.white} />
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.surfaceBorder,
    backgroundColor: "rgba(240, 245, 255, 0.92)",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.silverLight,
    alignItems: "center",
    justifyContent: "center",
  },
  headerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  headerAvatarText: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    color: Colors.white,
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  headerName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
  },
  headerStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  headerStatusText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  lockScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  lockGlow: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(0, 170, 255, 0.06)",
    alignSelf: "center",
  },
  lockContent: {
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
    gap: 16,
  },
  lockIconWrap: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
    marginBottom: 4,
  },
  lockIconGrad: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  lockTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    textAlign: "center",
  },
  lockSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
  },
  lockContact: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
    backgroundColor: "rgba(0, 170, 255, 0.08)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    overflow: "hidden",
  },
  lockModeTabs: {
    flexDirection: "row",
    backgroundColor: Colors.silverLight,
    borderRadius: 12,
    padding: 4,
    width: "100%",
  },
  lockModeTab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: "center",
    borderRadius: 10,
  },
  lockModeTabActive: {
    backgroundColor: Colors.white,
  },
  lockModeText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textMuted,
  },
  lockModeTextActive: {
    color: Colors.primary,
    fontFamily: "Inter_600SemiBold",
  },
  lockInputSection: {
    width: "100%",
    gap: 10,
  },
  lockInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.glassCard,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.surfaceBorder,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  lockInputWrapError: {
    borderColor: Colors.error,
  },
  lockInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textPrimary,
  },
  lockErrorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  lockErrorText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.error,
  },
  unlockBtn: {
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  unlockBtnInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 17,
  },
  unlockBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.white,
  },
  unlockBtnDisabled: { opacity: 0.55 },
  loadingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  msgList: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 4,
  },
  msgRow: {
    flexDirection: "row",
    marginVertical: 3,
    gap: 8,
    alignItems: "flex-end",
  },
  msgRowMe: {
    justifyContent: "flex-end",
  },
  msgRowOther: {
    justifyContent: "flex-start",
  },
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  msgAvatarText: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    color: Colors.white,
  },
  bubble: {
    maxWidth: "72%",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 3,
  },
  bubbleMe: {
    backgroundColor: Colors.bubbleSent,
    borderBottomRightRadius: 4,
    shadowColor: Colors.primaryDeep,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  bubbleOther: {
    backgroundColor: Colors.bubbleReceived,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    shadowColor: Colors.textPrimary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  bubbleText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  bubbleTextMe: {
    color: Colors.white,
  },
  bubbleTextOther: {
    color: Colors.textPrimary,
  },
  bubbleTime: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    alignSelf: "flex-end",
  },
  bubbleTimeMe: {
    color: "rgba(255,255,255,0.65)",
  },
  bubbleTimeOther: {
    color: Colors.textMuted,
  },
  emptyChat: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 12,
    transform: [{ scaleY: -1 }],
  },
  emptyChatText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
  },
  inputBar: {
    paddingHorizontal: 12,
    paddingTop: 8,
    backgroundColor: "rgba(240, 245, 255, 0.95)",
    borderTopWidth: 0.5,
    borderTopColor: Colors.surfaceBorder,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    backgroundColor: Colors.glassCard,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    minHeight: 48,
  },
  msgInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textPrimary,
    maxHeight: 120,
    paddingVertical: 8,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  sendBtnDisabled: {
    backgroundColor: Colors.silver,
    shadowOpacity: 0,
    elevation: 0,
  },
});
