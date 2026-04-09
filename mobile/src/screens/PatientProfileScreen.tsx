import React, { useState } from "react";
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
import { createPatient, getPatient, PatientProfileInput } from "../services/api";

interface Props {
  onPatientReady: (patientId: string) => void;
}

const GENDERS = ["Male", "Female", "Other"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];

function TagInput({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
}) {
  const [input, setInput] = useState("");

  const add = () => {
    const trimmed = input.trim();
    if (trimmed && !values.includes(trimmed)) {
      onChange([...values, trimmed]);
    }
    setInput("");
  };

  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.tagRow}>
        {values.map((v) => (
          <View key={v} style={styles.tag}>
            <Text style={styles.tagText}>{v}</Text>
            <TouchableOpacity onPress={() => onChange(values.filter((x) => x !== v))}>
              <Text style={styles.tagRemove}>×</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
      <View style={styles.tagInputRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={input}
          onChangeText={setInput}
          placeholder={placeholder}
          onSubmitEditing={add}
          returnKeyType="done"
        />
        <TouchableOpacity style={styles.addBtn} onPress={add}>
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function PatientProfileScreen({ onPatientReady }: Props) {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("Male");
  const [bloodGroup, setBloodGroup] = useState("Unknown");
  const [phone, setPhone] = useState("");
  const [conditions, setConditions] = useState<string[]>([]);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [medications, setMedications] = useState<string[]>([]);
  const [patientId, setPatientId] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!name.trim() || !age.trim()) {
      Alert.alert("Required", "Name and age are required.");
      return;
    }
    setLoading(true);
    try {
      const data: PatientProfileInput = {
        name: name.trim(),
        age: parseInt(age, 10),
        gender,
        blood_group: bloodGroup,
        phone: phone.trim(),
        known_conditions: conditions,
        allergies,
        current_medications: medications,
      };
      const profile = await createPatient(data);
      setPatientId(profile.patient_id);
      Alert.alert(
        "Patient Registered",
        `Patient ID: ${profile.patient_id}\n\nSave this ID for future consultations.`,
        [{ text: "Start Consultation", onPress: () => onPatientReady(profile.patient_id) }]
      );
    } catch (err) {
      Alert.alert("Error", "Could not register patient. Check server connection.");
    } finally {
      setLoading(false);
    }
  };

  const handleLookup = async () => {
    if (!patientId.trim()) return;
    setLoading(true);
    try {
      const profile = await getPatient(patientId.trim().toUpperCase());
      setName(profile.name);
      setAge(String(profile.age));
      setGender(profile.gender);
      setBloodGroup(profile.blood_group || "Unknown");
      setPhone(profile.phone || "");
      setConditions(profile.known_conditions);
      setAllergies(profile.allergies);
      setMedications(profile.current_medications);
      Alert.alert("Patient Found", `Loaded profile for ${profile.name}`);
    } catch {
      Alert.alert("Not Found", "No patient with that ID.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Patient Registration</Text>
        <Text style={styles.subtitle}>Module 3 — OPD Consultation</Text>

        {/* Lookup existing */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Returning Patient?</Text>
          <View style={styles.tagInputRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Enter Patient ID (e.g. A3F2B1)"
              value={patientId}
              onChangeText={setPatientId}
              autoCapitalize="characters"
            />
            <TouchableOpacity style={styles.addBtn} onPress={handleLookup}>
              <Text style={styles.addBtnText}>Load</Text>
            </TouchableOpacity>
          </View>
          {patientId !== "" && (
            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 8 }]}
              onPress={() => onPatientReady(patientId.toUpperCase())}
            >
              <Text style={styles.primaryBtnText}>Continue with ID</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* New patient form */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>New Patient</Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Priya Sharma" />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Age *</Text>
            <TextInput
              style={styles.input}
              value={age}
              onChangeText={setAge}
              placeholder="e.g. 34"
              keyboardType="numeric"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Gender</Text>
            <View style={styles.chipRow}>
              {GENDERS.map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[styles.chip, gender === g && styles.chipActive]}
                  onPress={() => setGender(g)}
                >
                  <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Blood Group</Text>
            <View style={styles.chipRow}>
              {BLOOD_GROUPS.map((bg) => (
                <TouchableOpacity
                  key={bg}
                  style={[styles.chip, bloodGroup === bg && styles.chipActive]}
                  onPress={() => setBloodGroup(bg)}
                >
                  <Text style={[styles.chipText, bloodGroup === bg && styles.chipTextActive]}>{bg}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Phone</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="e.g. +91 9876543210"
              keyboardType="phone-pad"
            />
          </View>

          <TagInput
            label="Known Conditions"
            values={conditions}
            onChange={setConditions}
            placeholder="e.g. Diabetes, Hypertension"
          />

          <TagInput
            label="Allergies"
            values={allergies}
            onChange={setAllergies}
            placeholder="e.g. Penicillin, Sulfa"
          />

          <TagInput
            label="Current Medications"
            values={medications}
            onChange={setMedications}
            placeholder="e.g. Metformin 500mg"
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleCreate} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>Register & Start Consultation</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const BLUE = "#0f4c81";

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f0f4f8" },
  scroll: { padding: 16, gap: 16 },
  title: { fontSize: 22, fontWeight: "700", color: BLUE },
  subtitle: { fontSize: 13, color: "#666", marginBottom: 4 },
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
  fieldGroup: { gap: 4 },
  label: { fontSize: 12, fontWeight: "600", color: "#555", textTransform: "uppercase", letterSpacing: 0.5 },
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
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#c5d5e8",
    backgroundColor: "#f0f5fb",
  },
  chipActive: { backgroundColor: BLUE, borderColor: BLUE },
  chipText: { fontSize: 13, color: "#444" },
  chipTextActive: { color: "#fff", fontWeight: "600" },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 4 },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e3f0ff",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 4,
  },
  tagText: { fontSize: 13, color: BLUE },
  tagRemove: { fontSize: 16, color: BLUE, lineHeight: 18 },
  tagInputRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  addBtn: {
    backgroundColor: BLUE,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  addBtnText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  primaryBtn: {
    backgroundColor: BLUE,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
