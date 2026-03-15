import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";

function avatarColor(cryptId: string): string {
  const colors = [Colors.primaryDeep, Colors.primary, Colors.accent, "#6633FF", "#0066DD"];
  let hash = 0;
  for (let i = 0; i < cryptId.length; i++) {
    hash = (hash * 31 + cryptId.charCodeAt(i)) & 0xffffffff;
  }
  return colors[Math.abs(hash) % colors.length];
}

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const [keyVisible, setKeyVisible] = useState(false);
  const [keyCopied, setKeyCopied] = useState(false);
  const [idCopied, setIdCopied] = useState(false);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  if (!user) return null;

  const handleLogout = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (Platform.OS === "web") {
      logout().then(() => router.replace("/"));
    } else {
      Alert.alert("Sign Out", "Are you sure you want to sign out?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: () => logout().then(() => router.replace("/")),
        },
      ]);
    }
  };

  const handleRevealKey = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setKeyVisible(true);
    setTimeout(() => setKeyVisible(false), 30000);
  };

  const fKey = user.frequencyKey ?? "";
  const maskedKey = fKey.length >= 16
    ? fKey.substring(0, 8) + "••••••••••••••••••••••••••••••••••••••••••••••••" + fKey.slice(-8)
    : "••••••••••••••••••••••••••••••••";

  const bgColor = avatarColor(user.cryptId);

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.pearl]}
      style={styles.container}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topInset + 12, paddingBottom: bottomInset + 100 },
        ]}
      >
        <Text style={styles.headerTitle}>Identity</Text>

        <View style={styles.profileCard}>
          <View style={styles.avatarSection}>
            <View style={[styles.avatarOuter, { borderColor: Colors.primary + "44" }]}>
              <LinearGradient
                colors={[bgColor, Colors.primaryDeep]}
                style={styles.avatarInner}
              >
                <Text style={styles.avatarText}>
                  {user.cryptId.replace("id-", "").substring(0, 2).toUpperCase()}
                </Text>
              </LinearGradient>
            </View>
            <View style={styles.glowDot} />
          </View>

          <Text style={styles.cryptIdLabel}>CryptID</Text>
          <View style={styles.cryptIdRow}>
            <Text style={styles.cryptIdText}>{user.cryptId}</Text>
            <Pressable
              style={[styles.iconBtn, idCopied && styles.iconBtnActive]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setIdCopied(true);
                setTimeout(() => setIdCopied(false), 2000);
              }}
            >
              <Ionicons
                name={idCopied ? "checkmark" : "copy-outline"}
                size={16}
                color={idCopied ? Colors.success : Colors.textSecondary}
              />
            </Pressable>
          </View>

          <Text style={styles.joinDate}>
            Identity born {new Date(user.createdAt ?? Date.now()).toLocaleDateString(undefined, {
              year: "numeric", month: "long", day: "numeric",
            })}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frequency Hash Key</Text>
          <View style={styles.keyCard}>
            <View style={styles.keyCardTop}>
              <Ionicons name="key" size={18} color={Colors.primary} />
              <Text style={styles.keyCardLabel}>64-character master key</Text>
              {keyVisible && (
                <View style={styles.liveBadge}>
                  <Text style={styles.liveBadgeText}>VISIBLE</Text>
                </View>
              )}
            </View>
            <View style={styles.keyBox}>
              <Text style={styles.keyText} selectable={keyVisible}>
                {keyVisible ? (fKey || "Key not available — log in with your frequency key") : maskedKey}
              </Text>
            </View>
            <View style={styles.keyActions}>
              {!keyVisible ? (
                <Pressable
                  style={({ pressed }) => [styles.revealBtn, pressed && { opacity: 0.8 }]}
                  onPress={handleRevealKey}
                >
                  <Ionicons name="eye-outline" size={16} color={Colors.primary} />
                  <Text style={styles.revealBtnText}>Reveal for 30s</Text>
                </Pressable>
              ) : (
                <Pressable
                  style={({ pressed }) => [styles.copyKeyBtn, pressed && { opacity: 0.8 }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setKeyCopied(true);
                    setTimeout(() => setKeyCopied(false), 2000);
                  }}
                >
                  <Ionicons
                    name={keyCopied ? "checkmark-circle" : "copy-outline"}
                    size={16}
                    color={keyCopied ? Colors.success : Colors.primary}
                  />
                  <Text style={[styles.revealBtnText, keyCopied && { color: Colors.success }]}>
                    {keyCopied ? "Copied!" : "Copy Key"}
                  </Text>
                </Pressable>
              )}
              <Pressable
                style={styles.hideBtn}
                onPress={() => { setKeyVisible(false); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              >
                {keyVisible && (
                  <Ionicons name="eye-off-outline" size={16} color={Colors.textMuted} />
                )}
              </Pressable>
            </View>
          </View>
          <Text style={styles.keyWarning}>
            Keep your frequency key private. Anyone with this key can access your identity.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="shield-checkmark-outline" size={18} color={Colors.primary} />
              <Text style={styles.infoText}>End-to-end frequency encryption</Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.infoRow}>
              <Ionicons name="eye-off-outline" size={18} color={Colors.primary} />
              <Text style={styles.infoText}>Messages locked without your key</Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.infoRow}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.primary} />
              <Text style={styles.infoText}>Zero knowledge identity protocol</Text>
            </View>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.8 }]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={18} color={Colors.error} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 30,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 20,
  },
  profileCard: {
    backgroundColor: Colors.glassCard,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
  },
  avatarSection: {
    marginBottom: 16,
    position: "relative",
  },
  avatarOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    padding: 3,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
  },
  avatarInner: {
    flex: 1,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.white,
  },
  glowDot: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.success,
    borderWidth: 2,
    borderColor: Colors.pearl,
  },
  cryptIdLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
  },
  cryptIdRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cryptIdText: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.silverLight,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtnActive: {
    backgroundColor: "rgba(0, 224, 160, 0.12)",
  },
  joinDate: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    marginTop: 8,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  keyCard: {
    backgroundColor: Colors.glassCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: 16,
    gap: 12,
  },
  keyCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  keyCardLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
    flex: 1,
  },
  liveBadge: {
    backgroundColor: "rgba(0, 170, 255, 0.15)",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  liveBadgeText: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
    letterSpacing: 1,
  },
  keyBox: {
    backgroundColor: Colors.pearl,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.silverLight,
  },
  keyText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textPrimary,
    letterSpacing: 0.8,
    lineHeight: 20,
  },
  keyActions: {
    flexDirection: "row",
    gap: 8,
  },
  revealBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.pearl,
  },
  copyKeyBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.pearl,
  },
  hideBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.silverLight,
    backgroundColor: Colors.pearl,
    alignItems: "center",
    justifyContent: "center",
  },
  revealBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
  },
  keyWarning: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  infoCard: {
    backgroundColor: Colors.glassCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: "hidden",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
  },
  infoText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    flex: 1,
  },
  separator: {
    height: 0.5,
    backgroundColor: Colors.surfaceBorder,
    marginHorizontal: 16,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 59, 107, 0.2)",
    backgroundColor: "rgba(255, 59, 107, 0.05)",
    marginBottom: 20,
  },
  logoutText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.error,
  },
});
