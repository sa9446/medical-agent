import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useVoice } from "../hooks/useVoice";
import { useLocation } from "../hooks/useLocation";
import { sendMessage, ChatResponse } from "../services/api";
import { VoiceButton } from "../components/VoiceButton";
import { EmergencyBanner } from "../components/EmergencyBanner";

interface Message {
  role: "user" | "assistant";
  text: string;
}

export function HomeScreen() {
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [triageLevel, setTriageLevel] = useState<ChatResponse["triage_level"]>(null);
  const [dispatched, setDispatched] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const { isListening, transcript, startListening, stopListening, speak } = useVoice();
  const { coords, address, fetchLocation } = useLocation();

  useEffect(() => {
    fetchLocation();
  }, []);

  const handlePressIn = async () => {
    await startListening();
  };

  const handlePressOut = async () => {
    const spokenText = await stopListening();
    if (!spokenText.trim()) return;

    setIsProcessing(true);
    setMessages((prev) => [...prev, { role: "user", text: spokenText }]);

    try {
      const resp = await sendMessage(spokenText, sessionId);

      if (!sessionId) setSessionId(resp.session_id);

      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: resp.response_text },
      ]);

      speak(resp.response_text);

      if (resp.triage_level) {
        setTriageLevel(resp.triage_level);
        if (resp.triage_level === "EMERGENCY") fetchLocation();
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Connection error. Please check the server is running." },
      ]);
    } finally {
      setIsProcessing(false);
      scrollRef.current?.scrollToEnd({ animated: true });
    }
  };

  const resetSession = () => {
    setSessionId("");
    setMessages([]);
    setTriageLevel(null);
    setDispatched(false);
  };

  const locationString = address || (coords ? `${coords.lat},${coords.lng}` : "Unknown location");

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>MediAssist</Text>
        <TouchableOpacity onPress={resetSession}>
          <Text style={styles.resetBtn}>New Session</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.disclaimer}>
        AI triage assistant — not a substitute for professional care
      </Text>

      {!dispatched && (
        <EmergencyBanner
          triageLevel={triageLevel}
          location={locationString}
          onDispatched={() => setDispatched(true)}
        />
      )}

      <ScrollView
        ref={scrollRef}
        style={styles.chat}
        contentContainerStyle={{ padding: 16, gap: 8 }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🩺</Text>
            <Text style={styles.emptyText}>
              Hold the mic button and describe your symptoms.
            </Text>
          </View>
        )}

        {messages.map((msg, i) => (
          <View
            key={i}
            style={[styles.bubble, msg.role === "user" ? styles.userBubble : styles.aiBubble]}
          >
            {msg.role === "assistant" && (
              <Text style={styles.aiLabel}>MediAssist</Text>
            )}
            <Text style={msg.role === "user" ? styles.userText : styles.aiText}>
              {msg.text}
            </Text>
          </View>
        ))}

        {isProcessing && (
          <View style={[styles.bubble, styles.aiBubble]}>
            <ActivityIndicator color="#0f4c81" />
          </View>
        )}

        {isListening && (
          <View style={styles.listeningBadge}>
            <Text style={styles.listeningText}>Listening... {transcript}</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.controls}>
        <VoiceButton
          isRecording={isListening}
          isProcessing={isProcessing}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f8f9fa" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  title: { fontSize: 24, fontWeight: "700", color: "#0f4c81" },
  resetBtn: { color: "#0f4c81", fontSize: 14 },
  disclaimer: { textAlign: "center", color: "#999", fontSize: 11, paddingBottom: 4 },
  chat: { flex: 1 },
  emptyState: { alignItems: "center", marginTop: 48, gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyText: { color: "#888", textAlign: "center", fontSize: 15, maxWidth: 260 },
  bubble: { maxWidth: "80%", padding: 12, borderRadius: 16, marginVertical: 4 },
  userBubble: { backgroundColor: "#0f4c81", alignSelf: "flex-end", borderBottomRightRadius: 4 },
  aiBubble: {
    backgroundColor: "#fff",
    alignSelf: "flex-start",
    borderBottomLeftRadius: 4,
    elevation: 1,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  aiLabel: { fontSize: 11, color: "#0f4c81", fontWeight: "600", marginBottom: 4 },
  userText: { color: "#fff", fontSize: 15 },
  aiText: { color: "#222", fontSize: 15, lineHeight: 22 },
  listeningBadge: {
    backgroundColor: "#e3f2fd",
    borderRadius: 12,
    padding: 10,
    alignSelf: "center",
    marginTop: 8,
  },
  listeningText: { color: "#0f4c81", fontSize: 13 },
  controls: {
    paddingVertical: 24,
    alignItems: "center",
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
});
