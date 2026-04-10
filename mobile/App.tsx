import React, { useState } from "react";
import { View, TouchableOpacity, Text, StyleSheet } from "react-native";
import { HomeScreen } from "./src/screens/HomeScreen";
import { HospitalScreen } from "./src/screens/HospitalScreen";
import { ConsultationScreen } from "./src/screens/ConsultationScreen";
import { LabScreen } from "./src/screens/LabScreen";
import { AftercareScreen } from "./src/screens/AftercareScreen";
import { StatusBar } from "expo-status-bar";

type Tab = "home" | "consultation" | "lab" | "aftercare" | "hospitals";

export default function App() {
  const [tab, setTab] = useState<Tab>("home");

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {tab === "home" && <HomeScreen />}
      {tab === "consultation" && <ConsultationScreen />}
      {tab === "lab" && <LabScreen />}
      {tab === "aftercare" && <AftercareScreen />}
      {tab === "hospitals" && <HospitalScreen />}

      {/* Bottom tab bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity style={[styles.tab, tab === "home" && styles.activeTab]} onPress={() => setTab("home")}>
          <Text style={styles.tabIcon}>🩺</Text>
          <Text style={[styles.tabLabel, tab === "home" && styles.activeLabel]}>Triage</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === "consultation" && styles.activeTab]} onPress={() => setTab("consultation")}>
          <Text style={styles.tabIcon}>💊</Text>
          <Text style={[styles.tabLabel, tab === "consultation" && styles.activeLabel]}>OPD</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === "lab" && styles.activeTab]} onPress={() => setTab("lab")}>
          <Text style={styles.tabIcon}>🧪</Text>
          <Text style={[styles.tabLabel, tab === "lab" && styles.activeLabel]}>Lab</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === "aftercare" && styles.activeTab]} onPress={() => setTab("aftercare")}>
          <Text style={styles.tabIcon}>🏠</Text>
          <Text style={[styles.tabLabel, tab === "aftercare" && styles.activeLabel]}>Care</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === "hospitals" && styles.activeTab]} onPress={() => setTab("hospitals")}>
          <Text style={styles.tabIcon}>🏥</Text>
          <Text style={[styles.tabLabel, tab === "hospitals" && styles.activeLabel]}>Hospitals</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#f8f9fa" },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    paddingBottom: 8,
  },
  tab: { flex: 1, alignItems: "center", paddingTop: 8, gap: 2 },
  activeTab: { borderTopWidth: 2, borderTopColor: "#0f4c81" },
  tabIcon: { fontSize: 20 },
  tabLabel: { fontSize: 10, color: "#999" },
  activeLabel: { color: "#0f4c81", fontWeight: "600" },
});
