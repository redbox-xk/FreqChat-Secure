import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
  interpolateColor,
} from "react-native-reanimated";
import Svg, {
  Line,
  Circle,
  Defs,
  RadialGradient,
  Stop,
  Ellipse,
} from "react-native-svg";
import { Colors } from "@/constants/colors";

interface FreqLogoProps {
  size?: number;
  animate?: boolean;
}

const CX = 150;
const CY = 158;
const R_OUTER = 116;
const R_MID = 68;

const V = [
  [150, 42],
  [250.4, 100],
  [250.4, 216],
  [150, 274],
  [49.6, 216],
  [49.6, 100],
];

const M = [
  [184, 99],
  [218, 158],
  [184, 217],
  [116, 217],
  [82, 158],
  [116, 99],
];

const C = [CX, CY];

const outerEdges: [number[], number[]][] = [
  [V[0], V[1]],
  [V[1], V[2]],
  [V[2], V[3]],
  [V[3], V[4]],
  [V[4], V[5]],
  [V[5], V[0]],
];

const midEdges: [number[], number[]][] = [
  [M[0], M[1]],
  [M[1], M[2]],
  [M[2], M[3]],
  [M[3], M[4]],
  [M[4], M[5]],
  [M[5], M[0]],
];

const spokeLines: [number[], number[]][] = [
  [V[0], M[0]],
  [V[0], M[5]],
  [V[1], M[0]],
  [V[1], M[1]],
  [V[2], M[1]],
  [V[2], M[2]],
  [V[3], M[2]],
  [V[3], M[3]],
  [V[4], M[3]],
  [V[4], M[4]],
  [V[5], M[4]],
  [V[5], M[5]],
];

const centerLines: [number[], number[]][] = [
  [C, M[0]],
  [C, M[1]],
  [C, M[2]],
  [C, M[3]],
  [C, M[4]],
  [C, M[5]],
];

export function FreqLogo({ size = 240, animate = true }: FreqLogoProps) {
  const pulse = useSharedValue(0);
  const rotate = useSharedValue(0);
  const colorShift = useSharedValue(0);
  const orbitAngle = useSharedValue(0);

  useEffect(() => {
    if (!animate) return;
    pulse.value = withRepeat(
      withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    rotate.value = withRepeat(
      withTiming(360, { duration: 18000, easing: Easing.linear }),
      -1
    );
    colorShift.value = withRepeat(
      withTiming(1, { duration: 3500, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    orbitAngle.value = withRepeat(
      withTiming(360, { duration: 8000, easing: Easing.linear }),
      -1
    );
  }, [animate]);

  const scale = size / 300;

  const outerRotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotate.value}deg` }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.55, 1]),
    transform: [
      { scale: interpolate(pulse.value, [0, 1], [0.88, 1.12]) },
    ],
  }));

  const colorOverlayStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      colorShift.value,
      [0, 0.33, 0.66, 1],
      [
        "rgba(0, 100, 255, 0.18)",
        "rgba(0, 220, 255, 0.18)",
        "rgba(80, 0, 255, 0.12)",
        "rgba(0, 100, 255, 0.18)",
      ]
    ),
  }));

  const innerGlowStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      colorShift.value,
      [0, 0.5, 1],
      ["rgba(0, 170, 255, 0.55)", "rgba(0, 230, 255, 0.55)", "rgba(0, 170, 255, 0.55)"]
    ),
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.colorOverlay,
          colorOverlayStyle,
        ]}
      />

      <Animated.View style={[StyleSheet.absoluteFill, styles.svgWrapper, { transform: [{ scale }] }]}>
        <Animated.View style={[StyleSheet.absoluteFill, outerRotateStyle]}>
          <Svg width={300} height={300} viewBox="0 0 300 300">
            <Defs>
              <RadialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#00E0FF" stopOpacity="1" />
                <Stop offset="40%" stopColor="#0099FF" stopOpacity="0.9" />
                <Stop offset="100%" stopColor="#0033FF" stopOpacity="0" />
              </RadialGradient>
              <RadialGradient id="outerGlow" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#00AAFF" stopOpacity="0.25" />
                <Stop offset="100%" stopColor="#0033FF" stopOpacity="0" />
              </RadialGradient>
            </Defs>

            <Circle cx={CX} cy={CY} r={140} fill="url(#outerGlow)" />

            {outerEdges.map(([a, b], i) => (
              <Line
                key={`oe${i}`}
                x1={a[0]}
                y1={a[1]}
                x2={b[0]}
                y2={b[1]}
                stroke="rgba(180, 210, 255, 0.7)"
                strokeWidth="1.8"
              />
            ))}

            {midEdges.map(([a, b], i) => (
              <Line
                key={`me${i}`}
                x1={a[0]}
                y1={a[1]}
                x2={b[0]}
                y2={b[1]}
                stroke="rgba(100, 180, 255, 0.5)"
                strokeWidth="1.2"
              />
            ))}

            {spokeLines.map(([a, b], i) => (
              <Line
                key={`sp${i}`}
                x1={a[0]}
                y1={a[1]}
                x2={b[0]}
                y2={b[1]}
                stroke="rgba(150, 200, 255, 0.45)"
                strokeWidth="1.0"
              />
            ))}

            {centerLines.map(([a, b], i) => (
              <Line
                key={`cl${i}`}
                x1={a[0]}
                y1={a[1]}
                x2={b[0]}
                y2={b[1]}
                stroke="rgba(0, 200, 255, 0.55)"
                strokeWidth="1.2"
              />
            ))}

            {V.map((v, i) => (
              <Circle key={`vd${i}`} cx={v[0]} cy={v[1]} r="4" fill="rgba(150, 210, 255, 0.8)" />
            ))}
            {M.map((m, i) => (
              <Circle key={`md${i}`} cx={m[0]} cy={m[1]} r="2.5" fill="rgba(0, 200, 255, 0.6)" />
            ))}

            <Circle cx={CX} cy={CY} r={52} fill="url(#coreGlow)" />
            <Circle
              cx={CX}
              cy={CY}
              r={36}
              fill="rgba(0, 220, 255, 0.92)"
            />
            <Circle cx={CX} cy={CY} r={22} fill="rgba(180, 240, 255, 0.95)" />
            <Ellipse cx={CX - 8} cy={CY - 8} rx={10} ry={7} fill="rgba(255,255,255,0.6)" />
          </Svg>
        </Animated.View>
      </Animated.View>

      <Animated.View
        style={[
          styles.glowCore,
          {
            width: size * 0.32,
            height: size * 0.32,
            borderRadius: size * 0.16,
            top: size * 0.35,
            left: size * 0.34,
          },
          glowStyle,
          innerGlowStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  svgWrapper: {
    width: 300,
    height: 300,
    alignItems: "center",
    justifyContent: "center",
  },
  colorOverlay: {
    borderRadius: 1000,
  },
  glowCore: {
    position: "absolute",
    shadowColor: "#00AAFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: 30,
    elevation: 15,
  },
});
