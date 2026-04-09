import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { dispatchEmergency } from "../services/api";

interface Props {
  triageLevel: "EMERGENCY" | "URGENT" | null;
  location: string;
  onDispatched: () => void;
}

export function EmergencyBanner({ triageLevel, location, onDispatched }: Props) {
  if (!triageLevel || triageLevel === "NON_URGENT" as any) return null;

  const isEmergency = triageLevel === "EMERGENCY";
  const color = isEmergency ? "#c62828" : "#e65100";

  const handleDispatch = () => {
    Alert.alert(
      isEmergency ? "Call Ambulance?" : "Alert Emergency Services?",
      `This will call emergency services and send your location:\n${location}`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          style: "destructive",
          onPress: async () => {
            await dispatchEmergency(location, triageLevel);
            onDispatched();
            Alert.alert("Dispatched", "Emergency services have been notified.");
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.banner, { backgroundColor: color }]}>
      <Text style={styles.title}>
        {isEmergency ? "🚨 EMERGENCY DETECTED" : "⚠️ URGENT CARE NEEDED"}
      </Text>
      <Text style={styles.sub}>
        {isEmergency
          ? "Life-threatening condition detected. Dispatch ambulance?"
          : "You need medical attention soon. Find nearest hospital?"}
      </Text>
      <TouchableOpacity style={styles.btn} onPress={handleDispatch}>
        <Text style={styles.btnText}>
          {isEmergency ? "CALL AMBULANCE NOW" : "ALERT SERVICES"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    margin: 16,
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  title: { color: "#fff", fontWeight: "700", fontSize: 18 },
  sub: { color: "#ffcdd2", fontSize: 14 },
  btn: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
    marginTop: 4,
  },
  btnText: { fontWeight: "700", fontSize: 16, color: "#c62828" },
});
