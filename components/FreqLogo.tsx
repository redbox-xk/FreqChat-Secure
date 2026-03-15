import React, { useEffect, useRef, useState } from "react";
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
  LinearGradient,
  Stop,
  Ellipse,
  Path,
} from "react-native-svg";

interface FreqLogoProps {
  size?: number;
  animate?: boolean;
}

// ─── Cage geometry (viewBox 0 0 260 260) ───────────────────────────────────
const CX = 130;
const CY = 125;

// 12-point outer shield
const V = [
  [130, 14],  // 0 top apex
  [182, 36],  // 1 upper-right
  [218, 78],  // 2 right-upper
  [228, 127], // 3 right
  [213, 172], // 4 right-lower
  [175, 207], // 5 bottom-right
  [130, 220], // 6 bottom
  [85, 207],  // 7 bottom-left
  [47, 172],  // 8 left-lower
  [32, 127],  // 9 left
  [42, 78],   // 10 left-upper
  [78, 36],   // 11 upper-left
];

// 6-point inner hexagon
const M = [
  [130, 62],  // 0 top inner
  [184, 93],  // 1 upper-right inner
  [184, 157], // 2 lower-right inner
  [130, 188], // 3 bottom inner
  [76, 157],  // 4 lower-left inner
  [76, 93],   // 5 upper-left inner
];

// Outer polygon edges (12)
const outerEdges = V.map((v, i) => [v, V[(i + 1) % V.length]]);

// Skip-one diagonals for outer cage triangulation
const outerDiags = [
  [V[0], V[2]], [V[2], V[4]], [V[4], V[6]],
  [V[6], V[8]], [V[8], V[10]], [V[10], V[0]],
];

// Inner hexagon edges
const innerEdges = M.map((m, i) => [m, M[(i + 1) % M.length]]);

// Inner cross-diagonals
const innerDiags = [
  [M[0], M[3]], [M[1], M[4]], [M[2], M[5]],
];

// Spoke lines: outer → inner (each inner vertex connects to 3 outer)
const spokes = [
  [V[0], M[0]], [V[1], M[0]], [V[11], M[0]],
  [V[1], M[1]], [V[2], M[1]], [V[3], M[1]],
  [V[3], M[2]], [V[4], M[2]], [V[5], M[2]],
  [V[5], M[3]], [V[6], M[3]], [V[7], M[3]],
  [V[7], M[4]], [V[8], M[4]], [V[9], M[4]],
  [V[9], M[5]], [V[10], M[5]], [V[11], M[5]],
];

// Orbit ellipse params: [rx, ry, tiltRad]
const ORBITS = [
  { rx: 118, ry: 32, tilt: 0.34, period: 5500 },
  { rx: 106, ry: 38, tilt: -0.38, period: 7800, reverse: true },
];

// Fixed floating node positions
const FLOAT_NODES = [
  { x: 248, y: 72 },
  { x: 243, y: 168 },
  { x: 12, y: 90 },
  { x: 16, y: 172 },
];

function orbitPos(t: number, orbit: typeof ORBITS[0], cx: number, cy: number) {
  const angle = orbit.reverse ? -t : t;
  const x = orbit.rx * Math.cos(angle);
  const y = orbit.ry * Math.sin(angle);
  const cos = Math.cos(orbit.tilt);
  const sin = Math.sin(orbit.tilt);
  return {
    x: cx + x * cos - y * sin,
    y: cy + x * sin + y * cos,
  };
}

export function FreqLogo({ size = 260, animate = true }: FreqLogoProps) {
  const pulse = useSharedValue(0);
  const glow = useSharedValue(0);
  const cageGlow = useSharedValue(0);
  const colorShift = useSharedValue(0);

  const frameRef = useRef<ReturnType<typeof requestAnimationFrame>>(0);
  const startRef = useRef(Date.now());
  const [orbitPos1, setOrbitPos1] = useState({ x: CX + ORBITS[0].rx, y: CY });
  const [orbitPos2, setOrbitPos2] = useState({ x: CX - ORBITS[1].rx, y: CY });

  useEffect(() => {
    if (!animate) return;

    pulse.value = withRepeat(
      withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
      -1, true
    );
    glow.value = withRepeat(
      withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
      -1, true
    );
    cageGlow.value = withRepeat(
      withTiming(1, { duration: 4800, easing: Easing.inOut(Easing.sin) }),
      -1, true
    );
    colorShift.value = withRepeat(
      withTiming(1, { duration: 5000, easing: Easing.inOut(Easing.sin) }),
      -1, true
    );

    startRef.current = Date.now();
    const step = () => {
      const t = (Date.now() - startRef.current) / 1000;
      const t1 = (t / (ORBITS[0].period / 1000)) * 2 * Math.PI;
      const t2 = (t / (ORBITS[1].period / 1000)) * 2 * Math.PI;
      setOrbitPos1(orbitPos(t1, ORBITS[0], CX, CY));
      setOrbitPos2(orbitPos(t2, ORBITS[1], CX, CY));
      frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameRef.current);
  }, [animate]);

  const scale = size / 260;

  const sphereStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.85, 1]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [0.9, 1.08]) }],
  }));

  const outerGlowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(glow.value, [0, 1], [0.3, 0.75]),
    transform: [{ scale: interpolate(glow.value, [0, 1], [0.95, 1.1]) }],
  }));

  const cageStyle = useAnimatedStyle(() => ({
    opacity: interpolate(cageGlow.value, [0, 1], [0.65, 1]),
  }));

  const ambientColor = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      colorShift.value,
      [0, 0.5, 1],
      ["rgba(0,120,255,0.06)", "rgba(0,200,255,0.1)", "rgba(0,120,255,0.06)"]
    ),
  }));

  const svgSize = 260;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.ambient, ambientColor]} />

      {/* Outer ambient glow */}
      <Animated.View style={[styles.outerGlow, {
        width: size * 0.85,
        height: size * 0.85,
        borderRadius: size * 0.425,
        top: size * 0.075,
        left: size * 0.075,
      }, outerGlowStyle]} />

      {/* SVG cage + orbits */}
      <View style={[styles.svgWrap, { transform: [{ scale }] }]}>
        <Animated.View style={[{ width: svgSize, height: svgSize }, cageStyle]}>
          <Svg width={svgSize} height={svgSize} viewBox={`0 0 ${svgSize} ${svgSize}`} overflow="visible">
            <Defs>
              <RadialGradient id="corePlasma" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#AAEEFF" stopOpacity="1" />
                <Stop offset="25%" stopColor="#22CCFF" stopOpacity="0.98" />
                <Stop offset="55%" stopColor="#0088FF" stopOpacity="0.9" />
                <Stop offset="100%" stopColor="#0033CC" stopOpacity="0" />
              </RadialGradient>
              <RadialGradient id="innerBlaze" cx="40%" cy="35%" r="60%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
                <Stop offset="40%" stopColor="#88DDFF" stopOpacity="0.7" />
                <Stop offset="100%" stopColor="#0066FF" stopOpacity="0" />
              </RadialGradient>
              <RadialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#00DDFF" stopOpacity="1" />
                <Stop offset="70%" stopColor="#0066FF" stopOpacity="0.6" />
                <Stop offset="100%" stopColor="#003399" stopOpacity="0" />
              </RadialGradient>
              <LinearGradient id="orbitLine1" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor="#00AAFF" stopOpacity="0.15" />
                <Stop offset="50%" stopColor="#00DDFF" stopOpacity="0.5" />
                <Stop offset="100%" stopColor="#00AAFF" stopOpacity="0.15" />
              </LinearGradient>
            </Defs>

            {/* ── Orbit ellipses ─────────────────────────────────── */}
            <Ellipse
              cx={CX} cy={CY}
              rx={ORBITS[0].rx} ry={ORBITS[0].ry}
              transform={`rotate(${ORBITS[0].tilt * (180 / Math.PI)} ${CX} ${CY})`}
              fill="none"
              stroke="rgba(0,180,255,0.25)"
              strokeWidth="1"
            />
            <Ellipse
              cx={CX} cy={CY}
              rx={ORBITS[1].rx} ry={ORBITS[1].ry}
              transform={`rotate(${ORBITS[1].tilt * (180 / Math.PI)} ${CX} ${CY})`}
              fill="none"
              stroke="rgba(0,160,255,0.2)"
              strokeWidth="0.8"
            />

            {/* ── Outer polygon edges ────────────────────────────── */}
            {outerEdges.map(([a, b], i) => (
              <Line key={`oe${i}`}
                x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}
                stroke="rgba(160,210,255,0.72)" strokeWidth="1.6" />
            ))}

            {/* ── Outer diagonal triangulation ──────────────────── */}
            {outerDiags.map(([a, b], i) => (
              <Line key={`od${i}`}
                x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}
                stroke="rgba(120,190,255,0.38)" strokeWidth="1.0" />
            ))}

            {/* ── Spoke lines (outer → inner) ────────────────────── */}
            {spokes.map(([a, b], i) => (
              <Line key={`sp${i}`}
                x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}
                stroke="rgba(80,170,255,0.45)" strokeWidth="0.9" />
            ))}

            {/* ── Inner hexagon edges ───────────────────────────── */}
            {innerEdges.map(([a, b], i) => (
              <Line key={`ie${i}`}
                x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}
                stroke="rgba(0,200,255,0.55)" strokeWidth="1.2" />
            ))}

            {/* ── Inner cross-diagonals ─────────────────────────── */}
            {innerDiags.map(([a, b], i) => (
              <Line key={`id${i}`}
                x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}
                stroke="rgba(0,200,255,0.35)" strokeWidth="0.8" />
            ))}

            {/* ── Cage vertex dots ──────────────────────────────── */}
            {V.map((v, i) => (
              <Circle key={`vd${i}`}
                cx={v[0]} cy={v[1]} r={3.2}
                fill="rgba(160,220,255,0.85)" />
            ))}
            {M.map((m, i) => (
              <Circle key={`md${i}`}
                cx={m[0]} cy={m[1]} r={2.2}
                fill="rgba(0,210,255,0.75)" />
            ))}

            {/* ── Plasma sphere ─────────────────────────────────── */}
            <Circle cx={CX} cy={CY} r={68} fill="url(#corePlasma)" />
            <Circle cx={CX} cy={CY} r={46} fill="rgba(0,160,255,0.18)" />
            <Circle cx={CX} cy={CY} r={36} fill="rgba(0,200,255,0.55)" />
            <Circle cx={CX} cy={CY} r={24} fill="rgba(10,230,255,0.88)" />
            <Circle cx={CX} cy={CY} r={14} fill="rgba(180,248,255,0.96)" />
            {/* Specular highlight */}
            <Ellipse cx={CX - 9} cy={CY - 9} rx={8} ry={5.5}
              fill="rgba(255,255,255,0.65)" />

            {/* ── Floating outer nodes ──────────────────────────── */}
            {FLOAT_NODES.map((n, i) => (
              <React.Fragment key={`fn${i}`}>
                <Circle cx={n.x} cy={n.y} r={10} fill="url(#nodeGlow)" />
                <Circle cx={n.x} cy={n.y} r={5.5}
                  fill="rgba(0,180,255,0.9)"
                  stroke="rgba(180,240,255,0.6)" strokeWidth="1.5" />
                <Circle cx={n.x} cy={n.y} r={2}
                  fill="rgba(255,255,255,0.95)" />
              </React.Fragment>
            ))}

            {/* ── Orbit particles ───────────────────────────────── */}
            <Circle cx={orbitPos1.x} cy={orbitPos1.y} r={14} fill="url(#nodeGlow)" />
            <Circle cx={orbitPos1.x} cy={orbitPos1.y} r={7}
              fill="rgba(0,210,255,0.92)"
              stroke="rgba(200,248,255,0.7)" strokeWidth="1.8" />
            <Circle cx={orbitPos1.x} cy={orbitPos1.y} r={2.5}
              fill="rgba(255,255,255,1)" />

            <Circle cx={orbitPos2.x} cy={orbitPos2.y} r={12} fill="url(#nodeGlow)" />
            <Circle cx={orbitPos2.x} cy={orbitPos2.y} r={6}
              fill="rgba(0,190,255,0.88)"
              stroke="rgba(180,240,255,0.6)" strokeWidth="1.5" />
            <Circle cx={orbitPos2.x} cy={orbitPos2.y} r={2}
              fill="rgba(255,255,255,1)" />
          </Svg>
        </Animated.View>
      </View>

      {/* Core sphere glow overlay (Animated.View for native-driver shadow) */}
      <Animated.View style={[
        styles.sphereGlow,
        {
          width: size * 0.22,
          height: size * 0.22,
          borderRadius: size * 0.11,
          top: size * 0.39,
          left: size * 0.39,
        },
        sphereStyle,
      ]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  ambient: {
    borderRadius: 1000,
  },
  svgWrap: {
    position: "absolute",
    top: 0, left: 0,
  },
  outerGlow: {
    position: "absolute",
    backgroundColor: "rgba(0, 140, 255, 0.08)",
    shadowColor: "#00AAFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 40,
    elevation: 8,
  },
  sphereGlow: {
    position: "absolute",
    backgroundColor: "rgba(0, 200, 255, 0.45)",
    shadowColor: "#00DDFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30,
    elevation: 15,
  },
});
