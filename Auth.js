import { Hero, Skeleton } from "./Premium";
import { Fields, blank, valid } from "./Listing";
import { Rise } from "./Motion";
import { useWindowDimensions } from "react-native";
import "react-native-url-polyfill/auto";
import React, { useState, useEffect } from "react";
import {
  Platform,
  AppState,
  ScrollView,
  Text,
  TextInput,
  Pressable,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, processLock } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
export const client =
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url) &&
  key?.startsWith("sb_publishable_")
    ? createClient(url, key, {
        auth: {
          storage: AsyncStorage,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          lock: processLock,
        },
      })
    : null;

export default function Auth({ children }) {
  const [user, U] = useState(undefined),
    [profile, P] = useState(null),
    [error, E] = useState(""),
    [retry, R] = useState(0);
  useEffect(() => {
    if (!client) return;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      U(session?.user ?? null);
      if (!session) {
        P(null);
        E("");
      }
    });
    const listener =
      Platform.OS !== "web" &&
      AppState.addEventListener("change", (state) =>
        state === "active"
          ? client.auth.startAutoRefresh()
          : client.auth.stopAutoRefresh(),
      );
    return () => {
      subscription.unsubscribe();
      if (listener) listener.remove();
    };
  }, []);
  useEffect(() => {
    if (!user) return;
    let active = true;
    E("");
    client
      .from("profiles")
      .select("id,full_name,role,technician_verified")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (
          error ||
          !data ||
          !["customer", "technician", "admin"].includes(data.role)
        )
          E(
            error?.message ||
              "Profile missing. Check the signup trigger and profile policies.",
          );
        else P(data);
      });
    return () => {
      active = false;
    };
  }, [user?.id, retry]);
  async function logout() {
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) {
      P(null);
      E(error.message);
    }
  }
  const wide = useWindowDimensions().width >= 820;
  if (client && user === undefined) return <Skeleton />;
  if (user && profile?.id === user.id)
    return children(profile, user.email, logout);
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        paddingHorizontal: 18,
        paddingVertical: 54,
        backgroundColor: "#edf7f3",
      }}
    >
      <Rise
        style={{
          alignSelf: "center",
          width: "100%",
          maxWidth: wide ? 930 : 440,
          flexDirection: wide ? "row" : "column",
          borderRadius: 26,
          overflow: "hidden",
          backgroundColor: "white",
        }}
      >
        <View
          style={{
            backgroundColor: "#063e39",
            padding: wide ? 36 : 22,
            justifyContent: "flex-end",
            gap: wide ? 24 : 10,
            ...(wide ? { flex: 1 } : {}),
          }}
        >
          <Hero compact portrait={wide} />
          <View style={{ height: wide ? 160 : 38 }} />
          <Text style={{ color: "#a6f2ce", fontWeight: "800", fontSize: 23 }}>
            FixMate
          </Text>

          <Text
            style={{
              fontSize: wide ? 36 : 23,
              fontWeight: "800",
              color: "white",
              letterSpacing: -0.8,
            }}
          >
            Home repairs, made simple.
          </Text>
          {wide && (
            <Text style={{ color: "#caeee1", lineHeight: 24, fontSize: 16 }}>
              Find local professionals, choose a time and follow your booking
              from start to finish.
            </Text>
          )}
        </View>
        <View
          style={{
            width: wide ? "50%" : "100%",
            justifyContent: "center",
            alignSelf: "center",
            backgroundColor: "white",
            padding: 24,
            borderRadius: 22,
            gap: 16,
          }}
        >
          {!client ? (
            <Text>
              Set EXPO_PUBLIC_SUPABASE_URL and
              EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env and restart Expo.
            </Text>
          ) : user === null ? (
            <Login />
          ) : error ? (
            <>
              <Text>{error}</Text>
              <Button label="Retry" action={() => R(retry + 1)} />
              <Button label="Sign out" action={logout} />
            </>
          ) : (
            <Text>Loading account…</Text>
          )}
        </View>
      </Rise>
    </ScrollView>
  );
}
function Button({ label, action, light, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={action}
      style={({ pressed }) => ({
        padding: 14,
        borderRadius: 12,
        backgroundColor: light ? "#edf7f3" : "#00765d",
        opacity: disabled ? 0.6 : pressed ? 0.78 : 1,
      })}
    >
      <Text
        style={{
          textAlign: "center",
          fontWeight: "700",
          color: light ? "#00765d" : "white",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
function Login() {
  const [signup, S] = useState(false),
    [visible, show] = useState(false),
    [name, N] = useState(""),
    [email, M] = useState(""),
    [password, W] = useState(""),
    [role, T] = useState("customer"),
    [listing, setListing] = useState(blank),
    [busy, B] = useState(false),
    [note, A] = useState("");
  async function submit() {
    if (!email.trim() || !password || (signup && !name.trim()))
      return A("Please complete all fields.");
    if (signup && role === "technician" && !valid(listing))
      return A(
        "Choose a service, enter your area and a visit fee from 1 to 99,999 rupees.",
      );
    B(true);
    A("");
    try {
      const credentials = { email: email.trim(), password };
      const { data, error } = signup
        ? await client.auth.signUp({
            ...credentials,
            options: {
              data: {
                full_name: name.trim(),
                role,
                ...(role === "technician"
                  ? { ...listing, area: listing.area.trim() }
                  : {}),
              },
            },
          })
        : await client.auth.signInWithPassword(credentials);
      if (error) throw error;
      if (signup && !data.session) {
        S(false);
        W("");
        A(
          "Check your inbox for a confirmation link, then return here to sign in.",
        );
      }
    } catch (e) {
      if (
        e.code === "over_email_send_rate_limit" ||
        /email rate limit/i.test(e.message)
      ) {
        A(
          "Supabase cannot send another email right now. If you already confirmed your account, use Sign in. Otherwise check your inbox or wait before trying again.",
        );
      } else if (e.code === "email_not_confirmed") {
        A("Open the confirmation link in your email, then sign in here.");
      } else {
        A(e.message);
      }
    } finally {
      B(false);
    }
  }
  const style = {
    borderWidth: 1,
    borderColor: "#cdded8",
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: "#122c35",
  };
  return (
    <>
      <Text style={{ fontSize: 22, fontWeight: "700" }}>
        {signup ? "Create your account" : "Welcome back"}
      </Text>
      {!signup && <Text>Sign in to manage your service visits.</Text>}
      {signup && (
        <>
          <TextInput
            style={style}
            maxLength={80}
            placeholder="Full name"
            value={name}
            onChangeText={N}
          />
          <Text>Account type</Text>
          {["customer", "technician"].map((r) => (
            <Button
              key={r}
              label={r === "customer" ? "Customer" : "Technician"}
              light={role !== r}
              action={() => T(r)}
            />
          ))}
          {role === "technician" && <Fields value={listing} set={setListing} />}
        </>
      )}
      <TextInput
        style={style}
        placeholder="Email address"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
        value={email}
        onChangeText={M}
      />
      <TextInput
        style={style}
        placeholder="Password"
        secureTextEntry={!visible}
        autoComplete={signup ? "new-password" : "current-password"}
        value={password}
        onChangeText={W}
      />
      <Pressable accessibilityRole="button" onPress={() => show(!visible)}>
        <Text
          style={{ color: "#00765d", fontWeight: "600", paddingVertical: 5 }}
        >
          {visible ? "Hide password" : "Show password"}
        </Text>
      </Pressable>
      {!!note && <Text accessibilityLiveRegion="polite">{note}</Text>}
      <Button
        disabled={busy}
        label={busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
        action={submit}
      />
      <Button
        disabled={busy}
        light
        label={
          signup ? "Already registered? Sign in" : "New to FixMate? Sign up"
        }
        action={() => {
          show(false);
          S(!signup);
          A("");
          W("");
        }}
      />
    </>
  );
}
