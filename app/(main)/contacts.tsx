import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  FlatList,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useChatContext } from "@/context/ChatContext";

type SearchUser = { cryptId: string; createdAt?: number };

function getInitials(cryptId: string): string {
  return cryptId.replace("id-", "").substring(0, 2).toUpperCase();
}

function avatarColor(cryptId: string): string {
  const colors = [Colors.primaryDeep, Colors.primary, Colors.accent, "#6633FF", "#0066DD"];
  let hash = 0;
  for (let i = 0; i < cryptId.length; i++) {
    hash = (hash * 31 + cryptId.charCodeAt(i)) & 0xffffffff;
  }
  return colors[Math.abs(hash) % colors.length];
}

export default function ContactsScreen() {
  const { user } = useAuth();
  const { contacts, refreshContacts, addContact, removeContact, getOrCreateChat, searchUsers } = useChatContext();
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [searching, setSearching] = useState(false);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  useEffect(() => {
    if (user) refreshContacts();
  }, [user, refreshContacts]);

  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const results = await searchUsers(query.trim());
      setSearchResults(results.filter((u) => u.cryptId !== user?.cryptId));
    } finally {
      setSearching(false);
    }
  }, [user, searchUsers]);

  const handleAddContact = async (cryptId: string) => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await addContact(cryptId);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleRemoveContact = async (cryptId: string) => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await removeContact(cryptId);
  };

  const handleOpenChat = async (cryptId: string) => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const chat = await getOrCreateChat(cryptId);
    router.push({ pathname: "/chat/[id]", params: { id: chat.id } });
  };

  const isContact = (cryptId: string) => contacts.some((c) => c.cryptId === cryptId);

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.pearl]}
      style={styles.container}
    >
      <View style={[styles.header, { paddingTop: topInset + 12 }]}>
        <Text style={styles.headerTitle}>Contacts</Text>
        {user && <Text style={styles.headerSub}>{user.cryptId}</Text>}
      </View>

      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by CryptID..."
            placeholderTextColor={Colors.textMuted}
            value={searchQuery}
            onChangeText={handleSearch}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searching && <ActivityIndicator size="small" color={Colors.primary} />}
          {searchQuery.length > 0 && !searching && (
            <Pressable onPress={() => { setSearchQuery(""); setSearchResults([]); }}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </Pressable>
          )}
        </View>
      </View>

      {searchResults.length > 0 && (
        <View style={styles.searchResultsSection}>
          <Text style={styles.sectionLabel}>Search Results</Text>
          {searchResults.map((u) => (
            <View key={u.cryptId} style={styles.userCard}>
              <View style={[styles.avatar, { backgroundColor: avatarColor(u.cryptId) }]}>
                <Text style={styles.avatarText}>{getInitials(u.cryptId)}</Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{u.cryptId}</Text>
                <Text style={styles.userJoined}>
                  {u.createdAt ? `Joined ${new Date(u.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}` : "FreqChat user"}
                </Text>
              </View>
              <View style={styles.actionBtns}>
                {isContact(u.cryptId) ? (
                  <Pressable
                    style={styles.msgBtn}
                    onPress={() => handleOpenChat(u.cryptId)}
                  >
                    <Ionicons name="chatbubble-outline" size={16} color={Colors.primary} />
                  </Pressable>
                ) : (
                  <Pressable
                    style={styles.addBtn}
                    onPress={() => handleAddContact(u.cryptId)}
                  >
                    <Ionicons name="person-add-outline" size={16} color={Colors.white} />
                  </Pressable>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      {searchQuery.length > 0 && searchResults.length === 0 && !searching && (
        <View style={styles.noResults}>
          <Ionicons name="search-outline" size={28} color={Colors.silver} />
          <Text style={styles.noResultsText}>No users found with "{searchQuery}"</Text>
        </View>
      )}

      <View style={styles.contactsSection}>
        <Text style={styles.sectionLabel}>
          My Contacts {contacts.length > 0 ? `(${contacts.length})` : ""}
        </Text>

        {contacts.length === 0 ? (
          <View style={styles.emptyContacts}>
            <Ionicons name="people-outline" size={36} color={Colors.silver} />
            <Text style={styles.emptyContactsText}>
              Search for a CryptID above to add contacts
            </Text>
          </View>
        ) : (
          <FlatList
            data={contacts}
            keyExtractor={(item) => item.cryptId}
            scrollEnabled={contacts.length > 4}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingBottom: bottomInset + 84 }}
            renderItem={({ item }) => (
              <View style={styles.userCard}>
                <View style={[styles.avatar, { backgroundColor: avatarColor(item.cryptId) }]}>
                  <Text style={styles.avatarText}>{getInitials(item.cryptId)}</Text>
                </View>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{item.cryptId}</Text>
                  <Text style={styles.userJoined}>
                    Added {item.addedAt ? new Date(item.addedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "recently"}
                  </Text>
                </View>
                <View style={styles.actionBtns}>
                  <Pressable
                    style={styles.msgBtn}
                    onPress={() => handleOpenChat(item.cryptId)}
                  >
                    <Ionicons name="chatbubble-outline" size={16} color={Colors.primary} />
                  </Pressable>
                  <Pressable
                    style={styles.removeBtn}
                    onPress={() => handleRemoveContact(item.cryptId)}
                  >
                    <Ionicons name="person-remove-outline" size={16} color={Colors.error} />
                  </Pressable>
                </View>
              </View>
            )}
          />
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 12,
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
  searchSection: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.glassCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textPrimary,
    height: 24,
  },
  searchResultsSection: {
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textMuted,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  contactsSection: {
    flex: 1,
    paddingHorizontal: 16,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.glassCard,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 12,
    marginBottom: 8,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: Colors.white,
  },
  userInfo: {
    flex: 1,
    gap: 3,
  },
  userName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
  },
  userJoined: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
  },
  actionBtns: {
    flexDirection: "row",
    gap: 8,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  msgBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.silverLight,
    alignItems: "center",
    justifyContent: "center",
  },
  removeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 59, 107, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  noResults: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 8,
    paddingHorizontal: 24,
  },
  noResultsText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
  },
  emptyContacts: {
    alignItems: "center",
    paddingTop: 40,
    gap: 12,
  },
  emptyContactsText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
  },
});
