import { useState, useCallback, useEffect } from "react";
import * as Speech from "expo-speech";
import Voice, { SpeechResultsEvent, SpeechErrorEvent } from "@react-native-voice/voice";

export function useVoice() {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");

  useEffect(() => {
    Voice.onSpeechResults = (e: SpeechResultsEvent) => {
      const result = e.value?.[0] ?? "";
      setTranscript(result);
    };
    Voice.onSpeechError = (e: SpeechErrorEvent) => {
      console.warn("Speech error:", e.error);
      setIsListening(false);
    };
    Voice.onSpeechEnd = () => {
      setIsListening(false);
    };

    return () => {
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  const startListening = useCallback(async () => {
    setTranscript("");
    setIsListening(true);
    try {
      await Voice.start("en-US");
    } catch (e) {
      console.error("Start listening error:", e);
      setIsListening(false);
    }
  }, []);

  const stopListening = useCallback(async (): Promise<string> => {
    try {
      await Voice.stop();
    } catch (e) {
      console.error("Stop listening error:", e);
    }
    setIsListening(false);
    return transcript;
  }, [transcript]);

  const speak = useCallback((text: string) => {
    // Strip disclaimer line for cleaner speech
    const clean = text
      .replace(/⚠️.*$/s, "")
      .replace(/TRIAGE:\s*\w+/g, "")
      .trim();

    setIsSpeaking(true);
    Speech.speak(clean, {
      language: "en-US",
      rate: 0.9,
      onDone: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  }, []);

  const stopSpeaking = useCallback(() => {
    Speech.stop();
    setIsSpeaking(false);
  }, []);

  return {
    isListening,
    isSpeaking,
    transcript,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
