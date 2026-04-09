import React from "react";
import {
  TouchableOpacity,
  StyleSheet,
  Animated,
  View,
  Text,
} from "react-native";

interface Props {
  isRecording: boolean;
  isProcessing: boolean;
  onPressIn: () => void;
  onPressOut: () => void;
}

export function VoiceButton({ isRecording, isProcessing, onPressIn, onPressOut }: Props) {
  const label = isProcessing ? "Processing..." : isRecording ? "Release to send" : "Hold to speak";
  const bg = isProcessing ? "#999" : isRecording ? "#e53935" : "#0f4c81";

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>{label}</Text>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: bg }]}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={isProcessing}
        activeOpacity={0.8}
      >
        <Text style={styles.icon}>{isRecording ? "⏹" : "🎤"}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", gap: 8 },
  hint: { color: "#666", fontSize: 14 },
  button: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  icon: { fontSize: 32 },
});
