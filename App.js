import {
  Stack,
  Confirm,
  Roll,
  Photo,
  Hero,
  Flight,
  Tilt,
  Heart,
  useSaved,
  Tabs,
  Skeleton,
  tick,
} from "./Premium";
import { Rise, usePages } from "./Motion";
import React, { useState, useEffect } from "react";
import {
  View as V,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  useWindowDimensions,
  Platform,
  StatusBar,
} from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { Listing, services } from "./Listing";
import * as Picker from "expo-image-picker";

const navy = "#122c35",
  green = "#00765d",
  gray = "#596e72",
  mint = "#dff6ed",
  white = "#fff";
const colors = [
  "#fff0c6",
  "#dceafe",
  "#d5f5ef",
  "#ffe2ce",
  "#e8e2ff",
  "#fce1ec",
];
const stages = [
  "Requested",
  "Confirmed",
  "On the way",
  "In progress",
  "Completed",
];
const roles = ["Customer", "Technician", "Admin"];
const row = { flexDirection: "row", alignItems: "center", gap: 10 },
  wrap = { ...row, flexWrap: "wrap" },
  box = {
    backgroundColor: white,
    borderRadius: 18,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: "#dfe9e6",
    ...Platform.select({
      web: { boxShadow: "0 4px 18px rgba(17,66,55,0.055)" },
      android: { elevation: 2 },
    }),
  };
function T({ children, size = 15, c = navy, b, style }) {
  return (
    <Text
      style={[
        { fontSize: size, color: c, fontWeight: b ? "700" : "400" },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
function I({ n, s = 22, c = green }) {
  return <Icon name={n} size={s} color={c} />;
}
function B({ children, on, light, icon, style }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={on}
      style={({ pressed, hovered }) => [
        {
          ...row,
          justifyContent: "center",

          borderRadius: 12,
          paddingHorizontal: 14,
          minHeight: 44,
          opacity: pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
          backgroundColor: hovered
            ? light
              ? "#c5f1df"
              : "#005b49"
            : light
              ? mint
              : green,
        },
        style,
      ]}
    >
      {icon && <I n={icon} c={light ? green : white} />}
      <T b size={14} c={light ? green : white}>
        {children}
      </T>
    </Pressable>
  );
}
function Field({ hint, value, set }) {
  return (
    <TextInput
      placeholder={hint}
      placeholderTextColor={gray}
      value={value}
      onChangeText={set}
      style={{
        backgroundColor: white,
        color: navy,
        fontSize: 16,
        borderRadius: 12,
        padding: 13,
        borderWidth: 1,
        borderColor: "#d4e2df",
        flexGrow: 1,
        minWidth: 120,
      }}
    />
  );
}
import Auth, { client } from "./Auth";
const indiaNow = () => new Date(Date.now() + 19800000);
const isoDay = (d) =>
  new Date(indiaNow().getTime() + 86400000 * d).toISOString().slice(0, 10);
const displayDate = (iso) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const date = (d) => displayDate(isoDay(d));
export default function App() {
  return (
    <Auth>
      {(profile, email, logout) => (
        <Marketplace
          key={profile.id}
          profile={profile}
          email={email}
          logout={logout}
        />
      )}
    </Auth>
  );
}
function Marketplace({ profile, email, logout }) {
  const role = ["customer", "technician", "admin"].indexOf(profile.role);
  const [saved, toggleSave] = useSaved(profile.id);
  const [origin, fly] = useState(null),
    [recede, push] = useState(false);
  const destination = React.useRef(null),
    sources = React.useRef({}),
    scroll = React.useRef(null);
  const serial = React.useRef(0),
    writing = React.useRef(false);
  const { width } = useWindowDimensions(),
    wide = width > 760;
  const [db, D] = useState(null),
    [q, Q] = useState(""),
    [cat, C] = useState(-1),
    [id, J] = useState(),
    [tech, F] = useState(null),
    [day, Y] = useState(1),
    [slot, S] = useState("10 AM"),
    [address, A] = useState(""),
    [msg, M] = useState(""),
    [stars, H] = useState(5),
    [area, L] = useState("All areas"),
    [problem, fail] = useState(""),
    [note, N] = useState("");
  const { page, go, back, previous } = usePages(
    ["Explore", "Bookings", "Dashboard"][role],
    () => {
      M("");
      N("");
      H(5);
    },
  );

  async function refresh() {
    const seq = ++serial.current;
    const { data, error } = await client.rpc("fixmate_market", {
      action: "read",
      payload: {
        id: page === "Details" ? id : null,
        provider: page === "Schedule" ? tech : null,
      },
    });
    if (seq !== serial.current) return;
    if (error) {
      fail(
        error.code === "PGRST202"
          ? "Marketplace setup required. Run fixmate-marketplace.sql in Supabase SQL Editor."
          : error.message,
      );
      return;
    }
    fail("");
    D({ ...data, loadedFor: page === "Schedule" ? tech : null });
  }
  useEffect(() => {
    refresh();
    const timer = setInterval(() => {
      if (!writing.current) refresh();
    }, 10000);
    return () => {
      clearInterval(timer);
      serial.current++;
    };
  }, [page, id, tech]);
  async function write(action, payload) {
    if (writing.current) return false;
    writing.current = true;
    N("");
    try {
      const { data, error } = await client.rpc("fixmate_market", {
        action,
        payload,
      });
      if (error) {
        N(error.message);
        await refresh();
        return false;
      }
      await refresh();
      return data;
    } catch (e) {
      N(e.message);
      return false;
    } finally {
      writing.current = false;
    }
  }
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    push(false);
    if (page !== "Schedule") fly(null);
  }, [page]);
  if (!db && !problem) return <Skeleton />;
  if (!db)
    return (
      <V style={{ ...box, marginTop: 70 }}>
        <T>{problem || "Loading marketplace…"}</T>
        {!!problem && (
          <>
            <B on={refresh}>Retry</B>
            <B light on={logout}>
              Sign out
            </B>
          </>
        )}
      </V>
    );
  const jobs = db.jobs,
    job = jobs.find((x) => x.id === id),
    providers = db.providers,
    selected = providers.find((x) => x.id === tech),
    mine = providers.find((x) => x.id === profile.id);
  function save(ch) {
    return write("settings", ch);
  }
  function edit(ch) {
    const key = ch.Before ? "Before" : "After";
    const action = ch.status
      ? "advance"
      : ch.cancel
        ? "cancel"
        : ch.paid
          ? "demo_pay"
          : ch.review
            ? "review"
            : ch.complaint
              ? "complain"
              : ch.resolved
                ? "resolve"
                : ch.chat
                  ? "chat"
                  : "photo";
    return write(action, {
      id,
      status: ch.status,
      stars: ch.stars,
      key,
      message: ch.review || ch.complaint || ch[key] || msg,
    });
  }
  async function photo(k) {
    try {
      let r = await Picker.launchImageLibraryAsync({
        base64: true,
        quality: 0.25,
        allowsEditing: true,
      });
      if (!r.canceled) {
        let a = r.assets[0];
        if (a.base64.length > 900000) return N("Choose a smaller photo.");
        edit({
          [k]: "data:" + (a.mimeType || "image/jpeg") + ";base64," + a.base64,
        });
      }
    } catch {
      N("Could not load this image.");
    }
  }
  const words = [
    "wire socket light power switch fan",
    "tap leak water drain toilet sink",
    "cooling ac air conditioner cold",
    "door wood furniture shelf",
    "car bike engine tyre",
    "dust floor sofa kitchen",
  ];

  const results = providers.filter((p) => {
    if (page === "Saved") return saved.includes(p.id);
    const k = services.indexOf(p.specialty);
    const search = [
      p.name,
      p.area,
      p.specialty,
      words[k],
      [
        "electrician",
        "plumber",
        "ac technician",
        "carpenter",
        "mechanic",
        "cleaner",
      ][k],
    ]
      .join(" ")
      .toLowerCase();
    return (
      (area === "All areas" || area === p.area) &&
      (cat < 0 || cat === k) &&
      (!q.trim() ||
        q
          .trim()
          .toLowerCase()
          .split(/\s+/)
          .some((w) => search.includes(w)))
    );
  });
  function title(t) {
    return (
      <T b size={23}>
        {t}
      </T>
    );
  }

  function person(p) {
    const name =
      (role === 1 && p.customer_name ? p.customer_name : p.name) ||
      "FixMate member";
    return (
      <V style={row}>
        <V
          style={{
            backgroundColor: colors[services.indexOf(p.specialty)],
            width: 52,
            height: 52,
            borderRadius: 26,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <T b size={19}>
            {name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0])
              .join("")
              .toUpperCase()}
          </T>
        </V>
        <V style={{ flex: 1, gap: 5 }}>
          <V style={row}>
            <T b size={17} style={{ flexShrink: 1 }}>
              {name}
            </T>
            {p.verified && <I n="check-decagram" s={17} />}
          </V>
          <T c={gray}>
            {p.specialty}
            {p.area ? " · " + p.area : ""}
            {role === 2 && p.customer_name
              ? " · Customer " + p.customer_name
              : ""}
          </T>
        </V>
      </V>
    );
  }
  const times =
    db.loadedFor !== tech
      ? []
      : ["10 AM", "12 PM", "3 PM", "6 PM"].filter(
          (t, i) =>
            (day !== 0 || [10, 12, 15, 18][i] > indiaNow().getUTCHours()) &&
            !db.busy.some((x) => x.day === isoDay(day) && x.slot === t),
        );
  async function book() {
    if (!times.includes(slot)) return N("Select an available time.");
    if (address.trim().length < 3) return N("Enter your street address.");
    const key = await write("book", {
      id: tech,
      price: selected.price,
      specialty: selected.specialty,
      area: selected.area,
      address: address.trim(),
      day: isoDay(day),
      slot,
    });
    if (key) {
      J(key);
      A("");
      go("Details", true);
      return true;
    }
  }
  const paid = db.jobs.filter((x) => x.paid);
  const home = role === 0 ? "Explore" : role === 1 ? "Bookings" : "Dashboard";
  return (
    <V
      style={{
        flex: 1,
        backgroundColor: "#073932",
        paddingTop: Platform.OS === "web" ? 0 : 48,
      }}
    >
      <StatusBar barStyle="light-content" />
      <Stack recede={recede}>
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 70 }}
        >
          <V style={{ backgroundColor: white }}>
            <V
              style={{
                ...wrap,
                width: "100%",
                maxWidth: 1160,
                alignSelf: "center",
                padding: 18,
                justifyContent: "space-between",
              }}
            >
              <Pressable onPress={() => go(home)} style={row}>
                <V
                  style={{
                    padding: 8,
                    backgroundColor: green,
                    borderRadius: 12,
                  }}
                >
                  <I n="hammer-wrench" c={white} />
                </V>
                <T b size={25}>
                  FixMate
                </T>
              </Pressable>
              <V style={row}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Refresh"
                  onPress={refresh}
                  style={{ padding: 9 }}
                >
                  <I n="refresh" />
                </Pressable>
                <B light on={() => go("Account")} icon="account-circle-outline">
                  {roles[role]}
                </B>
              </V>
            </V>
          </V>
          <Rise
            style={{
              width: "100%",
              maxWidth: ["Schedule", "Details", "Account", "Area"].includes(
                page,
              )
                ? 780
                : 1160,
              alignSelf: "center",
              padding: wide ? 24 : 16,
              gap: 20,
            }}
          >
            <V style={{ ...wrap, justifyContent: "space-between" }}>
              {previous && (
                <B icon="arrow-left" light on={back}>
                  Back
                </B>
              )}
              {["Explore", "Saved", "Bookings", "Dashboard"].includes(page) && (
                <Tabs
                  pages={
                    role === 0
                      ? ["Explore", "Saved", "Bookings"]
                      : [...new Set([home, "Bookings"])]
                  }
                  page={page}
                  go={go}
                />
              )}
              {role === 0 && page === "Explore" && (
                <B icon="map-marker-outline" light on={() => go("Area")}>
                  {area}
                </B>
              )}
            </V>
            {!!problem && <T c="#a34216">{problem}</T>}
            {!!note && (
              <T c="#a34216" b>
                {note}
              </T>
            )}
            {(page === "Explore" || page === "Saved") && (
              <React.Fragment key={page}>
                {page === "Explore" && (
                  <>
                    <V
                      style={{
                        backgroundColor: "#063e39",
                        borderRadius: 24,
                        padding: wide ? 38 : 21,
                        minHeight: wide ? 300 : 244,
                        justifyContent: "center",
                        gap: 17,
                        overflow: "hidden",
                      }}
                    >
                      <Hero compact={width < 920} />
                      <T b c="#93e3c0" size={12} style={{ letterSpacing: 2 }}>
                        {area.toUpperCase()} · HOME SERVICES
                      </T>
                      <T b size={wide ? 44 : 30} c={white}>
                        What needs fixing?
                      </T>
                      <V
                        style={{
                          ...row,
                          maxWidth: 465,
                          backgroundColor: white,
                          paddingLeft: 13,
                          borderRadius: 13,
                        }}
                      >
                        <I n="magnify" />
                        <V style={{ flex: 1 }}>
                          <Field
                            hint="Try “leaking tap” or “AC”"
                            value={q}
                            set={(v) => {
                              Q(v);
                              C(-1);
                            }}
                          />
                        </V>
                        {!!q && (
                          <B light on={() => Q("")}>
                            ×
                          </B>
                        )}
                      </V>
                    </V>
                    <V style={{ ...wrap, justifyContent: "space-between" }}>
                      {services.map((s, i) => (
                        <Pressable
                          key={s}
                          accessibilityRole="button"
                          accessibilityState={{ selected: cat === i }}
                          onPress={() => {
                            Q("");
                            tick();
                            C(cat === i ? -1 : i);
                          }}
                          style={{
                            ...box,
                            width: wide ? "15%" : width < 350 ? "47%" : "30.8%",
                            backgroundColor: cat === i ? mint : white,
                            padding: 6,
                            paddingBottom: 12,
                            alignItems: "center",
                            borderColor: cat === i ? green : "#dfe9e6",
                          }}
                        >
                          <Photo
                            index={i}
                            ratio={1.34}
                            style={{ borderRadius: 12 }}
                          />
                          <T b size={13}>
                            {s}
                          </T>
                        </Pressable>
                      ))}
                    </V>
                    <V style={{ ...wrap, justifyContent: "space-between" }}>
                      {title(cat < 0 ? "Service professionals" : services[cat])}
                      {cat >= 0 || q || area !== "All areas" ? (
                        <B
                          light
                          on={() => {
                            C(-1);
                            L("All areas");
                            Q("");
                          }}
                        >
                          Clear filters
                        </B>
                      ) : (
                        <Roll value={results.length} suffix=" available" />
                      )}
                    </V>
                  </>
                )}
                {page === "Saved" && (
                  <V style={row}>
                    {title("Saved professionals")}
                    <Roll value={results.length} />
                  </V>
                )}
                <V style={wrap}>
                  {results.map((p, i) => (
                    <Tilt
                      key={p.id}
                      style={{
                        ...box,
                        width:
                          width > 1000 ? "32%" : width > 650 ? "48.5%" : "100%",
                      }}
                    >
                      <V
                        ref={(node) => {
                          sources.current[p.id] = node;
                        }}
                        collapsable={false}
                      >
                        <Photo index={services.indexOf(p.specialty)} />
                        <Heart
                          name={p.name}
                          on={saved.includes(p.id)}
                          action={() => toggleSave(p.id)}
                        />
                      </V>
                      {person(p)}
                      <V style={wrap}>
                        {p.reviews ? (
                          <>
                            <I n="star" c="#eea320" s={18} />
                            <T>
                              {p.rating} ({p.reviews} reviews)
                            </T>
                          </>
                        ) : (
                          <T c={gray}>New listing</T>
                        )}
                        {p.promoted && <T c={green}>Sponsored</T>}
                      </V>
                      <V style={{ ...wrap, justifyContent: "space-between" }}>
                        <T b size={18}>
                          ₹{p.price} / visit
                        </T>
                        <B
                          on={() => {
                            const open = () => {
                              F(p.id);
                              Y(1);
                              S("");
                              go("Schedule");
                            };
                            const node = sources.current[p.id];
                            if (!node?.measureInWindow) return open();
                            node.measureInWindow((x, y, w, h) => {
                              if (w && h) fly({ x, y, w, h });
                              open();
                            });
                          }}
                        >
                          Book visit
                        </B>
                      </V>
                    </Tilt>
                  ))}
                </V>
                {!results.length && (
                  <V style={box}>
                    <T>
                      {page === "Saved"
                        ? "Tap the heart on a professional to save them here."
                        : providers.length
                          ? "No matches. Try all areas or clear your filters."
                          : "No technicians are accepting bookings yet."}
                    </T>
                  </V>
                )}
              </React.Fragment>
            )}
            {page === "Area" && (
              <V style={box}>
                {title("Service area")}
                {[
                  ...new Set([
                    "All areas",
                    ...providers.map((p) => p.area),
                    ...db.areas,
                  ]),
                ].map((a) => (
                  <B
                    key={a}
                    light={area !== a}
                    on={() => {
                      L(a);
                      back();
                    }}
                  >
                    {a}
                  </B>
                ))}
              </V>
            )}
            {page === "Account" && (
              <V style={box}>
                {title(profile.full_name || email)}
                <T>{email}</T>
                <T>{roles[role]}</T>
                {role === 1 && (
                  <>
                    <T>
                      {mine?.verified
                        ? "Verified technician"
                        : "Verification pending"}
                    </T>
                    <Listing
                      key={mine?.id || "new"}
                      listing={mine}
                      profile={profile}
                      save={(v) => write("listing", v)}
                    />
                  </>
                )}
                <B on={logout}>Sign out</B>
              </V>
            )}
            {page === "Schedule" && !selected && (
              <T>This listing is no longer available.</T>
            )}
            {page === "Schedule" && selected && (
              <V style={box}>
                <V
                  collapsable={false}
                  ref={destination}
                  style={{ opacity: origin ? 0 : 1 }}
                >
                  <Photo index={services.indexOf(selected.specialty)} />
                </V>
                {person(selected)}
                {title("Schedule your visit")}
                <T b>Choose a day</T>
                <V style={wrap}>
                  {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                    <B
                      key={d}
                      light={day !== d}
                      on={() => {
                        tick();
                        Y(d);
                        S("");
                      }}
                    >
                      {d === 0
                        ? "Today"
                        : d === 1
                          ? "Tomorrow"
                          : date(d).replace(/,? [0-9]{4}$/, "")}
                    </B>
                  ))}
                </V>
                <T b>Available times (IST)</T>
                <V style={wrap}>
                  {db.loadedFor !== tech ? (
                    <T>Checking availability…</T>
                  ) : times.length ? (
                    times.map((t) => (
                      <B
                        key={t}
                        light={slot !== t}
                        on={() => {
                          tick();
                          S(t);
                        }}
                      >
                        {t}
                      </B>
                    ))
                  ) : (
                    <T c={gray}>No times left. Choose another day.</T>
                  )}
                </V>
                <V style={{ ...wrap, justifyContent: "space-between" }}>
                  <T b>Address in {selected.area}</T>
                </V>
                <Field hint="House number and street" value={address} set={A} />
                <V
                  style={{
                    padding: 15,
                    gap: 5,
                    backgroundColor: mint,
                    borderRadius: 12,
                  }}
                >
                  <T b>
                    {selected.specialty} · {selected.name}
                  </T>
                  <T>
                    {date(day)} ·{" "}
                    {times.includes(slot) ? slot : "Select a time"}
                  </T>
                </V>
                <Confirm
                  price={selected.price}
                  summary={[
                    selected.name + " · " + selected.specialty,
                    date(day) + " · " + slot + " IST",
                    address + ", " + selected.area,
                  ].join("\n")}
                  disabled={
                    !times.includes(slot)
                      ? "Select a time to continue"
                      : address.trim().length < 3
                        ? "Enter your street address"
                        : ""
                  }
                  submit={book}
                  onRecede={push}
                />
              </V>
            )}
            {page === "Bookings" && (
              <>
                {title(role === 1 ? "Your assignments" : "Bookings")}
                {role === 1 && (
                  <V style={box}>
                    {mine ? (
                      <>
                        {person(mine)}
                        <T>
                          {mine.suspended
                            ? "Suspended"
                            : mine.available
                              ? "Visible to customers"
                              : "Listing paused"}{" "}
                          · ₹{mine.price} per visit
                        </T>
                        <B light on={() => go("Account")}>
                          Edit listing
                        </B>
                      </>
                    ) : (
                      <Listing
                        profile={profile}
                        save={(v) => write("listing", v)}
                      />
                    )}
                  </V>
                )}
                {!jobs.length && (
                  <V
                    style={{
                      ...box,
                      paddingVertical: 42,
                      alignItems: "center",
                    }}
                  >
                    <I n="calendar-blank-outline" s={48} />
                    {title(
                      role === 1 ? "No assignments yet" : "No bookings yet",
                    )}
                    {role === 0 && (
                      <>
                        <T c={gray}>Your scheduled visits will appear here.</T>
                        <B on={() => go("Explore")}>Find a professional</B>
                      </>
                    )}
                  </V>
                )}
                {jobs.map((x) => (
                  <Pressable
                    key={x.id}
                    style={box}
                    onPress={() => {
                      J(x.id);
                      go("Details");
                    }}
                  >
                    {person(x)}
                    <T>
                      {displayDate(x.day)} · {x.slot} · ₹{x.price}
                    </T>
                    <T b c={green}>
                      {x.cancel ? "Cancelled" : stages[x.status]} →
                    </T>
                  </Pressable>
                ))}
              </>
            )}
            {page === "Details" && job && (
              <>
                <V style={box}>
                  {person(job)}
                  {title(job.cancel ? "Cancelled" : stages[job.status])}
                  {!job.cancel && (
                    <V style={row}>
                      {stages.map((stage, i) => (
                        <V
                          key={stage}
                          style={{
                            height: 6,
                            borderRadius: 6,
                            flex: 1,
                            backgroundColor:
                              i <= job.status ? green : "#e4eee9",
                          }}
                        />
                      ))}
                    </V>
                  )}
                  <T>
                    {displayDate(job.day)} · {job.slot}
                  </T>
                  <T>{job.address}</T>
                  <T b>
                    ₹{job.price} ·{" "}
                    {job.paid ? "Demo payment complete" : "Unpaid"}
                  </T>
                  {!job.cancel && role === 1 && job.status < 4 && (
                    <B on={() => edit({ status: job.status + 1 })}>
                      {job.status === 0
                        ? "Accept booking"
                        : "Mark as " + stages[job.status + 1]}
                    </B>
                  )}
                  {!job.cancel && role === 0 && job.status < 2 && (
                    <B light on={() => edit({ cancel: true })}>
                      Cancel booking
                    </B>
                  )}
                  {role === 1 && !job.cancel && job.status === 0 && (
                    <B light on={() => edit({ cancel: true })}>
                      Decline request
                    </B>
                  )}
                  {job.status === 4 && role === 0 && !job.paid && (
                    <B on={() => edit({ paid: true })}>
                      Simulate payment · ₹{job.price}
                    </B>
                  )}
                  {job.review && (
                    <T>
                      ★ {job.stars}/5 · {job.review}
                    </T>
                  )}
                  {job.complaint && (
                    <T>
                      Complaint · {job.complaint} ·{" "}
                      {job.resolved ? "Resolved" : "Open"}
                    </T>
                  )}
                </V>
                <V style={box}>
                  {title("Service photos")}
                  {["Before", "After"].map((k) => (
                    <V key={k}>
                      {job[k] && (
                        <Image
                          source={{ uri: job[k] }}
                          style={{ height: 190 }}
                        />
                      )}
                      {role !== 2 && (
                        <B light on={() => photo(k)}>
                          {k} photo
                        </B>
                      )}
                    </V>
                  ))}
                </V>
                <V style={box}>
                  {title("Conversation")}
                  {(job.chat || []).map((m, i) => (
                    <T key={i}>{m}</T>
                  ))}
                  {role !== 2 && (
                    <>
                      <Field
                        hint="Write a message, review or complaint"
                        value={msg}
                        set={M}
                      />
                      <B
                        on={async () => {
                          if (msg.trim() && (await edit({ chat: true }))) M("");
                        }}
                      >
                        Send message
                      </B>
                      {role === 0 && job.status === 4 && !job.review && (
                        <>
                          <V style={row}>
                            {[1, 2, 3, 4, 5].map((i) => (
                              <Pressable
                                key={i}
                                onPress={() => {
                                  tick();
                                  H(i);
                                }}
                              >
                                <I
                                  n={i <= stars ? "star" : "star-outline"}
                                  c="#e99b12"
                                  s={32}
                                />
                              </Pressable>
                            ))}
                          </V>
                          <B
                            light
                            on={() => {
                              if (msg.trim()) {
                                edit({ review: msg, stars });
                                M("");
                              } else N("Enter your review first.");
                            }}
                          >
                            Publish review
                          </B>
                        </>
                      )}
                      {!job.complaint && (
                        <B
                          light
                          on={() => {
                            if (msg.trim()) {
                              edit({ complaint: msg });
                              M("");
                            } else N("Enter the issue first.");
                          }}
                        >
                          Report issue
                        </B>
                      )}
                    </>
                  )}
                  {role === 2 && job.complaint && !job.resolved && (
                    <B on={() => edit({ resolved: true })}>Resolve complaint</B>
                  )}
                </V>
              </>
            )}
            {page === "Dashboard" && (
              <>
                {title("Marketplace overview")}
                <V style={box}>
                  <Roll
                    size={28}
                    prefix="₹"
                    value={paid.reduce((a, x) => a + x.price, 0)}
                    suffix=" demo revenue"
                  />
                  <T>
                    {paid.length} paid visits · ₹
                    {paid
                      .reduce((a, x) => a + (x.price * x.fee) / 100, 0)
                      .toFixed(2)}
                    commission
                  </T>
                  <V style={row}>
                    <B light on={() => save({ fee: Math.max(0, db.fee - 1) })}>
                      −
                    </B>
                    <Roll prefix="New bookings · " value={db.fee} suffix="%" />
                    <B
                      light
                      on={() => save({ fee: Math.min(100, db.fee + 1) })}
                    >
                      +
                    </B>
                  </V>
                </V>
                {title("Open complaints")}
                {!db.jobs.some((x) => x.complaint && !x.resolved) && (
                  <T>No pending issues</T>
                )}
                {db.jobs
                  .filter((x) => x.complaint && !x.resolved)
                  .map((x) => (
                    <B
                      key={x.id}
                      on={() => {
                        J(x.id);
                        go("Details");
                      }}
                    >
                      {x.complaint}
                    </B>
                  ))}
                {title("Service areas")}
                <V style={wrap}>
                  {db.areas.map((a) => (
                    <B
                      key={a}
                      light
                      on={() => {
                        if (db.areas.length > 1) {
                          let areas = db.areas.filter((item) => item !== a);
                          save({ areas });
                          if (area === a) L(areas[0]);
                        }
                      }}
                    >
                      {a} ×
                    </B>
                  ))}
                </V>
                <Field hint="New neighbourhood" value={msg} set={M} />
                <B
                  on={() => {
                    if (msg.trim() && !db.areas.includes(msg.trim()))
                      save({ areas: [...db.areas, msg.trim()] });
                    M("");
                  }}
                >
                  Add area
                </B>
                {title("Technician management")}
                {providers.map((p) => (
                  <V key={p.id} style={box}>
                    {person(p)}
                    <V style={wrap}>
                      {["verified", "suspended", "promoted", "pro"].map((k) => (
                        <B
                          key={k}
                          light={!p[k]}
                          on={() => write("manage", { id: p.id, [k]: !p[k] })}
                        >
                          {
                            {
                              verified: "Verified",
                              suspended: "Suspended",
                              promoted: "Promoted",
                              pro: "Subscription",
                            }[k]
                          }{" "}
                          {p[k] ? "On" : "Off"}
                        </B>
                      ))}
                    </V>
                  </V>
                ))}
              </>
            )}
            <T size={12} c={gray}>
              Bookings sync every 10 seconds · All times in IST
            </T>
          </Rise>
        </ScrollView>
      </Stack>
      {origin && page === "Schedule" && selected && (
        <Flight
          origin={origin}
          destination={destination}
          index={services.indexOf(selected.specialty)}
          done={() => fly(null)}
        />
      )}
    </V>
  );
}
