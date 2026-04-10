import axios from "axios";

// Change to your backend's IP during development
// e.g. "http://192.168.1.100:8001" — run `ipconfig` to find your PC's IP
const BACKEND_URL = "http://192.168.1.100:8001";
const API_KEY = "change-this-secret-key"; // Must match INTERNAL_API_KEY in backend .env

const client = axios.create({
  baseURL: BACKEND_URL,
  headers: { "x-api-key": API_KEY },
  timeout: 60000,
});

// ── Triage ────────────────────────────────────────────────────────────────────

export interface ChatResponse {
  session_id: string;
  response_text: string;
  triage_level: "EMERGENCY" | "URGENT" | "NON_URGENT" | null;
  audio_base64: string | null;
}

export async function sendMessage(
  message: string,
  sessionId: string,
  language: "English" | "Hindi" | "Tamil" = "English"
): Promise<ChatResponse> {
  const resp = await client.post<ChatResponse>("/voice/chat", {
    message,
    session_id: sessionId,
    language,
  });
  return resp.data;
}

// ── Hospitals ────────────────────────────────────────────────────────────────

export interface Hospital {
  name: string;
  address: string;
  phone: string;
  lat: number;
  lng: number;
}

export async function getNearbyHospitals(
  lat: number,
  lng: number
): Promise<Hospital[]> {
  const resp = await client.get<{ hospitals: Hospital[] }>(
    `/hospitals/nearby?lat=${lat}&lng=${lng}`
  );
  return resp.data.hospitals;
}

// ── Emergency ────────────────────────────────────────────────────────────────

export async function dispatchEmergency(
  location: string,
  triageLevel: string,
  contactNumber?: string
): Promise<{ call: object; sms: object | null }> {
  const resp = await client.post("/emergency/dispatch", {
    location,
    triage_level: triageLevel,
    contact_number: contactNumber ?? null,
  });
  return resp.data;
}

// ── Module 3: Patient Profile ────────────────────────────────────────────────

export interface PatientProfile {
  patient_id: string;
  name: string;
  age: number;
  gender: string;
  blood_group: string;
  phone: string;
  known_conditions: string[];
  allergies: string[];
  current_medications: string[];
  previous_visits: Record<string, string>[];
}

export interface PatientProfileInput {
  name: string;
  age: number;
  gender: string;
  blood_group?: string;
  phone?: string;
  known_conditions?: string[];
  allergies?: string[];
  current_medications?: string[];
}

export async function createPatient(data: PatientProfileInput): Promise<PatientProfile> {
  const resp = await client.post<PatientProfile>("/consultation/patient", data);
  return resp.data;
}

export async function getPatient(patientId: string): Promise<PatientProfile> {
  const resp = await client.get<PatientProfile>(`/consultation/patient/${patientId}`);
  return resp.data;
}

export async function updatePatient(
  patientId: string,
  data: PatientProfileInput
): Promise<PatientProfile> {
  const resp = await client.put<PatientProfile>(`/consultation/patient/${patientId}`, data);
  return resp.data;
}

// ── Module 3: Patient Summary (3.1) ─────────────────────────────────────────

export interface PatientSummaryResponse {
  patient_id: string;
  summary: string;
  audio_base64: string | null;
}

export async function getPatientSummary(patientId: string): Promise<PatientSummaryResponse> {
  const resp = await client.get<PatientSummaryResponse>(
    `/consultation/patient/${patientId}/summary`
  );
  return resp.data;
}

// ── Module 3: Diagnosis (3.3) ────────────────────────────────────────────────

export interface Diagnosis {
  condition: string;
  likelihood: "High" | "Medium" | "Low";
  reasoning: string;
}

export interface DiagnosisResponse {
  diagnoses: Diagnosis[];
  investigations: string[];
  reply: string;
  red_flags: string[];
  audio_base64: string | null;
}

export async function getDiagnosis(
  patientId: string,
  transcript: string,
  language: "English" | "Hindi" | "Tamil" = "English"
): Promise<DiagnosisResponse> {
  const resp = await client.post<DiagnosisResponse>("/consultation/diagnose", {
    patient_id: patientId,
    transcript,
    language,
  });
  return resp.data;
}

// ── Module 3: Treatment Plan (3.5) ───────────────────────────────────────────

export interface Medication {
  name: string;
  dose: string;
  frequency: string;
  duration: string;
}

export interface TreatmentResponse {
  medications: Medication[];
  lifestyle: string[];
  follow_up: string;
  disclaimer: string;
}

export async function getTreatmentPlan(
  patientId: string,
  diagnosis: string,
  language: "English" | "Hindi" | "Tamil" = "English"
): Promise<TreatmentResponse> {
  const resp = await client.post<TreatmentResponse>("/consultation/treatment", {
    patient_id: patientId,
    diagnosis,
    language,
  });
  return resp.data;
}

// ── Module 3: Save Notes (3.6) ───────────────────────────────────────────────

export async function saveConsultationNotes(data: {
  patient_id: string;
  session_id?: string;
  complaint?: string;
  transcript?: string;
  diagnosis?: string;
  treatment?: string;
  doctor_notes?: string;
}): Promise<{ saved: boolean; patient_id: string; visit_date: string }> {
  const resp = await client.post("/consultation/notes", data);
  return resp.data;
}

// ── Module 3: Referral PDF (3.7) ─────────────────────────────────────────────

export function getReferralEndpoint(): string {
  return `${BACKEND_URL}/consultation/referral`;
}

export function getApiKey(): string {
  return API_KEY;
}

// ── Module 4: Lab Tests Catalog ───────────────────────────────────────────────

export async function getLabTestCatalog(): Promise<string[]> {
  const resp = await client.get<{ tests: string[] }>("/lab/tests");
  return resp.data.tests;
}

// ── Module 4: Lab Orders (4.3) ────────────────────────────────────────────────

export interface LabOrder {
  order_id: string;
  patient_id: string;
  tests: string[];
  notes: string;
  status: string;
  created_at: string;
  status_history: { status: string; timestamp: string }[];
}

export async function createLabOrder(
  patientId: string,
  tests: string[],
  notes?: string
): Promise<LabOrder> {
  const resp = await client.post<LabOrder>("/lab/order", {
    patient_id: patientId,
    tests,
    notes: notes ?? "",
  });
  return resp.data;
}

export async function getPatientOrders(patientId: string): Promise<LabOrder[]> {
  const resp = await client.get<{ orders: LabOrder[] }>(`/lab/order/${patientId}`);
  return resp.data.orders;
}

export async function updateOrderStatus(
  orderId: string,
  status: string
): Promise<LabOrder> {
  const resp = await client.put<LabOrder>(`/lab/order/${orderId}/status`, { status });
  return resp.data;
}

// ── Module 4: Lab Results (4.1) ───────────────────────────────────────────────

export interface LabTestInput {
  test_name: string;
  value: number;
  unit?: string;
}

export interface LabResultItem {
  test_name: string;
  value: number;
  unit: string;
  status: "normal" | "low" | "high" | "critical_low" | "critical_high" | "unknown";
  color: "green" | "yellow" | "red" | "grey";
  normal_range: string;
  is_critical: boolean;
  flag_message: string;
}

export interface LabResultsSummary {
  total: number;
  critical: number;
  abnormal: number;
  normal: number;
}

export interface LabResultsResponse {
  result_id: string;
  submitted_at: string;
  results: LabResultItem[];
  summary: LabResultsSummary;
  has_critical: boolean;
  critical_tests: string[];
  interpretation: string;
  notification: LabNotification;
}

export async function submitLabResults(
  patientId: string,
  results: LabTestInput[]
): Promise<LabResultsResponse> {
  const resp = await client.post<LabResultsResponse>("/lab/results", {
    patient_id: patientId,
    results,
  });
  return resp.data;
}

export async function getPatientLabResults(patientId: string): Promise<{ result_sets: LabResultsResponse[] }> {
  const resp = await client.get(`/lab/results/${patientId}`);
  return resp.data;
}

// ── Module 4: Notifications (4.2) ─────────────────────────────────────────────

export interface LabNotification {
  notif_id: string;
  patient_id: string;
  title: string;
  body: string;
  is_critical: boolean;
  timestamp: string;
  read: boolean;
}

export async function getLabNotifications(
  patientId: string
): Promise<{ notifications: LabNotification[]; unread_count: number }> {
  const resp = await client.get(`/lab/notifications/${patientId}`);
  return resp.data;
}

export async function markNotificationRead(
  patientId: string,
  notifId: string
): Promise<void> {
  await client.put(`/lab/notifications/${patientId}/${notifId}/read`);
}

// ── Module 5: Medication Reminders (5.1) ──────────────────────────────────────

export interface Medication5 {
  med_id: string;
  patient_id: string;
  name: string;
  dose: string;
  frequency: string;
  times: string[];
  duration_days: number;
  notes: string;
  created_at: string;
  taken_log: { date: string; time: string; taken: boolean }[];
}

export async function addMedication(data: {
  patient_id: string;
  name: string;
  dose: string;
  frequency: string;
  times: string[];
  duration_days?: number;
  notes?: string;
}): Promise<Medication5> {
  const resp = await client.post<Medication5>("/aftercare/medication", data);
  return resp.data;
}

export async function getMedications(patientId: string): Promise<Medication5[]> {
  const resp = await client.get<{ medications: Medication5[] }>(`/aftercare/medication/${patientId}`);
  return resp.data.medications;
}

export async function markDoseTaken(medId: string, date: string, time: string): Promise<Medication5> {
  const resp = await client.put<Medication5>(`/aftercare/medication/${medId}/taken`, { date, time });
  return resp.data;
}

export async function deleteMedication(medId: string): Promise<void> {
  await client.delete(`/aftercare/medication/${medId}`);
}

// ── Module 5: Appointments (5.2) ──────────────────────────────────────────────

export interface Appointment {
  appt_id: string;
  patient_id: string;
  doctor_name: string;
  department: string;
  date: string;
  time: string;
  notes: string;
  status: string;
  created_at: string;
}

export async function bookAppointment(data: {
  patient_id: string;
  doctor_name: string;
  department: string;
  date: string;
  time: string;
  notes?: string;
}): Promise<Appointment> {
  const resp = await client.post<Appointment>("/aftercare/appointment", data);
  return resp.data;
}

export async function getAppointments(patientId: string): Promise<Appointment[]> {
  const resp = await client.get<{ appointments: Appointment[] }>(`/aftercare/appointment/${patientId}`);
  return resp.data.appointments;
}

export interface FollowUpSuggestion {
  recommended_interval: string;
  reason: string;
  warning_signs: string[];
  reply: string;
}

export async function suggestFollowUp(
  patientId: string,
  diagnosis: string,
  language?: string
): Promise<FollowUpSuggestion> {
  const resp = await client.post<FollowUpSuggestion>("/aftercare/appointment/suggest", {
    patient_id: patientId,
    diagnosis,
    language: language ?? "English",
  });
  return resp.data;
}

// ── Module 5: Feedback (5.3) ──────────────────────────────────────────────────

export interface FeedbackRecord {
  feedback_id: string;
  patient_id: string;
  overall_rating: number;
  doctor_rating: number;
  waiting_time_rating: number;
  app_experience_rating: number;
  average_rating: number;
  comments: string;
  submitted_at: string;
}

export async function submitFeedback(data: {
  patient_id: string;
  overall_rating: number;
  doctor_rating: number;
  waiting_time_rating: number;
  app_experience_rating: number;
  comments?: string;
}): Promise<FeedbackRecord> {
  const resp = await client.post<FeedbackRecord>("/aftercare/feedback", data);
  return resp.data;
}

// ── Module 5: Wellness Plan (5.4) ─────────────────────────────────────────────

export interface WellnessPlan {
  diet: string[];
  exercise: string[];
  lifestyle: string[];
  avoid: string[];
  monitoring: string[];
  summary: string;
  disclaimer: string;
}

export async function getWellnessPlan(
  patientId: string,
  conditions: string[],
  language?: string
): Promise<{ plan: WellnessPlan }> {
  const resp = await client.post<{ plan: WellnessPlan }>("/aftercare/wellness", {
    patient_id: patientId,
    conditions,
    language: language ?? "English",
  });
  return resp.data;
}

// ── Module 5: Vitals & Symptoms (5.5) ────────────────────────────────────────

export interface VitalsRecord {
  vitals_id: string;
  patient_id: string;
  date: string;
  logged_at: string;
  systolic_bp?: number;
  diastolic_bp?: number;
  glucose?: number;
  weight_kg?: number;
  heart_rate?: number;
  temperature_f?: number;
  notes?: string;
}

export async function logVitals(data: {
  patient_id: string;
  systolic_bp?: number;
  diastolic_bp?: number;
  glucose?: number;
  weight_kg?: number;
  heart_rate?: number;
  temperature_f?: number;
  notes?: string;
}): Promise<VitalsRecord> {
  const resp = await client.post<VitalsRecord>("/aftercare/vitals", data);
  return resp.data;
}

export async function getVitals(patientId: string): Promise<VitalsRecord[]> {
  const resp = await client.get<{ vitals: VitalsRecord[] }>(`/aftercare/vitals/${patientId}`);
  return resp.data.vitals;
}

export interface SymptomRecord {
  symptom_id: string;
  patient_id: string;
  date: string;
  logged_at: string;
  symptoms: string[];
  severity: number;
  notes: string;
}

export async function logSymptom(data: {
  patient_id: string;
  symptoms: string[];
  severity: number;
  notes?: string;
}): Promise<SymptomRecord> {
  const resp = await client.post<SymptomRecord>("/aftercare/symptom", data);
  return resp.data;
}

export async function getSymptoms(patientId: string): Promise<SymptomRecord[]> {
  const resp = await client.get<{ symptoms: SymptomRecord[] }>(`/aftercare/symptom/${patientId}`);
  return resp.data.symptoms;
}
