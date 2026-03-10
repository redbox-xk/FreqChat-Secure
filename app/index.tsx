import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  withRepeat,
  interpolateColor,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "@/constants/colors";
import { FreqLogo } from "@/components/FreqLogo";
import { useAuth } from "@/context/AuthContext";
import * as Haptics from "expo-haptics";

export default function LandingScreen() {
  const { user, isLoading } = useAuth();
  const insets = useSafeAreaInsets();

  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.6);
  const titleOpacity = useSharedValue(0);
  const titleY = useSharedValue(20);
  const buttonsOpacity = useSharedValue(0);
  const buttonsY = useSharedValue(30);
  const colorCycle = useSharedValue(0);

  useEffect(() => {
    if (isLoading) return;
    if (user) {
      router.replace("/(main)/chats");
      return;
    }
    logoOpacity.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
    logoScale.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.back(1.2)) });
    titleOpacity.value = withDelay(500, withTiming(1, { duration: 700 }));
    titleY.value = withDelay(500, withTiming(0, { duration: 700, easing: Easing.out(Easing.cubic) }));
    buttonsOpacity.value = withDelay(900, withTiming(1, { duration: 700 }));
    buttonsY.value = withDelay(900, withTiming(0, { duration: 700, easing: Easing.out(Easing.cubic) }));
    colorCycle.value = withRepeat(
      withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
  }, [isLoading, user]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const buttonsStyle = useAnimatedStyle(() => ({
    opacity: buttonsOpacity.value,
    transform: [{ translateY: buttonsY.value }],
  }));

  const titleGlowStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      colorCycle.value,
      [0, 0.5, 1],
      [Colors.primaryDeep, Colors.primary, Colors.primaryDeep]
    ),
  }));

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.pearl, Colors.gradientEnd]}
      style={[styles.container, { paddingTop: topInset, paddingBottom: bottomInset + 20 }]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.5, y: 1 }}
    >
      <View style={styles.logoSection}>
        <Animated.View style={logoStyle}>
          <FreqLogo size={240} animate />
        </Animated.View>

        <Animated.View style={[styles.titleBlock, titleStyle]}>
          <Animated.Text style={[styles.appTitle, titleGlowStyle]}>
            FreqChat
          </Animated.Text>
          <Text style={styles.tagline}>frequency-encrypted communication</Text>
        </Animated.View>
      </View>

      <Animated.View style={[styles.buttonsBlock, buttonsStyle]}>
        <View style={styles.subtleRule} />

        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.btnPressed]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push("/(auth)/register");
          }}
        >
          <LinearGradient
            colors={[Colors.primary, Colors.primaryDeep]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.primaryBtnGrad}
          >
            <Text style={styles.primaryBtnText}>Create Identity</Text>
          </LinearGradient>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.secondaryBtn, pressed && styles.btnPressed]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push("/(auth)/login");
          }}
        >
          <Text style={styles.secondaryBtnText}>Sign In</Text>
        </Pressable>

        <Text style={styles.disclaimer}>
          Your identity is born from entropy. Zero knowledge.
        </Text>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 28,
  },
  logoSection: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
    paddingTop: 20,
  },
  titleBlock: {
    alignItems: "center",
    gap: 8,
  },
  appTitle: {
    fontSize: 42,
    fontFamily: "Inter_700Bold",
    letterSpacing: -1,
    textShadowColor: "rgba(0, 170, 255, 0.5)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  tagline: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  buttonsBlock: {
    width: "100%",
    alignItems: "center",
    gap: 12,
    paddingBottom: 8,
  },
  subtleRule: {
    width: 40,
    height: 2,
    backgroundColor: Colors.silverLight,
    borderRadius: 2,
    marginBottom: 8,
  },
  primaryBtn: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 8,
  },
  primaryBtnGrad: {
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: Colors.white,
    letterSpacing: 0.3,
  },
  secondaryBtn: {
    width: "100%",
    paddingVertical: 17,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.glassCard,
  },
  secondaryBtnText: {
    fontSize: 17,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
    letterSpacing: 0.3,
  },
  btnPressed: {
    opacity: 0.8,
  },
  disclaimer: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    marginTop: 4,
    letterSpacing: 0.3,
  },
});
