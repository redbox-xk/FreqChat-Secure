import React, { useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  Platform,
  RefreshControl,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useChatContext, Chat } from "@/context/ChatContext";

function getInitials(cryptId: string): string {
  return cryptId.replace("id-", "").substring(0, 2).toUpperCase();
}

function avatarColor(cryptId: string): string {
  const colors = [
    Colors.primaryDeep,
    Colors.primary,
    Colors.accent,
    "#6633FF",
    "#0066DD",
    "#00AABB",
  ];
  let hash = 0;
  for (let i = 0; i < cryptId.length; i++) {
    hash = (hash * 31 + cryptId.charCodeAt(i)) & 0xffffffff;
  }
  return colors[Math.abs(hash) % colors.length];
}

function timeLabel(ts?: number): string {
  if (!ts) return "";
  const now = Date.now();
  const diff = now - ts;
  if (diff < 60000) return "now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function getOtherParticipant(chat: Chat, myId: string): string {
  return chat.participantIds.find((id) => id !== myId) || "";
}

function ChatItem({ chat, myId, onPress }: { chat: Chat; myId: string; onPress: () => void }) {
  const otherId = getOtherParticipant(chat, myId);
  const initials = getInitials(otherId);
  const bgColor = avatarColor(otherId);

  return (
    <Pressable
      style={({ pressed }) => [styles.chatItem, pressed && styles.chatItemPressed]}
      onPress={onPress}
    >
      <View style={[styles.avatar, { backgroundColor: bgColor }]}>
        <Text style={styles.avatarText}>{initials}</Text>
        <View style={styles.lockBadge}>
          <Ionicons name="lock-closed" size={9} color={Colors.white} />
        </View>
      </View>

      <View style={styles.chatInfo}>
        <View style={styles.chatInfoRow}>
          <Text style={styles.chatName}>{otherId}</Text>
          <Text style={styles.chatTime}>{timeLabel(chat.lastTimestamp)}</Text>
        </View>
        <Text style={styles.chatPreview} numberOfLines={1}>
          {chat.lastMessage ? "••••••••••••" : "No messages yet"}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={16} color={Colors.silverLight} />
    </Pressable>
  );
}

export default function ChatsScreen() {
  const { user } = useAuth();
  const { chats, loadChats } = useChatContext();
  const insets = useSafeAreaInsets();

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const load = useCallback(() => {
    if (user) loadChats(user.cryptId);
  }, [user, loadChats]);

  useEffect(() => {
    load();
  }, [load]);

  const sortedChats = [...chats].sort(
    (a, b) => (b.lastTimestamp || b.createdAt) - (a.lastTimestamp || a.createdAt)
  );

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.pearl]}
      style={styles.container}
    >
      <View style={[styles.header, { paddingTop: topInset + 12 }]}>
        <View>
          <Text style={styles.headerTitle}>Messages</Text>
          {user && <Text style={styles.headerSub}>{user.cryptId}</Text>}
        </View>
        <Pressable
          style={styles.newChatBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push("/(main)/contacts");
          }}
        >
          <Ionicons name="create-outline" size={22} color={Colors.primary} />
        </Pressable>
      </View>

      <FlatList
        data={sortedChats}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: bottomInset + 84 },
        ]}
        scrollEnabled={!!sortedChats.length}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={load}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="chatbubbles-outline" size={42} color={Colors.silver} />
            </View>
            <Text style={styles.emptyTitle}>No encrypted chats yet</Text>
            <Text style={styles.emptyDesc}>
              Add a contact by their CryptID and start a secure conversation
            </Text>
            <Pressable
              style={({ pressed }) => [styles.emptyBtn, pressed && { opacity: 0.8 }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/(main)/contacts");
              }}
            >
              <Text style={styles.emptyBtnText}>Add Contact</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => (
          <ChatItem
            chat={item}
            myId={user?.cryptId || ""}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push({ pathname: "/chat/[id]", params: { id: item.id } });
            }}
          />
        )}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 30,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.primary,
    marginTop: 2,
  },
  newChatBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.glassCard,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  chatItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.glassCard,
    borderRadius: 18,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 12,
  },
  chatItemPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: Colors.white,
  },
  lockBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primaryDeep,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: Colors.pearl,
  },
  chatInfo: {
    flex: 1,
    gap: 4,
  },
  chatInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  chatName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
  },
  chatTime: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
  },
  chatPreview: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    letterSpacing: 1.5,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    paddingTop: 80,
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.silverLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
    textAlign: "center",
  },
  emptyDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
  },
  emptyBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  emptyBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.white,
  },
});
