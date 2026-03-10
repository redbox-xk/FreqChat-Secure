import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { FreqLogo } from "@/components/FreqLogo";

function generateSuggestedId(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "id-";
  for (let i = 0; i < 8; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

export default function RegisterScreen() {
  const { register } = useAuth();
  const insets = useSafeAreaInsets();
  const [cryptId, setCryptId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [frequencyKey, setFrequencyKey] = useState("");
  const [keyCopied, setKeyCopied] = useState(false);

  useEffect(() => {
    setCryptId(generateSuggestedId());
  }, []);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const handleRegister = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setError("");

    if (!cryptId.trim()) {
      setError("Choose a CryptID");
      return;
    }
    if (!cryptId.startsWith("id-") || cryptId.length < 6) {
      setError("CryptID must start with id- and be at least 6 characters");
      return;
    }
    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const { frequencyKey: key } = await register(cryptId.trim(), password);
      setFrequencyKey(key);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setError(e.message || "Registration failed");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/(main)/chats");
  };

  if (frequencyKey) {
    return (
      <LinearGradient
        colors={[Colors.gradientStart, Colors.pearl]}
        style={[styles.container, { paddingTop: topInset, paddingBottom: bottomInset }]}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.successLogoRow}>
            <FreqLogo size={90} animate />
          </View>

          <Text style={styles.successTitle}>Identity Born</Text>
          <Text style={styles.successSubtitle}>
            Your frequency key is your master access. Store it safely — it cannot be recovered.
          </Text>

          <View style={styles.keyCard}>
            <View style={styles.keyCardHeader}>
              <Ionicons name="key" size={18} color={Colors.primary} />
              <Text style={styles.keyCardLabel}>Your Frequency Hash Key</Text>
            </View>
            <View style={styles.keyBox}>
              <Text style={styles.keyText} selectable>
                {frequencyKey}
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [styles.copyBtn, pressed && { opacity: 0.75 }]}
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
              <Text style={[styles.copyBtnText, keyCopied && { color: Colors.success }]}>
                {keyCopied ? "Copied!" : "Copy Key"}
              </Text>
            </Pressable>
          </View>

          <View style={styles.cryptIdRow}>
            <Ionicons name="at-circle-outline" size={18} color={Colors.textSecondary} />
            <Text style={styles.cryptIdDisplay}>Your CryptID: </Text>
            <Text style={styles.cryptIdValue}>{cryptId}</Text>
          </View>

          <Pressable
            style={({ pressed }) => [styles.submitBtn, pressed && { opacity: 0.85 }]}
            onPress={handleContinue}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.primaryDeep]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.submitBtnInner}
            >
              <Text style={styles.submitBtnText}>Enter FreqChat</Text>
            </LinearGradient>
          </Pressable>
        </ScrollView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.pearl]}
      style={[styles.container, { paddingTop: topInset, paddingBottom: bottomInset }]}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.closeBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }}
          >
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.logoRow}>
          <FreqLogo size={100} animate />
          <View style={styles.titleBlock}>
            <Text style={styles.title}>Create Identity</Text>
            <Text style={styles.subtitle}>Born from entropy</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>CryptID</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="at" size={16} color={Colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="id-xxxxxxxx"
                placeholderTextColor={Colors.textMuted}
                value={cryptId}
                onChangeText={setCryptId}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable
                onPress={() => setCryptId(generateSuggestedId())}
                style={styles.shuffleBtn}
              >
                <Ionicons name="shuffle" size={18} color={Colors.primary} />
              </Pressable>
            </View>
            <Text style={styles.hint}>Must start with id- (e.g. id-neo2049)</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={16} color={Colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Min. 6 characters"
                placeholderTextColor={Colors.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color={Colors.textMuted}
                />
              </Pressable>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirm Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={16} color={Colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Repeat password"
                placeholderTextColor={Colors.textMuted}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
            </View>
          </View>

          {!!error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [styles.submitBtn, pressed && { opacity: 0.85 }, loading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.primaryDeep]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.submitBtnInner}
            >
              {loading ? (
                <ActivityIndicator color={Colors.white} size="small" />
              ) : (
                <Text style={styles.submitBtnText}>Generate Identity</Text>
              )}
            </LinearGradient>
          </Pressable>
        </View>

        <Pressable
          style={styles.switchLink}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.replace("/(auth)/login");
          }}
        >
          <Text style={styles.switchText}>
            Already have an identity?{" "}
            <Text style={styles.switchHighlight}>Sign In</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  header: {
    alignItems: "flex-end",
    marginBottom: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.silverLight,
    alignItems: "center",
    justifyContent: "center",
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 28,
  },
  titleBlock: { flex: 1 },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    marginTop: 3,
  },
  card: {
    backgroundColor: Colors.glassCard,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: 20,
    gap: 16,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  inputGroup: { gap: 6 },
  label: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  hint: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    marginTop: 3,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.pearl,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.silverLight,
    paddingHorizontal: 14,
  },
  inputIcon: { marginRight: 8 },
  input: {
    flex: 1,
    height: 48,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textPrimary,
  },
  shuffleBtn: { padding: 4 },
  eyeBtn: { padding: 4 },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255, 59, 107, 0.08)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.error,
    flex: 1,
  },
  submitBtn: {
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
    marginTop: 4,
  },
  submitBtnInner: {
    paddingVertical: 17,
    alignItems: "center",
  },
  submitBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.white,
  },
  btnDisabled: { opacity: 0.65 },
  switchLink: {
    alignItems: "center",
    marginTop: 20,
    padding: 8,
  },
  switchText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
  },
  switchHighlight: {
    color: Colors.primary,
    fontFamily: "Inter_600SemiBold",
  },
  successLogoRow: {
    alignItems: "center",
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    textAlign: "center",
    letterSpacing: -0.5,
  },
  successSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginTop: 8,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  keyCard: {
    backgroundColor: Colors.glassCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: 18,
    gap: 12,
    marginBottom: 16,
  },
  keyCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  keyCardLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  keyBox: {
    backgroundColor: Colors.pearl,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.silverLight,
  },
  keyText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textPrimary,
    letterSpacing: 0.5,
    lineHeight: 20,
    flexWrap: "wrap",
  },
  copyBtn: {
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
  copyBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
  },
  cryptIdRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
    marginBottom: 20,
  },
  cryptIdDisplay: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  cryptIdValue: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
  },
});
