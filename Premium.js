import { LinearGradient } from "expo-linear-gradient";
import React, { useState, useEffect, useRef } from "react";
import {
  Animated as A,
  View as V,
  Text,
  Pressable,
  Image,
  Platform,
  AccessibilityInfo,
  ActivityIndicator,
  StyleSheet,
  Modal,
  Easing,
} from "react-native";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";
const green = "#006851",
  ink = "#112e2b",
  white = "#fff",
  full = StyleSheet.absoluteFillObject;
const row = { flexDirection: "row", alignItems: "center", gap: 8 };
const native = Platform.OS !== "web";
const useValue = (n) => useRef(new A.Value(n)).current;
const tween = (v, toValue, duration = 270) =>
  A.timing(v, { toValue, duration, useNativeDriver: false });
export function tick(success = false) {
  if (native)
    (success
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.selectionAsync()
    ).catch(() => {});
}
function useReduce() {
  const [reduce, set] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(set)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", set);
    return () => sub.remove();
  }, []);
  return reduce;
}
export function useSaved(id) {
  const key = "fm:hearts:" + id;
  const [ids, set] = useState([]);
  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((v) => {
        if (v) set(JSON.parse(v));
      })
      .catch(() => {});
  }, [key]);
  function toggle(i) {
    const next = ids.includes(i) ? ids.filter((x) => x !== i) : [...ids, i];
    set(next);
    AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
    tick();
  }
  return [ids, toggle];
}
export function Heart({ on, action, name }) {
  const v = useValue(on ? 1 : 0),
    reduce = useReduce();
  useEffect(() => {
    const a = tween(v, on ? 1 : 0, reduce ? 0 : 430);
    a.start();
    return () => a.stop();
  }, [on, reduce]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={(on ? "Unsave " : "Save ") + name}
      accessibilityState={{ selected: on }}
      onPress={action}
      style={{
        position: "absolute",
        right: 10,
        top: 10,
        width: 44,
        height: 44,
        backgroundColor: white,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <A.View
        style={{
          transform: [
            {
              scale: v.interpolate({
                inputRange: [0, 0.55, 0.85, 1],
                outputRange: [1, 0.88, 1.25, 1],
              }),
            },
          ],
        }}
      >
        <Icon name="heart-outline" size={26} color={on ? "#dd405c" : ink} />
        <A.View
          style={{
            position: "absolute",
            bottom: 0,
            overflow: "hidden",
            width: 26,
            height: v.interpolate({ inputRange: [0, 1], outputRange: [0, 31] }),
          }}
        >
          <V style={{ position: "absolute", bottom: 0 }}>
            <Icon name="heart" size={26} color="#ee4764" />
          </V>
        </A.View>
      </A.View>
    </Pressable>
  );
}
export function Tabs({ pages, page, go }) {
  const target = Math.max(0, pages.indexOf(page)),
    x = useValue(target),
    reduce = useReduce();
  useEffect(() => {
    const a = tween(x, target, reduce ? 0 : 260);
    a.start();
    return () => a.stop();
  }, [target, reduce]);
  return (
    <V
      style={{
        flexDirection: "row",
        padding: 4,
        borderRadius: 28,
        backgroundColor: "#e2eee9",
        alignSelf: "flex-start",
      }}
    >
      <A.View
        style={{
          position: "absolute",
          top: 4,
          left: 4,
          bottom: 4,
          width: 90,
          borderRadius: 24,
          backgroundColor: green,
          transform: [{ translateX: A.multiply(x, 90) }],
        }}
      />
      {pages.map((p, i) => (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: p === page }}
          key={p}
          onPress={() => {
            if (p !== page) {
              tick();
              go(p);
            }
          }}
          style={{
            width: 90,
            minHeight: 42,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              fontSize: 14,
              fontWeight: "700",
              color: i === target ? white : ink,
            }}
          >
            {p}
          </Text>
        </Pressable>
      ))}
    </V>
  );
}
export function Skeleton() {
  const v = useValue(0.65),
    reduce = useReduce();
  useEffect(() => {
    if (reduce) return;
    const a = A.loop(A.sequence([tween(v, 1, 700), tween(v, 0.55, 700)]));
    a.start();
    return () => a.stop();
  }, [reduce]);
  return (
    <A.View
      accessibilityLabel="Loading FixMate"
      style={{
        padding: 22,
        paddingTop: 74,
        gap: 22,
        opacity: v,
        width: "100%",
        maxWidth: 1160,
        alignSelf: "center",
      }}
    >
      {[38, 48, 215, 95, 26, 190].map((height, i) => (
        <V
          key={i}
          style={{
            height,
            width: i === 0 ? "26%" : i === 1 ? "48%" : i === 4 ? "38%" : "100%",
            borderRadius: 20,
            backgroundColor: "#d5e7e0",
          }}
        />
      ))}
    </A.View>
  );
}
function Wheel({ digit, size, reduce }) {
  const y = useValue(0),
    height = Math.ceil(size * 1.32);
  useEffect(() => {
    const a = tween(y, -height * Number(digit), reduce ? 0 : 480);
    a.start();
    return () => a.stop();
  }, [digit, reduce, height]);
  return (
    <V style={{ height, overflow: "hidden" }}>
      <A.View style={{ transform: [{ translateY: y }] }}>
        {Array.from("0123456789").map((n) => (
          <Text
            key={n}
            style={{
              fontSize: size,
              lineHeight: height,
              height,
              fontWeight: "700",
              color: ink,
              textAlign: "center",
              fontVariant: ["tabular-nums"],
            }}
          >
            {n}
          </Text>
        ))}
      </A.View>
    </V>
  );
}
export function Roll({ value, prefix = "", suffix = "", size = 16 }) {
  const reduce = useReduce(),
    style = { fontSize: size, fontWeight: "700", color: ink };
  return (
    <V
      accessible
      accessibilityLabel={prefix + value + suffix}
      style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap" }}
    >
      {!!prefix && <Text style={style}>{prefix}</Text>}
      {String(value)
        .split("")
        .map((n, i) => (
          <Wheel
            key={String(value).length - i}
            digit={n}
            size={size}
            reduce={reduce}
          />
        ))}
      {!!suffix && <Text style={style}>{suffix}</Text>}
    </V>
  );
}
export function Photo({ index, ratio = 2.1, style }) {
  return (
    <V
      style={[
        {
          width: "100%",
          aspectRatio: ratio,
          overflow: "hidden",
          borderRadius: 16,
          backgroundColor: "#d8e5df",
        },
        style,
      ]}
    >
      <Image
        accessible={false}
        source={require("./assets/services.png")}
        resizeMode="stretch"
        style={{
          position: "absolute",
          width: "312%",
          height: 208 * ratio + "%",
          left: -2 - 104 * (index % 3) + "%",
          top: 50 - 52 * ratio - 104 * ratio * Math.floor(index / 3) + "%",
        }}
      />
    </V>
  );
}
export function Hero({ compact = false, portrait = false }) {
  return (
    <V
      pointerEvents="none"
      style={{ ...full, overflow: "hidden", backgroundColor: "#063e39" }}
    >
      <Image
        source={require("./assets/hero.png")}
        resizeMode="cover"
        style={{
          position: "absolute",
          top: 0,
          ...(portrait
            ? { width: "202%", aspectRatio: 2, right: "-41%" }
            : compact
              ? { width: "126%", height: "100%", right: 0 }
              : { width: "71%", aspectRatio: 2, right: 0, minHeight: "100%" }),
        }}
      />
      {portrait ? (
        <V
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            width: "100%",
            aspectRatio: 1 / 1.01,
          }}
        >
          <LinearGradient
            style={full}
            colors={["#063e3900", "#063e3922", "#063e39"]}
            locations={[0, 0.4, 1]}
          />
        </V>
      ) : (
        <LinearGradient
          style={full}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          colors={
            compact
              ? ["#062e29f5", "#063932ad", "#05383030"]
              : ["#063e39", "#063e39", "#063e3900"]
          }
          locations={[0, compact ? 0.45 : 0.31, compact ? 1 : 0.73]}
        />
      )}
    </V>
  );
}
export function Tilt({ children, style }) {
  const last = useRef(null),
    x = useValue(0),
    reduce = useReduce();
  function move(e) {
    if (reduce) return;
    const now = Date.now(),
      p = e.nativeEvent.pageX ?? e.nativeEvent.clientX;
    if (!Number.isFinite(p)) return;
    if (last.current) {
      const velocity =
        (p - last.current.p) / Math.max(8, now - last.current.now);
      x.setValue(Math.max(-1, Math.min(1, velocity * 0.55)));
      A.spring(x, { toValue: 0, friction: 8, useNativeDriver: false }).start();
    }
    last.current = { p, now };
  }
  return (
    <A.View
      onPointerMove={move}
      onTouchMove={native ? move : undefined}
      style={[
        style,
        {
          transform: [
            { perspective: 850 },
            {
              rotateY: x.interpolate({
                inputRange: [-1, 1],
                outputRange: ["-5deg", "5deg"],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </A.View>
  );
}
export function Flight({ origin, destination, index, done }) {
  const [end, set] = useState(null),
    v = useValue(0),
    reduce = useReduce();
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      destination.current?.measureInWindow((x, y, w, h) => {
        if (w && h) set({ x, y, w, h });
      }),
    );
    const timer = setTimeout(done, 750);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, []);
  useEffect(() => {
    if (!end) return;
    const a = tween(v, 1, reduce ? 0 : 365);
    a.start(({ finished }) => {
      if (finished) done();
    });
    return () => a.stop();
  }, [end, reduce]);
  if (!end || reduce) return null;
  const at = (k) =>
    v.interpolate({ inputRange: [0, 1], outputRange: [origin[k], end[k]] });
  return (
    <A.View
      pointerEvents="none"
      style={{
        position: "absolute",
        zIndex: 40,
        left: at("x"),
        top: at("y"),
        width: at("w"),
        height: at("h"),
      }}
    >
      <Photo
        index={index}
        style={{ height: "100%", aspectRatio: undefined }}
        ratio={2.1}
      />
    </A.View>
  );
}
export function Confirm({ price, summary, disabled, submit, onRecede }) {
  const [busy, B] = useState(false),
    [review, R] = useState(false),
    fill = useValue(0),
    morph = useValue(0),
    [buttonWidth, measure] = useState(0),
    reduce = useReduce(),
    lock = useRef(false);
  useEffect(() => {
    const a = tween(morph, busy ? 1 : 0, reduce ? 0 : 240);
    a.start();
    return () => a.stop();
  }, [busy, reduce]);
  function modal(open) {
    R(open);
    onRecede(open);
  }
  async function send() {
    if (lock.current || disabled) return;
    lock.current = true;
    modal(false);
    B(true);
    fill.setValue(1);
    try {
      if (await submit()) tick(true);
    } finally {
      B(false);
      lock.current = false;
      fill.setValue(0);
    }
  }
  function start() {
    if (!lock.current) {
      tick();
      fill.setValue(0);
      A.timing(fill, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();
    }
  }
  function release() {
    if (!lock.current) tween(fill, 0, reduce ? 0 : 130).start();
  }
  return (
    <V
      onLayout={(e) => measure(e.nativeEvent.layout.width)}
      style={{ gap: 6, alignItems: "center" }}
    >
      {!!disabled && (
        <Text style={{ color: "#596e72", fontSize: 14 }}>{disabled}</Text>
      )}
      <A.View
        style={{
          width: buttonWidth
            ? morph.interpolate({
                inputRange: [0, 1],
                outputRange: [buttonWidth, 58],
              })
            : "100%",
          borderRadius: morph.interpolate({
            inputRange: [0, 1],
            outputRange: [16, 29],
          }),
          backgroundColor: disabled && !busy ? "#607771" : "#054b40",
          overflow: "hidden",
        }}
      >
        <A.View
          pointerEvents="none"
          style={{
            ...full,
            right: undefined,
            backgroundColor: "#008963",
            width: fill.interpolate({
              inputRange: [0, 1],
              outputRange: ["0%", "100%"],
            }),
          }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hold to confirm booking"
          disabled={busy || !!disabled}
          onPressIn={start}
          onPressOut={release}
          delayLongPress={900}
          onLongPress={send}
          style={{ height: 56, alignItems: "center", justifyContent: "center" }}
        >
          {busy ? (
            <ActivityIndicator color={white} />
          ) : (
            <Text
              selectable={false}
              style={{ color: white, fontWeight: "700", fontSize: 16 }}
            >
              Hold to confirm · ₹{price}
            </Text>
          )}
        </Pressable>
      </A.View>
      <Pressable
        accessibilityRole="button"
        disabled={busy || !!disabled}
        onPress={() => modal(true)}
        style={{ padding: 12 }}
      >
        <Text style={{ fontWeight: "600", color: green }}>
          {busy ? "Sending booking request…" : "Review and confirm with a tap"}
        </Text>
      </Pressable>
      <Modal
        transparent
        visible={review}
        animationType={reduce ? "none" : "fade"}
        onRequestClose={() => modal(false)}
      >
        <V
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            padding: 22,
            backgroundColor: "#06282499",
          }}
        >
          <V
            style={{
              padding: 24,
              borderRadius: 24,
              width: "100%",
              maxWidth: 440,
              backgroundColor: white,
              gap: 18,
            }}
          >
            <Text style={{ fontSize: 24, color: ink, fontWeight: "800" }}>
              Review visit
            </Text>
            <Text style={{ color: ink, fontSize: 16, lineHeight: 25 }}>
              {summary}
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={!!disabled}
              onPress={send}
              style={{ padding: 16, borderRadius: 14, backgroundColor: green }}
            >
              <Text
                style={{ color: white, textAlign: "center", fontWeight: "700" }}
              >
                Confirm booking · ₹{price}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => modal(false)}
              style={{ padding: 12 }}
            >
              <Text style={{ color: green, textAlign: "center" }}>Go back</Text>
            </Pressable>
          </V>
        </V>
      </Modal>
    </V>
  );
}
export function Stack({ children, recede }) {
  const v = useValue(0),
    reduce = useReduce();
  useEffect(() => {
    const a = tween(v, recede ? 1 : 0, reduce ? 0 : 245);
    a.start();
    return () => a.stop();
  }, [recede, reduce]);
  return (
    <A.View
      style={{
        flex: 1,
        backgroundColor: "#f6f9f8",
        overflow: "hidden",
        borderRadius: A.multiply(v, 28),
        transform: [
          {
            scale: v.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0.94],
            }),
          },
          { translateY: A.multiply(v, -10) },
        ],
      }}
    >
      {children}
    </A.View>
  );
}
