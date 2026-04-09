/**
 * Module 3 — OPD Core AI Assistant
 * 3.1 Patient history summary | 3.2 Voice STT | 3.3 Diagnosis |
 * 3.4 Regional language TTS  | 3.5 Treatment | 3.6 Notes | 3.7 Referral PDF
 */
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";
import * as Speech from "expo-speech";
import Voice, { SpeechResultsEvent } from "@react-native-voice/voice";
import {
  getPatientSummary,
  getDiagnosis,
  getTreatmentPlan,
  saveConsultationNotes,
  getReferralEndpoint,
  getApiKey,
  Diagnosis,
  Medication,
} from "../services/api";
import { PatientProfileScreen } from "./PatientProfileScreen";

type Language = "English" | "Hindi" | "Tamil";
type Tab = "summary" | "diagnose" | "treatment" | "notes" | "referral";

const LANG_LOCALE: Record<Language, string> = {
  English: "en-US",
  Hindi: "hi-IN",
  Tamil: "ta-IN",
};

const LIKELIHOOD_COLOR: Record<string, string> = {
  High: "#c0392b",
  Medium: "#e67e22",
  Low: "#27ae60",
};

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function LangSelector({
  value,
  onChange,
}: {
  value: Language;
  onChange: (l: Language) => void;
}) {
  const langs: Language[] = ["English", "Hindi", "Tamil"];
  return (
    <View style={styles.langRow}>
      {langs.map((l) => (
        <TouchableOpacity
          key={l}
          style={[styles.langChip, value === l && styles.langChipActive]}
          onPress={() => onChange(l)}
        >
          <Text style={[styles.langChipText, value === l && styles.langChipTextActive]}>{l}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export function ConsultationScreen() {
  const [patientId, setPatientId] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>("English");
  const [activeTab, setActiveTab] = useState<Tab>("summary");

  // 3.1 Summary state
  const [summary, setSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);

  // 3.2 / 3.3 Voice + Diagnosis state
  const [transcript, setTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [diagLoading, setDiagLoading] = useState(false);
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [investigations, setInvestigations] = useState<string[]>([]);
  const [patientReply, setPatientReply] = useState("");
  const [redFlags, setRedFlags] = useState<string[]>([]);
  const [selectedDiag, setSelectedDiag] = useState("");

  // 3.5 Treatment state
  const [treatLoading, setTreatLoading] = useState(false);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [lifestyle, setLifestyle] = useState<string[]>([]);
  const [followUp, setFollowUp] = useState("");

  // 3.6 Notes state
  const [complaint, setComplaint] = useState("");
  const [doctorNotes, setDoctorNotes] = useState("");
  const [notesSaving, setNotesSaving] = useState(false);

  // 3.7 Referral state
  const [refDept, setRefDept] = useState("");
  const [refReason, setRefReason] = useState("");
  const [refLoading, setRefLoading] = useState(false);

  // ── Voice helpers (3.2) ─────────────────────────────────────────────────────

  const startListening = useCallback(async () => {
    setTranscript("");
    setIsListening(true);
    Voice.onSpeechResults = (e: SpeechResultsEvent) => setTranscript(e.value?.[0] ?? "");
    Voice.onSpeechEnd = () => setIsListening(false);
    try {
      await Voice.start(LANG_LOCALE[language]);
    } catch {
      setIsListening(false);
    }
  }, [language]);

  const stopListening = useCallback(async () => {
    try {
      await Voice.stop();
    } catch {}
    setIsListening(false);
  }, []);

  const speak = useCallback(
    (text: string) => {
      Speech.stop();
      Speech.speak(text, { language: LANG_LOCALE[language], rate: 0.9 });
    },
    [language]
  );

  // ── 3.1 Summary ─────────────────────────────────────────────────────────────

  const fetchSummary = async () => {
    if (!patientId) return;
    setSummaryLoading(true);
    try {
      const data = await getPatientSummary(patientId);
      setSummary(data.summary);
    } catch {
      Alert.alert("Error", "Failed to load patient summary.");
    } finally {
      setSummaryLoading(false);
    }
  };

  // ── 3.3 Diagnosis ────────────────────────────────────────────────────────────

  const runDiagnosis = async () => {
    if (!patientId || !transcript.trim()) {
      Alert.alert("Required", "Please record or type the patient's symptoms first.");
      return;
    }
    setDiagLoading(true);
    try {
      const data = await getDiagnosis(patientId, transcript, language);
      setDiagnoses(data.diagnoses || []);
      setInvestigations(data.investigations || []);
      setPatientReply(data.reply || "");
      setRedFlags(data.red_flags || []);
      if (data.reply) speak(data.reply);
      if (data.diagnoses?.[0]) setSelectedDiag(data.diagnoses[0].condition);
    } catch {
      Alert.alert("Error", "Diagnosis failed. Check server connection.");
    } finally {
      setDiagLoading(false);
    }
  };

  // ── 3.5 Treatment ────────────────────────────────────────────────────────────

  const runTreatment = async () => {
    if (!patientId || !selectedDiag.trim()) {
      Alert.alert("Required", "Run diagnosis first and select a condition.");
      return;
    }
    setTreatLoading(true);
    try {
      const data = await getTreatmentPlan(patientId, selectedDiag, language);
      setMedications(data.medications || []);
      setLifestyle(data.lifestyle || []);
      setFollowUp(data.follow_up || "");
    } catch {
      Alert.alert("Error", "Treatment plan failed.");
    } finally {
      setTreatLoading(false);
    }
  };

  // ── 3.6 Notes ────────────────────────────────────────────────────────────────

  const saveNotes = async () => {
    if (!patientId) return;
    setNotesSaving(true);
    try {
      await saveConsultationNotes({
        patient_id: patientId,
        complaint,
        transcript,
        diagnosis: selectedDiag,
        treatment: medications.map((m) => `${m.name} ${m.dose} ${m.frequency}`).join(", "),
        doctor_notes: doctorNotes,
      });
      Alert.alert("Saved", "Consultation notes saved to patient record.");
    } catch {
      Alert.alert("Error", "Failed to save notes.");
    } finally {
      setNotesSaving(false);
    }
  };

  // ── 3.7 Referral ─────────────────────────────────────────────────────────────

  const generateReferral = async () => {
    if (!patientId || !refDept.trim() || !refReason.trim()) {
      Alert.alert("Required", "Enter the department and reason for referral.");
      return;
    }
    setRefLoading(true);
    try {
      const endpoint = getReferralEndpoint();
      const key = getApiKey();
      const url = `${endpoint}/${patientId}`;
      // Open in a share/download intent by posting and getting the blob URL
      const resp = await fetch(url, {
        method: "POST",
        headers: { "x-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({ patient_id: patientId, department: refDept, reason: refReason, diagnosis: selectedDiag }),
      });
      if (!resp.ok) throw new Error("Server error");
      // For React Native, we can't use URL.createObjectURL — open the URL directly
      Alert.alert(
        "Referral Generated",
        `Referral to ${refDept} department created.\n\nOpen the link below in your browser to download the PDF:\n${url}`,
        [
          { text: "Open", onPress: () => Linking.openURL(url) },
          { text: "OK" },
        ]
      );
    } catch {
      Alert.alert("Error", "Failed to generate referral PDF.");
    } finally {
      setRefLoading(false);
    }
  };

  // ── Patient selection gate ────────────────────────────────────────────────────

  if (!patientId) {
    return <PatientProfileScreen onPatientReady={setPatientId} />;
  }

  // ── Tabs ──────────────────────────────────────────────────────────────────────

  const tabs: { key: Tab; label: string }[] = [
    { key: "summary", label: "Summary" },
    { key: "diagnose", label: "Diagnose" },
    { key: "treatment", label: "Treatment" },
    { key: "notes", label: "Notes" },
    { key: "referral", label: "Referral" },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>OPD Consultation</Text>
          <Text style={styles.headerSub}>Patient: {patientId}</Text>
        </View>
        <TouchableOpacity onPress={() => setPatientId(null)} style={styles.changeBtn}>
          <Text style={styles.changeBtnText}>Change</Text>
        </TouchableOpacity>
      </View>

      {/* Language selector (3.4) */}
      <View style={styles.langBar}>
        <Text style={styles.langLabel}>Language:</Text>
        <LangSelector value={language} onChange={setLanguage} />
      </View>

      {/* Tab bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll}>
        <View style={styles.tabBar}>
          {tabs.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabBtn, activeTab === t.key && styles.tabBtnActive]}
              onPress={() => setActiveTab(t.key)}
            >
              <Text style={[styles.tabBtnText, activeTab === t.key && styles.tabBtnTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <ScrollView style={styles.content} contentContainerStyle={{ padding: 16, gap: 16 }}>

        {/* ── 3.1 Summary Tab ──────────────────────────────────────────────────── */}
        {activeTab === "summary" && (
          <SectionCard title="AI Patient History Summary">
            <Text style={styles.helpText}>
              AI generates a 5-line clinical brief from the patient's profile for the doctor.
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={fetchSummary} disabled={summaryLoading}>
              {summaryLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>Generate Summary</Text>
              )}
            </TouchableOpacity>
            {summary !== "" && (
              <>
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryText}>{summary}</Text>
                </View>
                <TouchableOpacity style={styles.secondaryBtn} onPress={() => speak(summary)}>
                  <Text style={styles.secondaryBtnText}>Read Aloud</Text>
                </TouchableOpacity>
              </>
            )}
          </SectionCard>
        )}

        {/* ── 3.2 + 3.3 Diagnose Tab ──────────────────────────────────────────── */}
        {activeTab === "diagnose" && (
          <>
            <SectionCard title="Voice-to-Text (3.2)">
              <Text style={styles.helpText}>Hold to record symptoms in {language}.</Text>
              <TouchableOpacity
                style={[styles.voiceBtn, isListening && styles.voiceBtnActive]}
                onPressIn={startListening}
                onPressOut={stopListening}
              >
                <Text style={styles.voiceBtnIcon}>{isListening ? "🔴" : "🎙"}</Text>
                <Text style={styles.voiceBtnText}>{isListening ? "Listening…" : "Hold to Speak"}</Text>
              </TouchableOpacity>
              <TextInput
                style={[styles.input, styles.transcriptInput]}
                value={transcript}
                onChangeText={setTranscript}
                placeholder="Or type symptoms here…"
                multiline
              />
            </SectionCard>

            <SectionCard title="AI Diagnostic Support (3.3)">
              <TouchableOpacity style={styles.primaryBtn} onPress={runDiagnosis} disabled={diagLoading}>
                {diagLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.primaryBtnText}>Analyse Symptoms</Text>
                )}
              </TouchableOpacity>

              {redFlags.length > 0 && (
                <View style={styles.redFlagBox}>
                  <Text style={styles.redFlagTitle}>Red Flags</Text>
                  {redFlags.map((f, i) => (
                    <Text key={i} style={styles.redFlagItem}>• {f}</Text>
                  ))}
                </View>
              )}

              {diagnoses.length > 0 && (
                <>
                  <Text style={styles.sectionLabel}>Differential Diagnoses</Text>
                  {diagnoses.map((d, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[
                        styles.diagCard,
                        selectedDiag === d.condition && styles.diagCardSelected,
                      ]}
                      onPress={() => setSelectedDiag(d.condition)}
                    >
                      <View style={styles.diagHeader}>
                        <Text style={styles.diagCondition}>{d.condition}</Text>
                        <View
                          style={[
                            styles.likelihoodBadge,
                            { backgroundColor: LIKELIHOOD_COLOR[d.likelihood] || "#666" },
                          ]}
                        >
                          <Text style={styles.likelihoodText}>{d.likelihood}</Text>
                        </View>
                      </View>
                      <Text style={styles.diagReasoning}>{d.reasoning}</Text>
                    </TouchableOpacity>
                  ))}
                </>
              )}

              {investigations.length > 0 && (
                <>
                  <Text style={styles.sectionLabel}>Investigations Suggested</Text>
                  {investigations.map((inv, i) => (
                    <Text key={i} style={styles.listItem}>• {inv}</Text>
                  ))}
                </>
              )}

              {patientReply !== "" && (
                <>
                  <Text style={styles.sectionLabel}>AI Reply to Patient ({language})</Text>
                  <View style={styles.replyBox}>
                    <Text style={styles.replyText}>{patientReply}</Text>
                  </View>
                  <TouchableOpacity style={styles.secondaryBtn} onPress={() => speak(patientReply)}>
                    <Text style={styles.secondaryBtnText}>Read Aloud in {language}</Text>
                  </TouchableOpacity>
                </>
              )}
            </SectionCard>
          </>
        )}

        {/* ── 3.5 Treatment Tab ────────────────────────────────────────────────── */}
        {activeTab === "treatment" && (
          <SectionCard title="Treatment Plan Suggestion (Simulated)">
            <Text style={styles.helpText}>
              Working diagnosis: <Text style={{ fontWeight: "700" }}>{selectedDiag || "None selected"}</Text>
            </Text>
            {!selectedDiag && (
              <Text style={styles.warnText}>Run diagnosis first and tap a condition to select it.</Text>
            )}
            <TouchableOpacity style={styles.primaryBtn} onPress={runTreatment} disabled={treatLoading || !selectedDiag}>
              {treatLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>Generate Treatment Plan</Text>
              )}
            </TouchableOpacity>

            {medications.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Medications</Text>
                {medications.map((m, i) => (
                  <View key={i} style={styles.medCard}>
                    <Text style={styles.medName}>{m.name}</Text>
                    <Text style={styles.medDetail}>
                      {m.dose} — {m.frequency} for {m.duration}
                    </Text>
                  </View>
                ))}
              </>
            )}

            {lifestyle.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Lifestyle Advice</Text>
                {lifestyle.map((l, i) => (
                  <Text key={i} style={styles.listItem}>• {l}</Text>
                ))}
              </>
            )}

            {followUp !== "" && (
              <View style={styles.followUpBox}>
                <Text style={styles.followUpLabel}>Follow-up:</Text>
                <Text style={styles.followUpValue}>{followUp}</Text>
              </View>
            )}

            {medications.length > 0 && (
              <View style={styles.disclaimerBox}>
                <Text style={styles.disclaimerText}>
                  AI-generated suggestion only. Doctor review and approval required before dispensing.
                </Text>
              </View>
            )}
          </SectionCard>
        )}

        {/* ── 3.6 Notes Tab ────────────────────────────────────────────────────── */}
        {activeTab === "notes" && (
          <SectionCard title="Consultation Notes (EHR)">
            <Text style={styles.helpText}>Notes are saved to the patient's visit history.</Text>

            <Text style={styles.fieldLabel}>Chief Complaint</Text>
            <TextInput
              style={styles.input}
              value={complaint}
              onChangeText={setComplaint}
              placeholder="e.g. Fever and headache for 3 days"
            />

            <Text style={styles.fieldLabel}>Transcript / Symptoms</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={transcript}
              onChangeText={setTranscript}
              placeholder="Voice transcript appears here after recording"
              multiline
            />

            <Text style={styles.fieldLabel}>Diagnosis</Text>
            <TextInput
              style={styles.input}
              value={selectedDiag}
              onChangeText={setSelectedDiag}
              placeholder="e.g. Viral Fever"
            />

            <Text style={styles.fieldLabel}>Doctor Notes</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={doctorNotes}
              onChangeText={setDoctorNotes}
              placeholder="Free-text clinical notes, observations…"
              multiline
            />

            <TouchableOpacity style={styles.primaryBtn} onPress={saveNotes} disabled={notesSaving}>
              {notesSaving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>Save to Patient Record</Text>
              )}
            </TouchableOpacity>
          </SectionCard>
        )}

        {/* ── 3.7 Referral Tab ─────────────────────────────────────────────────── */}
        {activeTab === "referral" && (
          <SectionCard title="Referral Letter Generator">
            <Text style={styles.helpText}>Generates a formatted PDF referral letter.</Text>

            <Text style={styles.fieldLabel}>Refer to Department</Text>
            <TextInput
              style={styles.input}
              value={refDept}
              onChangeText={setRefDept}
              placeholder="e.g. Cardiology, Neurology, Orthopaedics"
            />

            <Text style={styles.fieldLabel}>Reason for Referral</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={refReason}
              onChangeText={setRefReason}
              placeholder="e.g. Suspected cardiac involvement. ECG and echo advised."
              multiline
            />

            <Text style={styles.fieldLabel}>Working Diagnosis</Text>
            <TextInput
              style={styles.input}
              value={selectedDiag}
              onChangeText={setSelectedDiag}
              placeholder="e.g. Unstable Angina"
            />

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={generateReferral}
              disabled={refLoading}
            >
              {refLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>Generate Referral PDF</Text>
              )}
            </TouchableOpacity>

            <View style={styles.disclaimerBox}>
              <Text style={styles.disclaimerText}>
                Simulated referral. In production this would be sent electronically to the specialist's system.
              </Text>
            </View>
          </SectionCard>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const BLUE = "#0f4c81";
const RED = "#c0392b";

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f0f4f8" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e8f0",
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: BLUE },
  headerSub: { fontSize: 12, color: "#888" },
  changeBtn: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: "#e8f0fa", borderRadius: 8 },
  changeBtnText: { color: BLUE, fontWeight: "600", fontSize: 13 },
  langBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#f8fafd",
    gap: 10,
  },
  langLabel: { fontSize: 12, fontWeight: "600", color: "#666" },
  langRow: { flexDirection: "row", gap: 8 },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#c5d5e8",
    backgroundColor: "#fff",
  },
  langChipActive: { backgroundColor: BLUE, borderColor: BLUE },
  langChipText: { fontSize: 12, color: "#444" },
  langChipTextActive: { color: "#fff", fontWeight: "600" },
  tabScroll: { maxHeight: 46, backgroundColor: "#fff" },
  tabBar: {
    flexDirection: "row",
    paddingHorizontal: 12,
    gap: 4,
    alignItems: "center",
    height: 46,
  },
  tabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#f0f4f8",
  },
  tabBtnActive: { backgroundColor: BLUE },
  tabBtnText: { fontSize: 13, color: "#555", fontWeight: "500" },
  tabBtnTextActive: { color: "#fff", fontWeight: "700" },
  content: { flex: 1 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    gap: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: BLUE },
  helpText: { fontSize: 13, color: "#666", lineHeight: 18 },
  warnText: { fontSize: 13, color: "#e67e22", fontStyle: "italic" },
  sectionLabel: { fontSize: 12, fontWeight: "700", color: "#555", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 4 },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: "#555", textTransform: "uppercase", letterSpacing: 0.5 },
  input: {
    borderWidth: 1,
    borderColor: "#dce3ec",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 15,
    color: "#222",
    backgroundColor: "#fafcff",
  },
  transcriptInput: { minHeight: 80, textAlignVertical: "top" },
  notesInput: { minHeight: 90, textAlignVertical: "top" },
  primaryBtn: {
    backgroundColor: BLUE,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: BLUE,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  secondaryBtnText: { color: BLUE, fontSize: 14, fontWeight: "600" },
  summaryBox: {
    backgroundColor: "#eaf4ff",
    borderLeftWidth: 3,
    borderLeftColor: BLUE,
    borderRadius: 8,
    padding: 12,
  },
  summaryText: { fontSize: 14, color: "#1a2a3a", lineHeight: 22 },
  voiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#e8f0fa",
    borderRadius: 12,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: "#c5d5e8",
  },
  voiceBtnActive: { backgroundColor: "#fdeaea", borderColor: RED },
  voiceBtnIcon: { fontSize: 24 },
  voiceBtnText: { fontSize: 15, fontWeight: "600", color: BLUE },
  redFlagBox: {
    backgroundColor: "#fdeaea",
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: RED,
  },
  redFlagTitle: { fontWeight: "700", color: RED, marginBottom: 4 },
  redFlagItem: { color: RED, fontSize: 13, lineHeight: 20 },
  diagCard: {
    borderWidth: 1,
    borderColor: "#dce3ec",
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  diagCardSelected: { borderColor: BLUE, borderWidth: 2, backgroundColor: "#eaf4ff" },
  diagHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  diagCondition: { fontSize: 14, fontWeight: "700", color: "#1a2a3a", flex: 1 },
  likelihoodBadge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  likelihoodText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  diagReasoning: { fontSize: 13, color: "#555", lineHeight: 18 },
  listItem: { fontSize: 14, color: "#333", lineHeight: 22 },
  replyBox: {
    backgroundColor: "#f0f7ff",
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: "#3498db",
  },
  replyText: { fontSize: 14, color: "#1a2a3a", lineHeight: 22 },
  medCard: {
    backgroundColor: "#f0f8f0",
    borderRadius: 8,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: "#27ae60",
  },
  medName: { fontWeight: "700", color: "#1a2a3a", fontSize: 14 },
  medDetail: { fontSize: 13, color: "#555", marginTop: 2 },
  followUpBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff8e8",
    borderRadius: 8,
    padding: 10,
  },
  followUpLabel: { fontWeight: "600", color: "#e67e22", fontSize: 13 },
  followUpValue: { fontSize: 13, color: "#333" },
  disclaimerBox: {
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  disclaimerText: { fontSize: 11, color: "#888", lineHeight: 16, fontStyle: "italic" },
});
