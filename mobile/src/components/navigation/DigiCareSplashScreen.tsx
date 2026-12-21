import { useEffect, useRef } from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { COLORS } from "@/theme/tokens";

export function DigiCareSplashScreen() {
  const logoScale = useRef(new Animated.Value(0.82)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(12)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const barProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(140),
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 380,
            useNativeDriver: true,
          }),
          Animated.timing(textTranslateY, {
            toValue: 0,
            duration: 380,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.timing(barProgress, {
        toValue: 1,
        duration: 1100,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: false,
      }),
    ]).start();
  }, [logoScale, logoOpacity, textTranslateY, textOpacity, barProgress]);

  const progressWidth = barProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ["12%", "100%"],
  });

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Decorative subtle navy rings */}
      <View style={styles.ringOuter} />
      <View style={styles.ringInner} />

      <View style={styles.center}>
        <Animated.View
          style={[
            styles.logoFrame,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Image
            source={require("../../../assets/images/splash-icon.png")}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.textBlock,
            {
              opacity: textOpacity,
              transform: [{ translateY: textTranslateY }],
            },
          ]}
        >
          <Text style={styles.brand}>DigiCare</Text>
          <Text style={styles.tagline}>
            Work Order & IT Asset Management
          </Text>
        </Animated.View>

        <View style={styles.progressTrack}>
          <Animated.View
            style={[styles.progressFill, { width: progressWidth }]}
          />
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>SRT Corp · Digital Team</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  ringOuter: {
    position: "absolute",
    width: 440,
    height: 440,
    borderRadius: 220,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
  },
  ringInner: {
    position: "absolute",
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  center: {
    alignItems: "center",
    gap: 18,
  },
  logoFrame: {
    width: 108,
    height: 108,
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.22)",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 10,
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  textBlock: {
    alignItems: "center",
    gap: 4,
  },
  brand: {
    fontSize: 30,
    fontWeight: "900",
    color: "#ffffff",
    letterSpacing: -0.6,
  },
  tagline: {
    fontSize: 13,
    fontWeight: "600",
    color: "rgba(238,243,249,0.78)",
  },
  progressTrack: {
    width: 140,
    height: 4,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.16)",
    overflow: "hidden",
    marginTop: 8,
  },
  progressFill: {
    height: "100%",
    borderRadius: 99,
    backgroundColor: "#ffffff",
  },
  footer: {
    position: "absolute",
    bottom: 42,
  },
  footerText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "rgba(255,255,255,0.52)",
    letterSpacing: 0.5,
  },
});
