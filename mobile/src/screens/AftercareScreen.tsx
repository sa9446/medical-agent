/**
 * Module 5 — After Hospital: Recovery & Follow-up
 * 5.1 Medication Reminders | 5.2 Follow-up Appointments | 5.3 Feedback
 * 5.4 Wellness Plan        | 5.5 Vitals & Symptom Tracking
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
} from "react-native";
import {
  addMedication, getMedications, markDoseTaken, deleteMedication,
  bookAppointment, getAppointments, suggestFollowUp,
  submitFeedback,
  getWellnessPlan,
  logVitals, getVitals, logSymptom, getSymptoms,
  Medication5, Appointment, VitalsRecord, SymptomRecord, WellnessPlan,
} from "../services/api";
import { PatientProfileScreen } from "./PatientProfileScreen";

type Tab = "meds" | "followup" | "feedback" | "wellness" | "track";
const BLUE = "#0f4c81";
const GREEN = "#27ae60";

// ── helpers ───────────────────────────────────────────────────────────────────

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function StarRating({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <View style={styles.starRow}>
      <Text style={styles.starLabel}>{label}</Text>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <TouchableOpacity key={n} onPress={() => onChange(n)}>
            <Text style={[styles.star, n <= value && styles.starFilled]}>★</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// Simple bar chart using Views
function MiniBarChart({ data, label }: { data: number[]; label: string }) {
  if (data.length === 0) return null;
  const max = Math.max(...data, 1);
  const last14 = data.slice(-14);
  return (
    <View style={styles.chartContainer}>
      <Text style={styles.chartLabel}>{label}</Text>
      <View style={styles.chartBars}>
        {last14.map((v, i) => (
          <View key={i} style={styles.barWrapper}>
            <View style={[styles.bar, { height: Math.max(4, (v / max) * 60) }]} />
            <Text style={styles.barValue}>{v}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export function AftercareScreen() {
  const [patientId, setPatientId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("meds");

  // ── 5.1 Meds state ───────────────────────────────────────────────────────
  const [meds, setMeds] = useState<Medication5[]>([]);
  const [medsLoading, setMedsLoading] = useState(false);
  const [medName, setMedName] = useState("");
  const [medDose, setMedDose] = useState("");
  const [medFreq, setMedFreq] = useState("OD");
  const [medTimes, setMedTimes] = useState("");
  const [medDays, setMedDays] = useState("7");
  const [medAdding, setMedAdding] = useState(false);

  // ── 5.2 Follow-up state ──────────────────────────────────────────────────
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [apptsLoading, setApptsLoading] = useState(false);
  const [apptDoctor, setApptDoctor] = useState("");
  const [apptDept, setApptDept] = useState("");
  const [apptDate, setApptDate] = useState("");
  const [apptTime, setApptTime] = useState("");
  const [apptNotes, setApptNotes] = useState("");
  const [apptBooking, setApptBooking] = useState(false);
  const [suggestDiag, setSuggestDiag] = useState("");
  const [suggestion, setSuggestion] = useState<{ recommended_interval: string; reason: string; warning_signs: string[]; reply: string } | null>(null);
  const [suggestLoading, setSuggestLoading] = useState(false);

  // ── 5.3 Feedback state ───────────────────────────────────────────────────
  const [fbOverall, setFbOverall] = useState(0);
  const [fbDoctor, setFbDoctor] = useState(0);
  const [fbWait, setFbWait] = useState(0);
  const [fbApp, setFbApp] = useState(0);
  const [fbComments, setFbComments] = useState("");
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbSubmitted, setFbSubmitted] = useState(false);

  // ── 5.4 Wellness state ───────────────────────────────────────────────────
  const [wellnessConditions, setWellnessConditions] = useState("");
  const [wellnessPlan, setWellnessPlan] = useState<WellnessPlan | null>(null);
  const [wellnessLoading, setWellnessLoading] = useState(false);

  // ── 5.5 Track state ──────────────────────────────────────────────────────
  const [vSystolic, setVSystolic] = useState("");
  const [vDiastolic, setVDiastolic] = useState("");
  const [vGlucose, setVGlucose] = useState("");
  const [vWeight, setVWeight] = useState("");
  const [vHR, setVHR] = useState("");
  const [vTemp, setVTemp] = useState("");
  const [vNotes, setVNotes] = useState("");
  const [vitalsLog, setVitalsLog] = useState<VitalsRecord[]>([]);
  const [vitalsLogging, setVitalsLogging] = useState(false);

  const [sSymptoms, setSSymptoms] = useState("");
  const [sSeverity, setSSeverity] = useState(5);
  const [sNotes, setSNotes] = useState("");
  const [symptomsLog, setSymptomsLog] = useState<SymptomRecord[]>([]);
  const [symptomLogging, setSymptomLogging] = useState(false);

  // ── 5.1 Handlers ─────────────────────────────────────────────────────────

  const loadMeds = useCallback(async () => {
    if (!patientId) return;
    setMedsLoading(true);
    try { setMeds(await getMedications(patientId)); } catch {}
    finally { setMedsLoading(false); }
  }, [patientId]);

  const handleAddMed = async () => {
    if (!medName.trim() || !medDose.trim() || !medTimes.trim()) {
      Alert.alert("Required", "Name, dose, and times are required.");
      return;
    }
    const times = medTimes.split(",").map((t) => t.trim()).filter(Boolean);
    setMedAdding(true);
    try {
      await addMedication({ patient_id: patientId!, name: medName, dose: medDose, frequency: medFreq, times, duration_days: parseInt(medDays) || 7 });
      setMedName(""); setMedDose(""); setMedTimes(""); setMedDays("7");
      await loadMeds();
      Alert.alert("Added", "Medication reminder added.");
    } catch { Alert.alert("Error", "Failed to add medication."); }
    finally { setMedAdding(false); }
  };

  const handleMarkTaken = async (med: Medication5) => {
    const now = new Date();
    const date = now.toISOString().split("T")[0];
    const time = now.toTimeString().slice(0, 5);
    try {
      await markDoseTaken(med.med_id, date, time);
      await loadMeds();
      Alert.alert("Marked", `${med.name} marked as taken.`);
    } catch { Alert.alert("Error", "Failed to mark dose."); }
  };

  const handleDeleteMed = (med: Medication5) => {
    Alert.alert("Remove", `Remove ${med.name}?`, [
      { text: "Cancel" },
      {
        text: "Remove", style: "destructive",
        onPress: async () => {
          try { await deleteMedication(med.med_id); await loadMeds(); } catch {}
        },
      },
    ]);
  };

  // ── 5.2 Handlers ─────────────────────────────────────────────────────────

  const loadAppts = useCallback(async () => {
    if (!patientId) return;
    setApptsLoading(true);
    try { setAppts(await getAppointments(patientId)); } catch {}
    finally { setApptsLoading(false); }
  }, [patientId]);

  const handleBookAppt = async () => {
    if (!apptDoctor.trim() || !apptDept.trim() || !apptDate.trim() || !apptTime.trim()) {
      Alert.alert("Required", "Doctor, department, date, and time are required.");
      return;
    }
    setApptBooking(true);
    try {
      await bookAppointment({ patient_id: patientId!, doctor_name: apptDoctor, department: apptDept, date: apptDate, time: apptTime, notes: apptNotes });
      setApptDoctor(""); setApptDept(""); setApptDate(""); setApptTime(""); setApptNotes("");
      await loadAppts();
      Alert.alert("Booked", "Follow-up appointment booked.");
    } catch { Alert.alert("Error", "Failed to book appointment."); }
    finally { setApptBooking(false); }
  };

  const handleSuggest = async () => {
    if (!suggestDiag.trim()) { Alert.alert("Required", "Enter a diagnosis to get a suggestion."); return; }
    setSuggestLoading(true);
    try { setSuggestion(await suggestFollowUp(patientId!, suggestDiag)); }
    catch { Alert.alert("Error", "AI suggestion failed."); }
    finally { setSuggestLoading(false); }
  };

  // ── 5.3 Handlers ─────────────────────────────────────────────────────────

  const handleFeedback = async () => {
    if ([fbOverall, fbDoctor, fbWait, fbApp].some((r) => r === 0)) {
      Alert.alert("Required", "Please rate all 4 categories.");
      return;
    }
    setFbSubmitting(true);
    try {
      await submitFeedback({ patient_id: patientId!, overall_rating: fbOverall, doctor_rating: fbDoctor, waiting_time_rating: fbWait, app_experience_rating: fbApp, comments: fbComments });
      setFbSubmitted(true);
    } catch { Alert.alert("Error", "Failed to submit feedback."); }
    finally { setFbSubmitting(false); }
  };

  // ── 5.4 Handlers ─────────────────────────────────────────────────────────

  const handleWellness = async () => {
    const conditions = wellnessConditions.split(",").map((c) => c.trim()).filter(Boolean);
    if (conditions.length === 0) { Alert.alert("Required", "Enter at least one condition."); return; }
    setWellnessLoading(true);
    try { const data = await getWellnessPlan(patientId!, conditions); setWellnessPlan(data.plan); }
    catch { Alert.alert("Error", "Wellness plan generation failed."); }
    finally { setWellnessLoading(false); }
  };

  // ── 5.5 Handlers ─────────────────────────────────────────────────────────

  const loadVitals = useCallback(async () => {
    if (!patientId) return;
    try { setVitalsLog(await getVitals(patientId)); } catch {}
  }, [patientId]);

  const loadSymptoms = useCallback(async () => {
    if (!patientId) return;
    try { setSymptomsLog(await getSymptoms(patientId)); } catch {}
  }, [patientId]);

  const handleLogVitals = async () => {
    const payload: Record<string, number | string | undefined> = { patient_id: patientId! };
    if (vSystolic) payload.systolic_bp = parseFloat(vSystolic);
    if (vDiastolic) payload.diastolic_bp = parseFloat(vDiastolic);
    if (vGlucose) payload.glucose = parseFloat(vGlucose);
    if (vWeight) payload.weight_kg = parseFloat(vWeight);
    if (vHR) payload.heart_rate = parseFloat(vHR);
    if (vTemp) payload.temperature_f = parseFloat(vTemp);
    if (vNotes) payload.notes = vNotes;
    if (Object.keys(payload).length <= 1) { Alert.alert("Required", "Enter at least one vital value."); return; }
    setVitalsLogging(true);
    try {
      await logVitals(payload as any);
      setVSystolic(""); setVDiastolic(""); setVGlucose(""); setVWeight(""); setVHR(""); setVTemp(""); setVNotes("");
      await loadVitals();
      Alert.alert("Logged", "Vitals saved.");
    } catch { Alert.alert("Error", "Failed to log vitals."); }
    finally { setVitalsLogging(false); }
  };

  const handleLogSymptom = async () => {
    const symptoms = sSymptoms.split(",").map((s) => s.trim()).filter(Boolean);
    if (symptoms.length === 0) { Alert.alert("Required", "Enter at least one symptom."); return; }
    setSymptomLogging(true);
    try {
      await logSymptom({ patient_id: patientId!, symptoms, severity: sSeverity, notes: sNotes });
      setSSymptoms(""); setSSeverity(5); setSNotes("");
      await loadSymptoms();
      Alert.alert("Logged", "Symptom diary entry saved.");
    } catch { Alert.alert("Error", "Failed to log symptoms."); }
    finally { setSymptomLogging(false); }
  };

  // Tab change side effects
  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    if (tab === "meds") loadMeds();
    if (tab === "followup") loadAppts();
    if (tab === "track") { loadVitals(); loadSymptoms(); }
  };

  // ── Patient gate ──────────────────────────────────────────────────────────
  if (!patientId) return <PatientProfileScreen onPatientReady={setPatientId} />;

  const tabs: { key: Tab; label: string }[] = [
    { key: "meds", label: "Meds" },
    { key: "followup", label: "Follow-up" },
    { key: "feedback", label: "Feedback" },
    { key: "wellness", label: "Wellness" },
    { key: "track", label: "Track" },
  ];

  const FREQ_OPTIONS = ["OD", "BD", "TDS", "QDS"];
  const SEV_COLORS = ["#27ae60", "#27ae60", "#f39c12", "#f39c12", "#f39c12", "#e67e22", "#e67e22", "#c0392b", "#c0392b", "#c0392b"];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Recovery & Care</Text>
          <Text style={styles.headerSub}>Patient: {patientId}</Text>
        </View>
        <TouchableOpacity onPress={() => setPatientId(null)} style={styles.changeBtn}>
          <Text style={styles.changeBtnText}>Change</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll}>
        <View style={styles.tabBar}>
          {tabs.map((t) => (
            <TouchableOpacity key={t.key} style={[styles.tabBtn, activeTab === t.key && styles.tabBtnActive]} onPress={() => handleTabChange(t.key)}>
              <Text style={[styles.tabBtnText, activeTab === t.key && styles.tabBtnTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <ScrollView style={styles.content} contentContainerStyle={{ padding: 16, gap: 16 }}>

        {/* ── 5.1 Meds ─────────────────────────────────────────────────── */}
        {activeTab === "meds" && (
          <>
            <SectionCard title="Add Medication Reminder (5.1)">
              <Text style={styles.helpText}>Set up daily reminders. Enter times as comma-separated HH:MM values.</Text>

              <Text style={styles.fieldLabel}>Drug Name</Text>
              <TextInput style={styles.input} value={medName} onChangeText={setMedName} placeholder="e.g. Metformin" />

              <Text style={styles.fieldLabel}>Dose</Text>
              <TextInput style={styles.input} value={medDose} onChangeText={setMedDose} placeholder="e.g. 500mg" />

              <Text style={styles.fieldLabel}>Frequency</Text>
              <View style={styles.chipRow}>
                {FREQ_OPTIONS.map((f) => (
                  <TouchableOpacity key={f} style={[styles.chip, medFreq === f && styles.chipActive]} onPress={() => setMedFreq(f)}>
                    <Text style={[styles.chipText, medFreq === f && styles.chipTextActive]}>{f}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Times (comma-separated)</Text>
              <TextInput style={styles.input} value={medTimes} onChangeText={setMedTimes} placeholder="e.g. 08:00, 14:00, 20:00" />

              <Text style={styles.fieldLabel}>Duration (days)</Text>
              <TextInput style={styles.input} value={medDays} onChangeText={setMedDays} placeholder="7" keyboardType="numeric" />

              <TouchableOpacity style={styles.primaryBtn} onPress={handleAddMed} disabled={medAdding}>
                {medAdding ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Add Reminder</Text>}
              </TouchableOpacity>
            </SectionCard>

            <SectionCard title="Medication Schedule">
              <TouchableOpacity style={styles.secondaryBtn} onPress={loadMeds}>
                <Text style={styles.secondaryBtnText}>Refresh</Text>
              </TouchableOpacity>
              {medsLoading && <ActivityIndicator color={BLUE} />}
              {!medsLoading && meds.length === 0 && <Text style={styles.emptyText}>No medications added yet.</Text>}
              {meds.map((med) => {
                const takenToday = med.taken_log.filter((l) => l.date === new Date().toISOString().split("T")[0]).length;
                return (
                  <View key={med.med_id} style={styles.medCard}>
                    <View style={styles.medHeader}>
                      <Text style={styles.medName}>{med.name}</Text>
                      <TouchableOpacity onPress={() => handleDeleteMed(med)}>
                        <Text style={styles.deleteBtn}>✕</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.medDetail}>{med.dose} — {med.frequency} ({med.times.join(", ")})</Text>
                    <Text style={styles.medDetail}>Duration: {med.duration_days} days · Taken today: {takenToday}×</Text>
                    <TouchableOpacity style={styles.takenBtn} onPress={() => handleMarkTaken(med)}>
                      <Text style={styles.takenBtnText}>Mark Dose Taken Now</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </SectionCard>
          </>
        )}

        {/* ── 5.2 Follow-up ────────────────────────────────────────────── */}
        {activeTab === "followup" && (
          <>
            <SectionCard title="AI Follow-up Suggestion (5.2)">
              <Text style={styles.helpText}>Enter the diagnosis to get an AI-recommended follow-up interval.</Text>
              <TextInput style={styles.input} value={suggestDiag} onChangeText={setSuggestDiag} placeholder="e.g. Type 2 Diabetes" />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleSuggest} disabled={suggestLoading}>
                {suggestLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Get AI Suggestion</Text>}
              </TouchableOpacity>
              {suggestion && (
                <View style={styles.suggestionBox}>
                  <Text style={styles.suggestionInterval}>{suggestion.recommended_interval}</Text>
                  <Text style={styles.suggestionReason}>{suggestion.reason}</Text>
                  <Text style={styles.sectionLabel}>Warning Signs</Text>
                  {suggestion.warning_signs.map((w, i) => <Text key={i} style={styles.listItem}>• {w}</Text>)}
                  <View style={styles.replyBox}>
                    <Text style={styles.replyText}>{suggestion.reply}</Text>
                  </View>
                </View>
              )}
            </SectionCard>

            <SectionCard title="Book Follow-up Appointment">
              <Text style={styles.fieldLabel}>Doctor Name</Text>
              <TextInput style={styles.input} value={apptDoctor} onChangeText={setApptDoctor} placeholder="e.g. Dr. Ramesh Kumar" />
              <Text style={styles.fieldLabel}>Department</Text>
              <TextInput style={styles.input} value={apptDept} onChangeText={setApptDept} placeholder="e.g. General Medicine" />
              <Text style={styles.fieldLabel}>Date (YYYY-MM-DD)</Text>
              <TextInput style={styles.input} value={apptDate} onChangeText={setApptDate} placeholder="e.g. 2026-04-25" />
              <Text style={styles.fieldLabel}>Time (HH:MM)</Text>
              <TextInput style={styles.input} value={apptTime} onChangeText={setApptTime} placeholder="e.g. 10:30" />
              <Text style={styles.fieldLabel}>Notes (optional)</Text>
              <TextInput style={[styles.input, { minHeight: 55, textAlignVertical: "top" }]} value={apptNotes} onChangeText={setApptNotes} placeholder="Any additional notes..." multiline />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleBookAppt} disabled={apptBooking}>
                {apptBooking ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Book Appointment</Text>}
              </TouchableOpacity>
            </SectionCard>

            <SectionCard title="Upcoming Appointments">
              <TouchableOpacity style={styles.secondaryBtn} onPress={loadAppts}>
                <Text style={styles.secondaryBtnText}>Refresh</Text>
              </TouchableOpacity>
              {apptsLoading && <ActivityIndicator color={BLUE} />}
              {!apptsLoading && appts.length === 0 && <Text style={styles.emptyText}>No appointments booked yet.</Text>}
              {appts.map((appt) => (
                <View key={appt.appt_id} style={[styles.apptCard, appt.status === "completed" && styles.apptCardDone]}>
                  <View style={styles.apptHeader}>
                    <Text style={styles.apptDoctor}>{appt.doctor_name}</Text>
                    <View style={[styles.statusBadge, appt.status === "scheduled" ? styles.badgeScheduled : styles.badgeDone]}>
                      <Text style={styles.statusBadgeText}>{appt.status.toUpperCase()}</Text>
                    </View>
                  </View>
                  <Text style={styles.apptDetail}>{appt.department} · {appt.date} at {appt.time}</Text>
                  {appt.notes !== "" && <Text style={styles.apptNotes}>{appt.notes}</Text>}
                </View>
              ))}
            </SectionCard>
          </>
        )}

        {/* ── 5.3 Feedback ─────────────────────────────────────────────── */}
        {activeTab === "feedback" && (
          <SectionCard title="Post-Visit Survey (5.3)">
            {fbSubmitted ? (
              <View style={styles.thankBox}>
                <Text style={styles.thankIcon}>🙏</Text>
                <Text style={styles.thankText}>Thank you for your feedback!</Text>
                <TouchableOpacity onPress={() => { setFbSubmitted(false); setFbOverall(0); setFbDoctor(0); setFbWait(0); setFbApp(0); setFbComments(""); }}>
                  <Text style={styles.secondaryBtnText}>Submit Another</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <Text style={styles.helpText}>Rate your experience after today's visit.</Text>
                <StarRating value={fbOverall} onChange={setFbOverall} label="Overall Experience" />
                <StarRating value={fbDoctor} onChange={setFbDoctor} label="Doctor Rating" />
                <StarRating value={fbWait} onChange={setFbWait} label="Waiting Time" />
                <StarRating value={fbApp} onChange={setFbApp} label="App Experience" />
                <Text style={styles.fieldLabel}>Additional Comments</Text>
                <TextInput style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]} value={fbComments} onChangeText={setFbComments} placeholder="Any other feedback..." multiline />
                <TouchableOpacity style={styles.primaryBtn} onPress={handleFeedback} disabled={fbSubmitting}>
                  {fbSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Submit Feedback</Text>}
                </TouchableOpacity>
              </>
            )}
          </SectionCard>
        )}

        {/* ── 5.4 Wellness ─────────────────────────────────────────────── */}
        {activeTab === "wellness" && (
          <SectionCard title="AI Wellness Plan (5.4)">
            <Text style={styles.helpText}>Enter your conditions (comma-separated) to get a personalised wellness plan.</Text>
            <TextInput style={styles.input} value={wellnessConditions} onChangeText={setWellnessConditions} placeholder="e.g. Diabetes Type 2, Hypertension" />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleWellness} disabled={wellnessLoading}>
              {wellnessLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Generate Wellness Plan</Text>}
            </TouchableOpacity>

            {wellnessPlan && (
              <>
                <View style={styles.summaryBanner}>
                  <Text style={styles.summaryBannerText}>{wellnessPlan.summary}</Text>
                </View>
                {[
                  { title: "Diet", items: wellnessPlan.diet, color: "#27ae60" },
                  { title: "Exercise", items: wellnessPlan.exercise, color: "#2980b9" },
                  { title: "Lifestyle", items: wellnessPlan.lifestyle, color: "#8e44ad" },
                  { title: "Avoid", items: wellnessPlan.avoid, color: "#c0392b" },
                  { title: "Self-Monitoring", items: wellnessPlan.monitoring, color: "#e67e22" },
                ].map(({ title, items, color }) => (
                  <View key={title} style={[styles.wellnessSection, { borderLeftColor: color }]}>
                    <Text style={[styles.wellnessSectionTitle, { color }]}>{title}</Text>
                    {items.map((item, i) => <Text key={i} style={styles.listItem}>• {item}</Text>)}
                  </View>
                ))}
                <Text style={styles.disclaimer}>{wellnessPlan.disclaimer}</Text>
              </>
            )}
          </SectionCard>
        )}

        {/* ── 5.5 Track ────────────────────────────────────────────────── */}
        {activeTab === "track" && (
          <>
            <SectionCard title="Log Vitals (5.5)">
              <Text style={styles.helpText}>Enter any vitals you measured today. Leave empty fields blank.</Text>
              {[
                { label: "Systolic BP (mmHg)", value: vSystolic, set: setVSystolic },
                { label: "Diastolic BP (mmHg)", value: vDiastolic, set: setVDiastolic },
                { label: "Glucose (mg/dL)", value: vGlucose, set: setVGlucose },
                { label: "Weight (kg)", value: vWeight, set: setVWeight },
                { label: "Heart Rate (bpm)", value: vHR, set: setVHR },
                { label: "Temperature (°F)", value: vTemp, set: setVTemp },
              ].map(({ label, value, set }) => (
                <View key={label} style={styles.vitalsRow}>
                  <Text style={styles.vitalsLabel}>{label}</Text>
                  <TextInput style={[styles.input, styles.vitalsInput]} value={value} onChangeText={set} placeholder="—" keyboardType="decimal-pad" />
                </View>
              ))}
              <TextInput style={[styles.input, { minHeight: 50, textAlignVertical: "top" }]} value={vNotes} onChangeText={setVNotes} placeholder="Notes (optional)" multiline />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleLogVitals} disabled={vitalsLogging}>
                {vitalsLogging ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Log Vitals</Text>}
              </TouchableOpacity>

              {vitalsLog.length > 0 && (
                <>
                  <MiniBarChart data={vitalsLog.map((v) => v.systolic_bp ?? 0).filter((v) => v > 0)} label="Systolic BP (last 14)" />
                  <MiniBarChart data={vitalsLog.map((v) => v.glucose ?? 0).filter((v) => v > 0)} label="Glucose (last 14)" />
                  <Text style={styles.sectionLabel}>Recent Vitals</Text>
                  {vitalsLog.slice(-5).reverse().map((v) => (
                    <View key={v.vitals_id} style={styles.logEntry}>
                      <Text style={styles.logDate}>{v.date}</Text>
                      <Text style={styles.logValues}>
                        {v.systolic_bp ? `BP: ${v.systolic_bp}/${v.diastolic_bp}  ` : ""}
                        {v.glucose ? `Glucose: ${v.glucose}  ` : ""}
                        {v.heart_rate ? `HR: ${v.heart_rate}  ` : ""}
                        {v.weight_kg ? `Wt: ${v.weight_kg}kg` : ""}
                      </Text>
                    </View>
                  ))}
                </>
              )}
            </SectionCard>

            <SectionCard title="Symptom Diary (5.5)">
              <Text style={styles.fieldLabel}>Symptoms (comma-separated)</Text>
              <TextInput style={styles.input} value={sSymptoms} onChangeText={setSSymptoms} placeholder="e.g. Headache, Fatigue, Nausea" />
              <Text style={styles.fieldLabel}>Severity: {sSeverity}/10</Text>
              <View style={styles.severityRow}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <TouchableOpacity key={n} style={[styles.sevBtn, { backgroundColor: n <= sSeverity ? SEV_COLORS[n - 1] : "#eee" }]} onPress={() => setSSeverity(n)}>
                    <Text style={[styles.sevBtnText, n <= sSeverity && { color: "#fff" }]}>{n}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput style={[styles.input, { minHeight: 50, textAlignVertical: "top" }]} value={sNotes} onChangeText={setSNotes} placeholder="Notes..." multiline />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleLogSymptom} disabled={symptomLogging}>
                {symptomLogging ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Log Symptoms</Text>}
              </TouchableOpacity>

              {symptomsLog.length > 0 && (
                <>
                  <Text style={styles.sectionLabel}>Recent Entries</Text>
                  {symptomsLog.slice(0, 5).map((s) => (
                    <View key={s.symptom_id} style={styles.logEntry}>
                      <Text style={styles.logDate}>{s.date} — Severity {s.severity}/10</Text>
                      <Text style={styles.logValues}>{s.symptoms.join(", ")}</Text>
                    </View>
                  ))}
                </>
              )}
            </SectionCard>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const SEV_COLORS = ["#27ae60","#27ae60","#f39c12","#f39c12","#f39c12","#e67e22","#e67e22","#c0392b","#c0392b","#c0392b"];

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f0f4f8" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#e0e8f0" },
  headerTitle: { fontSize: 18, fontWeight: "700", color: BLUE },
  headerSub: { fontSize: 12, color: "#888" },
  changeBtn: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: "#e8f0fa", borderRadius: 8 },
  changeBtnText: { color: BLUE, fontWeight: "600", fontSize: 13 },
  tabScroll: { maxHeight: 46, backgroundColor: "#fff" },
  tabBar: { flexDirection: "row", paddingHorizontal: 12, gap: 4, alignItems: "center", height: 46 },
  tabBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, backgroundColor: "#f0f4f8" },
  tabBtnActive: { backgroundColor: BLUE },
  tabBtnText: { fontSize: 13, color: "#555", fontWeight: "500" },
  tabBtnTextActive: { color: "#fff", fontWeight: "700" },
  content: { flex: 1 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 12, elevation: 2, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  cardTitle: { fontSize: 15, fontWeight: "700", color: BLUE },
  helpText: { fontSize: 13, color: "#666", lineHeight: 18 },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: "#555", textTransform: "uppercase", letterSpacing: 0.5 },
  sectionLabel: { fontSize: 12, fontWeight: "700", color: "#555", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 4 },
  input: { borderWidth: 1, borderColor: "#dce3ec", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9, fontSize: 15, color: "#222", backgroundColor: "#fafcff" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: "#c5d5e8", backgroundColor: "#f0f5fb" },
  chipActive: { backgroundColor: BLUE, borderColor: BLUE },
  chipText: { fontSize: 13, color: "#444" },
  chipTextActive: { color: "#fff", fontWeight: "600" },
  primaryBtn: { backgroundColor: BLUE, borderRadius: 10, paddingVertical: 13, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  secondaryBtn: { borderWidth: 1, borderColor: BLUE, borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  secondaryBtnText: { color: BLUE, fontSize: 14, fontWeight: "600" },
  emptyText: { textAlign: "center", color: "#aaa", fontSize: 14, paddingVertical: 8 },
  medCard: { borderWidth: 1, borderColor: "#dce3ec", borderRadius: 10, padding: 12, gap: 6 },
  medHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  medName: { fontWeight: "700", color: "#1a2a3a", fontSize: 15 },
  deleteBtn: { color: "#c0392b", fontSize: 16, paddingHorizontal: 4 },
  medDetail: { fontSize: 13, color: "#666" },
  takenBtn: { backgroundColor: GREEN, borderRadius: 8, paddingVertical: 8, alignItems: "center", marginTop: 4 },
  takenBtnText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  suggestionBox: { backgroundColor: "#eaf4ff", borderRadius: 10, padding: 12, gap: 6, borderLeftWidth: 3, borderLeftColor: BLUE },
  suggestionInterval: { fontSize: 20, fontWeight: "700", color: BLUE },
  suggestionReason: { fontSize: 13, color: "#555" },
  listItem: { fontSize: 14, color: "#333", lineHeight: 22 },
  replyBox: { backgroundColor: "#fff", borderRadius: 8, padding: 10, marginTop: 4 },
  replyText: { fontSize: 14, color: "#1a2a3a", lineHeight: 20 },
  apptCard: { borderWidth: 1, borderColor: "#dce3ec", borderRadius: 10, padding: 12, gap: 4 },
  apptCardDone: { opacity: 0.65 },
  apptHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  apptDoctor: { fontWeight: "700", color: "#1a2a3a", fontSize: 14, flex: 1 },
  statusBadge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  badgeScheduled: { backgroundColor: BLUE },
  badgeDone: { backgroundColor: GREEN },
  statusBadgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  apptDetail: { fontSize: 13, color: "#666" },
  apptNotes: { fontSize: 12, color: "#999", fontStyle: "italic" },
  starRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  starLabel: { fontSize: 14, color: "#333", flex: 1 },
  stars: { flexDirection: "row", gap: 4 },
  star: { fontSize: 28, color: "#ddd" },
  starFilled: { color: "#f39c12" },
  thankBox: { alignItems: "center", gap: 12, paddingVertical: 16 },
  thankIcon: { fontSize: 48 },
  thankText: { fontSize: 18, fontWeight: "700", color: BLUE },
  summaryBanner: { backgroundColor: BLUE, borderRadius: 10, padding: 12 },
  summaryBannerText: { color: "#fff", fontSize: 14, fontWeight: "600", lineHeight: 20, textAlign: "center" },
  wellnessSection: { borderLeftWidth: 3, borderRadius: 4, paddingLeft: 10, gap: 2 },
  wellnessSectionTitle: { fontWeight: "700", fontSize: 13, marginBottom: 2 },
  disclaimer: { fontSize: 11, color: "#aaa", fontStyle: "italic" },
  vitalsRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  vitalsLabel: { flex: 1, fontSize: 13, color: "#444" },
  vitalsInput: { width: 100, textAlign: "right" },
  chartContainer: { gap: 4 },
  chartLabel: { fontSize: 11, fontWeight: "600", color: "#666" },
  chartBars: { flexDirection: "row", alignItems: "flex-end", gap: 3, height: 70 },
  barWrapper: { flex: 1, alignItems: "center", gap: 1 },
  bar: { width: "100%", backgroundColor: BLUE, borderRadius: 2, minHeight: 4 },
  barValue: { fontSize: 7, color: "#888" },
  severityRow: { flexDirection: "row", gap: 4 },
  sevBtn: { flex: 1, paddingVertical: 8, borderRadius: 6, alignItems: "center" },
  sevBtnText: { fontSize: 12, fontWeight: "600", color: "#666" },
  logEntry: { borderLeftWidth: 2, borderLeftColor: "#c5d5e8", paddingLeft: 8, gap: 2 },
  logDate: { fontSize: 11, color: "#888" },
  logValues: { fontSize: 13, color: "#333" },
});
