import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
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
import { FreqLogo } from "@/components/FreqLogo";

type LoginMode = "credentials" | "frequencyKey";

export default function LoginScreen() {
  const { loginWithCredentials, loginWithFrequencyKey } = useAuth();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<LoginMode>("credentials");
  const [cryptId, setCryptId] = useState("");
  const [password, setPassword] = useState("");
  const [frequencyKey, setFrequencyKey] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const handleLogin = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setError("");
    setLoading(true);
    try {
      if (mode === "credentials") {
        if (!cryptId.trim() || !password) {
          setError("Enter your CryptID and password");
          return;
        }
        await loginWithCredentials(cryptId.trim(), password);
      } else {
        if (!frequencyKey.trim()) {
          setError("Enter your frequency key");
          return;
        }
        await loginWithFrequencyKey(frequencyKey.trim());
      }
      router.replace("/(main)/chats");
    } catch (e: any) {
      setError(e.message || "Authentication failed");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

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
            <Text style={styles.title}>Sign In</Text>
            <Text style={styles.subtitle}>Access your frequency identity</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.modeTabs}>
            <Pressable
              style={[styles.modeTab, mode === "credentials" && styles.modeTabActive]}
              onPress={() => {
                setMode("credentials");
                setError("");
              }}
            >
              <Ionicons
                name="person-outline"
                size={15}
                color={mode === "credentials" ? Colors.primary : Colors.textMuted}
              />
              <Text style={[styles.modeTabText, mode === "credentials" && styles.modeTabTextActive]}>
                CryptID
              </Text>
            </Pressable>
            <Pressable
              style={[styles.modeTab, mode === "frequencyKey" && styles.modeTabActive]}
              onPress={() => {
                setMode("frequencyKey");
                setError("");
              }}
            >
              <Ionicons
                name="key-outline"
                size={15}
                color={mode === "frequencyKey" ? Colors.primary : Colors.textMuted}
              />
              <Text style={[styles.modeTabText, mode === "frequencyKey" && styles.modeTabTextActive]}>
                Frequency Key
              </Text>
            </Pressable>
          </View>

          {mode === "credentials" ? (
            <>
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
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="lock-closed-outline" size={16} color={Colors.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter password"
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
            </>
          ) : (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>64-Character Frequency Key</Text>
              <View style={[styles.inputWrap, styles.keyInputWrap]}>
                <TextInput
                  style={[styles.input, styles.keyInput]}
                  placeholder="Paste your frequency hash key..."
                  placeholderTextColor={Colors.textMuted}
                  value={frequencyKey}
                  onChangeText={setFrequencyKey}
                  autoCapitalize="none"
                  autoCorrect={false}
                  multiline
                  numberOfLines={3}
                />
              </View>
            </View>
          )}

          {!!error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [styles.submitBtn, pressed && { opacity: 0.85 }, loading && styles.btnDisabled]}
            onPress={handleLogin}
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
                <Text style={styles.submitBtnText}>Sign In</Text>
              )}
            </LinearGradient>
          </Pressable>
        </View>

        <Pressable
          style={styles.switchLink}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.replace("/(auth)/register");
          }}
        >
          <Text style={styles.switchText}>
            No identity yet?{" "}
            <Text style={styles.switchHighlight}>Register</Text>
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
  modeTabs: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: Colors.silverLight,
    borderRadius: 12,
    padding: 4,
  },
  modeTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 10,
    gap: 5,
  },
  modeTabActive: {
    backgroundColor: Colors.white,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  modeTabText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textMuted,
  },
  modeTabTextActive: {
    color: Colors.primary,
  },
  inputGroup: { gap: 6 },
  label: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
    letterSpacing: 0.5,
    textTransform: "uppercase",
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
  keyInputWrap: { alignItems: "flex-start", paddingTop: 12, paddingBottom: 12 },
  inputIcon: { marginRight: 8 },
  input: {
    flex: 1,
    height: 48,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textPrimary,
  },
  keyInput: {
    height: 80,
    textAlignVertical: "top",
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
  eyeBtn: {
    padding: 4,
  },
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
});
