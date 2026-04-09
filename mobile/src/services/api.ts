import axios from "axios";

// Change to your backend's IP during development
// e.g. "http://192.168.1.100:8001" — run `ipconfig` to find your PC's IP
const BACKEND_URL = "http://192.168.1.100:8001";
const API_KEY = "change-this-secret-key"; // Must match INTERNAL_API_KEY in backend .env

const client = axios.create({
  baseURL: BACKEND_URL,
  headers: { "x-api-key": API_KEY },
  timeout: 30000,
});

export interface ChatResponse {
  session_id: string;
  response_text: string;
  triage_level: "EMERGENCY" | "URGENT" | "NON_URGENT" | null;
  audio_base64: string | null;
}

export interface Hospital {
  name: string;
  address: string;
  phone: string;
  lat: number;
  lng: number;
}

/** Send transcribed text to backend LLM, get response */
export async function sendMessage(
  message: string,
  sessionId: string
): Promise<ChatResponse> {
  const resp = await client.post<ChatResponse>("/voice/chat", {
    message,
    session_id: sessionId,
  });
  return resp.data;
}

/** Find nearest hospitals */
export async function getNearbyHospitals(
  lat: number,
  lng: number
): Promise<Hospital[]> {
  const resp = await client.get<{ hospitals: Hospital[] }>(
    `/hospitals/nearby?lat=${lat}&lng=${lng}`
  );
  return resp.data.hospitals;
}

/** Dispatch ambulance + SMS */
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
