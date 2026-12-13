/**
 * Visual language from the "ShuttleGo App v4" design: the warm gradient page
 * with a faint grid, the peach hero headers, the ShuttleGo wordmark, the
 * shuttlecock glyph and the motion (staggered entrances, shuttle flights,
 * splash, success celebration).
 */
import { useEffect, useMemo, useState, type PropsWithChildren, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeInRight,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  G,
  Mask,
  Path,
  Pattern,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { fontFamilies } from '@/shared/theme';

export const brand = {
  ink: '#0E0F12',
  inkCard: '#1A1C21',
  inkBorder: '#2A2D34',
  inkDot: '#353841',
  orange: '#F26B0F',
  accent: '#FF8A1F',
  text: '#F4F5F7',
  muted: '#A3A8B2',
  heroTop: '#FFD9BA',
  heroBottom: '#FFF3E8',
  sheet: '#FFF6EE',
  searchBorder: '#F2B58A',
} as const;

export const layoutAnimationsEnabled = Platform.OS !== 'web';

/** Material 3 "emphasized decelerate" curve used by every entrance in the design. */
export const EMPHASIZED = Easing.bezier(0.05, 0.7, 0.1, 1);
const STANDARD = Easing.bezier(0.2, 0, 0, 1);

export const heroGradient = `linear-gradient(180deg, ${brand.heroTop} 0%, ${brand.heroBottom} 100%)`;
export const heroShadow =
  '0px 10px 24px -8px rgba(178, 84, 16, 0.22), 0px 1px 0px rgba(178, 84, 16, 0.08)';

/** Hero header surface: peach gradient, rounded bottom corners, warm shadow. */
export const heroStyle: ViewStyle = {
  backgroundImage: heroGradient,
  borderBottomLeftRadius: 28,
  borderBottomRightRadius: 28,
  boxShadow: heroShadow,
  zIndex: 1,
};

export const brandImages = {
  onboarding: [
    require('../../../assets/images/brand/onboarding-1.jpg'),
    require('../../../assets/images/brand/onboarding-2.jpg'),
    require('../../../assets/images/brand/onboarding-3.jpg'),
  ],
  courts: [
    require('../../../assets/images/brand/court.jpg'),
    require('../../../assets/images/brand/court1.jpg'),
    require('../../../assets/images/brand/court2.jpg'),
    require('../../../assets/images/brand/court3.jpg'),
  ],
  shuttleWatermark: require('../../../assets/images/brand/shuttle-watermark.png'),
};

/** Stable stock court photo for venues without their own cover image. */
export function fallbackCourtImage(seed: number | string) {
  const n = typeof seed === 'number' ? seed : [...seed].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return brandImages.courts[Math.abs(n) % brandImages.courts.length];
}

/* ------------------------------------------------------------------ */
/* Backgrounds                                                          */
/* ------------------------------------------------------------------ */

/**
 * The phone background of the design: a 160° peach→white gradient with a white
 * 44px grid that fades out toward the edges (radial mask).
 */
export function AppBackdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: '#FFF4EA',
            backgroundImage:
              'linear-gradient(160deg, #FFE4CF 0%, #FFF0E3 40%, #FFF8F2 75%, #FFFFFF 100%)',
          },
        ]}
      />
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <Pattern id="sg-grid" x={-2} y={6} width={44} height={44} patternUnits="userSpaceOnUse">
            <Path d="M 44 0.5 H 0 M 0.5 0 V 44" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={1} fill="none" />
          </Pattern>
          <RadialGradient id="sg-grid-fade" cx="50%" cy="50%" rx="55%" ry="30%" fx="50%" fy="50%">
            <Stop offset="0.3" stopColor="#FFFFFF" stopOpacity={1} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
          <Mask id="sg-grid-mask">
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#sg-grid-fade)" />
          </Mask>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#sg-grid)" mask="url(#sg-grid-mask)" />
      </Svg>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Brand marks                                                          */
/* ------------------------------------------------------------------ */

export function BrandWordmark({
  size = 22,
  color,
  accent = brand.orange,
  style,
}: {
  size?: number;
  color?: string;
  accent?: string;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <Text
      accessibilityRole="header"
      style={[
        {
          fontFamily: fontFamilies.bold,
          fontSize: size,
          lineHeight: Math.round(size * 1.24),
          letterSpacing: size >= 28 ? -0.5 : -0.5,
          color: color ?? '#1F1A17',
          includeFontPadding: false,
        },
        style,
      ]}
    >
      Shuttle<Text style={{ color: accent }}>Go</Text>
    </Text>
  );
}

/** Shuttlecock glyph (cork on the right, skirt on the left), from the design. */
export function ShuttleGlyph({ size = 40, color = brand.accent }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <G stroke={color} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round">
        <Path d="M32 19.5 L5 8 L5 40 L32 28.5 Z" />
        <Path d="M32 22 L5 18.5 M32 26 L5 29.5" />
        <Path d="M22 15.3 V32.7" />
      </G>
      <Circle cx={37.5} cy={24} r={6.5} fill={color} />
    </Svg>
  );
}

/** Large display headline (36/38, -1.2) used across the design. */
export const displayText: TextStyle = {
  fontFamily: fontFamilies.bold,
  fontSize: 36,
  lineHeight: 40,
  letterSpacing: -1.2,
  color: '#1F1A17',
  includeFontPadding: false,
};

/* ------------------------------------------------------------------ */
/* Entrances                                                            */
/* ------------------------------------------------------------------ */

/**
 * Reanimated's web layout animations pin elements with position:absolute at
 * the size they had when the animation started; when data loads afterwards
 * the blocks stay stuck and overlap. Entrance animations are native-only.
 */
const LAYOUT_ANIMATIONS = Platform.OS !== 'web';

/** Fade + rise entrance, staggered by index (560ms, 70ms stagger). */
export function enterUp(index = 0, baseDelay = 0) {
  if (!LAYOUT_ANIMATIONS) return undefined;
  return FadeInDown.duration(560)
    .delay(baseDelay + index * 70)
    .easing(EMPHASIZED)
    .withInitialValues({ opacity: 0, transform: [{ translateY: 36 }] });
}

/** Horizontal slide used by onboarding copy when the page changes. */
export function enterFromRight(index = 0) {
  if (!LAYOUT_ANIMATIONS) return undefined;
  return FadeInRight.duration(520)
    .delay(index * 60)
    .easing(EMPHASIZED)
    .withInitialValues({ opacity: 0, transform: [{ translateX: 48 }] });
}

/** Wraps a block so it rises into place when the screen mounts. */
export function Enter({
  index = 0,
  delay = 0,
  style,
  className,
  children,
}: PropsWithChildren<{ index?: number; delay?: number; style?: StyleProp<ViewStyle>; className?: string }>) {
  return (
    <Animated.View entering={enterUp(index, delay)} style={style}>
      {className ? <View className={className}>{children}</View> : children}
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Shuttle flight                                                       */
/* ------------------------------------------------------------------ */

type Pt = { x: number; y: number };

const AnimatedPath = Animated.createAnimatedComponent(Path);

function quadLength(p0: Pt, p1: Pt, p2: Pt) {
  let len = 0;
  let prev = p0;
  for (let i = 1; i <= 40; i += 1) {
    const t = i / 40;
    const u = 1 - t;
    const pt = {
      x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
      y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
    };
    len += Math.hypot(pt.x - prev.x, pt.y - prev.y);
    prev = pt;
  }
  return len;
}

/**
 * A shuttlecock flying along a quadratic curve, drawing an orange trail that
 * fades out behind it. Coordinates are in the design's 390×844 frame and are
 * scaled to the actual screen.
 */
export function ShuttleFlight({
  from,
  control,
  to,
  size = 40,
  duration = 640,
  delay = 0,
  easing = Easing.bezier(0.3, 0, 0.2, 1),
  hideAtEnd = false,
  unscaled = false,
  onDone,
}: {
  from: Pt;
  control: Pt;
  to: Pt;
  size?: number;
  duration?: number;
  delay?: number;
  easing?: Parameters<typeof withTiming>[1] extends infer C ? (C extends { easing?: infer E } ? E : never) : never;
  hideAtEnd?: boolean;
  /** Coordinates are already in screen points (not the 390×844 design frame). */
  unscaled?: boolean;
  onDone?: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const sx = unscaled ? 1 : width / 390;
  const sy = unscaled ? 1 : height / 844;
  const p0 = { x: from.x * sx, y: from.y * sy };
  const p1 = { x: control.x * sx, y: control.y * sy };
  const p2 = { x: to.x * sx, y: to.y * sy };
  const d = `M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}`;
  const length = useMemo(() => quadLength(p0, p1, p2), [p0.x, p0.y, p1.x, p1.y, p2.x, p2.y]); // eslint-disable-line react-hooks/exhaustive-deps

  const t = useSharedValue(0);
  const trail = useSharedValue(1);
  const glyph = useSharedValue(1);

  useEffect(() => {
    t.value = withDelay(
      delay,
      withTiming(1, { duration, easing }, (finished) => {
        if (finished && onDone) runOnJS(onDone)();
      }),
    );
    trail.value = withDelay(delay + duration * 0.65, withTiming(0, { duration: 380 }));
    if (hideAtEnd) glyph.value = withDelay(delay + duration - 60, withTiming(0, { duration: 160 }));
    // Run once per mount.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const trailProps = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - t.value),
    strokeOpacity: trail.value,
  }));

  const glyphStyle = useAnimatedStyle(() => {
    const k = t.value;
    const u = 1 - k;
    const x = u * u * p0.x + 2 * u * k * p1.x + k * k * p2.x;
    const y = u * u * p0.y + 2 * u * k * p1.y + k * k * p2.y;
    const dx = 2 * u * (p1.x - p0.x) + 2 * k * (p2.x - p1.x);
    const dy = 2 * u * (p1.y - p0.y) + 2 * k * (p2.y - p1.y);
    return {
      opacity: glyph.value,
      transform: [
        { translateX: x - size / 2 },
        { translateY: y - size / 2 },
        { rotate: `${Math.atan2(dy, dx)}rad` },
      ],
    };
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <AnimatedPath
          d={d}
          fill="none"
          stroke={brand.accent}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={`${length} ${length}`}
          animatedProps={trailProps}
        />
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, glyphStyle]}>
        <ShuttleGlyph size={size} />
      </Animated.View>
    </View>
  );
}

const FLIGHT_PATHS: [Pt, Pt, Pt][] = [
  [{ x: -40, y: 600 }, { x: 150, y: 60 }, { x: 440, y: 250 }],
  [{ x: 430, y: 640 }, { x: 220, y: 80 }, { x: -50, y: 280 }],
  [{ x: -40, y: 420 }, { x: 200, y: 20 }, { x: 440, y: 460 }],
];
let flightCounter = 0;

/** One decorative shuttle flight across the screen when a screen opens. */
export function ScreenFlight() {
  const reduced = useReducedMotion();
  const [done, setDone] = useState(false);
  const [path] = useState(() => {
    flightCounter = (flightCounter + 1) % FLIGHT_PATHS.length;
    return FLIGHT_PATHS[flightCounter];
  });
  if (reduced || done) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 40 }]}>
      <ShuttleFlight
        from={path[0]}
        control={path[1]}
        to={path[2]}
        size={36}
        duration={640}
        onDone={() => setTimeout(() => setDone(true), 450)}
      />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Splash                                                               */
/* ------------------------------------------------------------------ */

function SplashLetter({ ch, index, accent }: { ch: string; index: number; accent: boolean }) {
  const y = useSharedValue(70);
  useEffect(() => {
    y.value = withDelay(420 + index * 45, withTiming(0, { duration: 560, easing: EMPHASIZED }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.Text
      style={[
        {
          fontFamily: fontFamilies.bold,
          fontSize: 56,
          lineHeight: 64,
          letterSpacing: -2,
          color: accent ? brand.accent : brand.text,
          includeFontPadding: false,
        },
        style,
      ]}
    >
      {ch}
    </Animated.Text>
  );
}

let splashShown = false;

/**
 * Launch splash: wordmark letters rise in, an orange bar draws, a tagline fades
 * up and a shuttle flies in. Leaves after 2.4s or on tap by sliding up.
 */
export function SplashOverlay({ onDone }: { onDone?: () => void }) {
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(() => !splashShown && !reduced);
  const slide = useSharedValue(0);
  const bar = useSharedValue(0);
  const tag = useSharedValue(0);
  const { height } = useWindowDimensions();

  const finish = () => {
    setVisible(false);
    onDone?.();
  };

  const leave = () => {
    if (slide.value !== 0) return;
    slide.value = withTiming(
      -height,
      { duration: 520, easing: Easing.bezier(0.3, 0, 0.8, 0.15) },
      (finished) => {
        if (finished) runOnJS(finish)();
      },
    );
  };

  useEffect(() => {
    if (!visible) {
      onDone?.();
      return;
    }
    splashShown = true;
    bar.value = withDelay(950, withTiming(1, { duration: 420, easing: STANDARD }));
    tag.value = withDelay(1100, withTiming(1, { duration: 400, easing: STANDARD }));
    const timer = setTimeout(leave, 2400);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const layerStyle = useAnimatedStyle(() => ({ transform: [{ translateY: slide.value }] }));
  const barStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: bar.value }] }));
  const tagStyle = useAnimatedStyle(() => ({
    opacity: tag.value,
    transform: [{ translateY: (1 - tag.value) * 8 }],
  }));

  if (!visible) return null;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 60, backgroundColor: brand.ink }, layerStyle]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Bỏ qua màn chào" onPress={leave} style={StyleSheet.absoluteFill}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: height * (340 / 844), alignItems: 'center', gap: 14 }}>
          <View style={{ flexDirection: 'row', overflow: 'hidden' }}>
            {'ShuttleGo'.split('').map((ch, i) => (
              <SplashLetter key={i} ch={ch} index={i} accent={i >= 7} />
            ))}
          </View>
          <Animated.View
            style={[
              { width: 72, height: 6, borderRadius: 999, backgroundColor: brand.accent, transformOrigin: 'left' },
              barStyle,
            ]}
          />
          <Animated.Text
            style={[{ fontFamily: fontFamilies.regular, fontSize: 16, lineHeight: 24, color: brand.muted }, tagStyle]}
          >
            Đặt sân cầu lông trong vài chạm
          </Animated.Text>
        </View>
        <ShuttleFlight
          from={{ x: -50, y: 760 }}
          control={{ x: 60, y: 150 }}
          to={{ x: 322, y: 318 }}
          size={44}
          duration={820}
          easing={Easing.bezier(0.3, 0, 0.15, 1)}
        />
      </Pressable>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Success celebration                                                  */
/* ------------------------------------------------------------------ */

function Ring({ delay, size }: { delay: number; size: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 900, easing: STANDARD }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({
    opacity: p.value === 0 ? 0 : 0.9 * (1 - p.value),
    transform: [{ scale: 1 + 1.8 * p.value }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', width: size, height: size, borderRadius: 999, borderWidth: 2, borderColor: brand.accent },
        style,
      ]}
    />
  );
}

function Spark({ index, delay }: { index: number; delay: number }) {
  const p = useSharedValue(0);
  const deg = index * 30 + 15;
  const dist = 96 + (index % 3) * 26;
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 820, easing: STANDARD }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({
    opacity: p.value === 0 ? 0 : 1 - p.value,
    transform: [{ rotate: `${deg}deg` }, { translateY: -dist * p.value }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: 4,
          height: 18,
          borderRadius: 4,
          backgroundColor: index % 2 ? brand.accent : '#1F1A17',
        },
        style,
      ]}
    />
  );
}

/**
 * The success badge: an orange check circle that pops in after a shuttle lands
 * on it, with two expanding rings and a burst of sparks.
 */
export function SuccessBadge({ size = 96, icon }: { size?: number; icon: ReactNode }) {
  const reduced = useReducedMotion();
  const LAND = reduced ? 0 : 900;
  const scale = useSharedValue(0);
  useEffect(() => {
    scale.value = withDelay(
      Math.max(0, LAND - 80),
      withSequence(
        withTiming(1.18, { duration: 312, easing: STANDARD }),
        withTiming(1, { duration: 208, easing: STANDARD }),
      ),
    );
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const popStyle = useAnimatedStyle(() => ({ opacity: scale.value > 0 ? 1 : 0, transform: [{ scale: scale.value }] }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {!reduced ? (
        <>
          <Ring delay={LAND} size={size} />
          <Ring delay={LAND + 180} size={size} />
          {Array.from({ length: 12 }, (_, i) => (
            <Spark key={i} index={i} delay={LAND} />
          ))}
        </>
      ) : null}
      <Animated.View
        style={[
          {
            width: size,
            height: size,
            borderRadius: 999,
            backgroundColor: brand.orange,
            alignItems: 'center',
            justifyContent: 'center',
          },
          popStyle,
        ]}
      >
        {icon}
      </Animated.View>
    </View>
  );
}

/** Delay (ms) to give content that should appear after the success badge lands. */
export function useCelebrationDelay() {
  return useReducedMotion() ? 0 : 1020;
}

/* ------------------------------------------------------------------ */
/* Typing dots                                                          */
/* ------------------------------------------------------------------ */

function Dot({ index, color }: { index: number; color: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(
      index * 150,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 300 }),
          withTiming(0, { duration: 300 }),
          withTiming(0, { duration: 400 }),
        ),
        -1,
      ),
    );
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({
    opacity: 0.4 + 0.6 * p.value,
    transform: [{ translateY: -5 * p.value }],
  }));
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 999, backgroundColor: color }, style]} />;
}

export function TypingDots({ color = '#6E625A' }: { color?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[0, 1, 2].map((i) => (
        <Dot key={i} index={i} color={color} />
      ))}
    </View>
  );
}
