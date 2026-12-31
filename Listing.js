import React, { useState } from "react";
import { View, Text, Pressable, TextInput, Switch } from "react-native";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
export const services = [
  "Electrical",
  "Plumbing",
  "AC repair",
  "Carpentry",
  "Mechanic",
  "Cleaning",
];
export const icons = [
  "lightning-bolt",
  "pipe-wrench",
  "air-conditioner",
  "hand-saw",
  "car-wrench",
  "spray-bottle",
];
export const blank = { specialty: "", area: "", price: "", available: true };
export function valid(x) {
  return (
    services.includes(x.specialty) &&
    x.area.trim().length > 0 &&
    x.area.trim().length <= 80 &&
    /^[1-9][0-9]{0,4}$/.test(String(x.price))
  );
}
export function Fields({ value, set }) {
  const field = {
    padding: 13,
    borderWidth: 1,
    borderColor: "#cdded8",
    borderRadius: 12,
    color: "#122c35",
    fontSize: 16,
  };
  return (
    <View style={{ gap: 12 }}>
      <Text style={{ fontWeight: "700" }}>Your primary service</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {services.map((s, i) => {
          const on = value.specialty === s;
          return (
            <Pressable
              key={s}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => set({ ...value, specialty: s })}
              style={{
                padding: 12,
                borderRadius: 12,
                backgroundColor: on ? "#00765d" : "#edf7f3",
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Icon
                name={icons[i]}
                size={19}
                color={on ? "white" : "#00765d"}
              />
              <Text
                style={{ color: on ? "white" : "#124339", fontWeight: "600" }}
              >
                {
                  [
                    "Electrician",
                    "Plumber",
                    "AC technician",
                    "Carpenter",
                    "Mechanic",
                    "Cleaner",
                  ][i]
                }
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text>Service area</Text>
      <TextInput
        style={field}
        maxLength={80}
        placeholder="Neighbourhood or city"
        value={value.area}
        onChangeText={(area) => set({ ...value, area })}
      />
      <Text>Visit fee in rupees</Text>
      <TextInput
        style={field}
        placeholder="e.g. 350"
        keyboardType="number-pad"
        maxLength={5}
        value={String(value.price)}
        onChangeText={(price) => set({ ...value, price })}
      />
      <Text style={{ color: "#526a67", lineHeight: 20 }}>
        Customers will see your name, service, area and fee. Use a
        neighbourhood, not a private address.
      </Text>
    </View>
  );
}
export function Listing({ listing, profile, save }) {
  const [v, set] = useState({ ...blank, name: profile.full_name, ...listing });
  const [note, N] = useState("");
  return (
    <View style={{ gap: 14 }}>
      <Text style={{ fontSize: 21, fontWeight: "700" }}>
        {listing ? "Your service listing" : "Get listed for bookings"}
      </Text>
      <Text>Public name</Text>
      <TextInput
        style={{
          padding: 12,
          borderWidth: 1,
          borderColor: "#cdded8",
          borderRadius: 12,
        }}
        maxLength={80}
        value={v.name}
        onChangeText={(name) => set({ ...v, name })}
      />
      <Fields value={v} set={set} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Switch
          value={v.available}
          onValueChange={(available) => set({ ...v, available })}
        />
        <Text>Accept new bookings</Text>
      </View>
      {v.suspended && <Text>Listing suspended by an administrator.</Text>}
      {!!note && <Text accessibilityLiveRegion="polite">{note}</Text>}
      <Pressable
        accessibilityRole="button"
        style={{ backgroundColor: "#00765d", borderRadius: 12, padding: 15 }}
        onPress={async () => {
          if (!valid(v) || !v.name.trim())
            return N(
              "Enter a name, service, area and a fee from ₹1 to ₹99,999.",
            );
          N("Saving…");
          const ok = await save({
            name: v.name.trim(),
            specialty: v.specialty,
            price: Number(v.price),
            area: v.area.trim(),
            available: v.available,
          });
          N(
            ok
              ? v.available && !v.suspended
                ? "Published for customers."
                : "Saved. Your listing is hidden."
              : "Unable to save. Check the message above.",
          );
        }}
      >
        <Text
          style={{ color: "white", fontWeight: "700", textAlign: "center" }}
        >
          {listing ? "Save listing" : "Publish listing"}
        </Text>
      </Pressable>
    </View>
  );
}
