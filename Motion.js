import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Platform,
  View,
  Text,
  BackHandler,
} from "react-native";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";

export function Rise({ children, style, delay = 0 }) {
  const progress = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let live = true;
    const run = (reduce) => {
      if (!live) return;
      progress.stopAnimation();
      if (reduce) {
        progress.setValue(1);
        return;
      }
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: 280,
        delay,
        useNativeDriver: Platform.OS !== "web",
      }).start();
    };
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", run);
    AccessibilityInfo.isReduceMotionEnabled()
      .then(run)
      .catch(() => {});
    return () => {
      live = false;
      sub?.remove();
      progress.stopAnimation();
    };
  }, []);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0.45, 1],
          }),
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [13, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export function Workshop() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: 256, height: 174, alignSelf: "center" }}
    >
      <View
        style={{
          position: "absolute",
          left: 46,
          top: 4,
          width: 166,
          height: 166,
          borderRadius: 90,
          backgroundColor: "#226558",
        }}
      />
      <View
        style={{
          position: "absolute",
          left: 68,
          top: 20,
          transform: [{ rotate: "-9deg" }],
        }}
      >
        <Icon name="home-variant" size={138} color="#ffcf71" />
      </View>
      <View style={{ position: "absolute", left: 111, top: 75 }}>
        <Icon name="hammer-wrench" size={51} color="#113f37" />
      </View>
      {["flash", "water", "snowflake"].map((name, i) => (
        <Rise
          key={name}
          delay={80 + i * 80}
          style={{
            position: "absolute",
            left: [17, 188, 34][i],
            top: [35, 85, 113][i],
            backgroundColor: ["#fff4ca", "#c3edff", "#d4ffeb"][i],
            padding: 12,
            borderRadius: 18,
          }}
        >
          <Icon name={name} color="#074c43" size={26} />
        </Rise>
      ))}
      <View style={{ position: "absolute", right: 38, top: 12 }}>
        <Icon name="creation" size={28} color="#aeefd3" />
      </View>
    </View>
  );
}

export function usePages(home, clear) {
  const [stack, set] = useState([home]);
  const page = stack[stack.length - 1];
  const session = useRef(Math.random().toString(36)).current;
  const web = Platform.OS === "web" && typeof window !== "undefined";
  function back() {
    if (stack.length === 1) return false;
    if (
      web &&
      window.history.state?.fm === session &&
      window.history.state.depth > 1
    )
      window.history.back();
    else {
      set(stack.slice(0, -1));
      clear();
    }
    return true;
  }
  function go(next, replace = false) {
    if (next === page) return;
    const base = replace ? stack.slice(0, -1) : stack;
    const pages = [...base, next];
    if (web)
      window.history[replace ? "replaceState" : "pushState"](
        { fm: session, pages, depth: pages.length },
        "",
      );
    set(pages);
    clear();
  }
  useEffect(() => {
    if (!web) return;
    window.history.replaceState({ fm: session, pages: [home], depth: 1 }, "");
    function pop(e) {
      set(e.state?.fm === session ? e.state.pages : [home]);
      clear();
    }
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", back);
    return () => sub.remove();
  }, [stack]);
  return { page, go, back, previous: stack[stack.length - 2] };
}
