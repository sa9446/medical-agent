import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
} from "react-native";
import { useLocation } from "../hooks/useLocation";
import { getNearbyHospitals, Hospital } from "../services/api";

export function HospitalScreen() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(false);
  const { coords, fetchLocation } = useLocation();

  const load = async () => {
    setLoading(true);
    const loc = await fetchLocation();
    if (!loc) { setLoading(false); return; }
    const results = await getNearbyHospitals(loc.lat, loc.lng);
    setHospitals(results);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const call = (phone: string) => {
    Linking.openURL(`tel:${phone.replace(/\s/g, "")}`);
  };

  const openMaps = (h: Hospital) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`;
    Linking.openURL(url);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Nearby Hospitals</Text>
        <TouchableOpacity onPress={load}>
          <Text style={styles.refresh}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 48 }} size="large" color="#0f4c81" />
      ) : (
        <FlatList
          data={hospitals}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          renderItem={({ item, index }) => (
            <View style={styles.card}>
              <Text style={styles.rank}>#{index + 1}</Text>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.address}>{item.address}</Text>
              <View style={styles.actions}>
                {item.phone && item.phone !== "N/A" && (
                  <TouchableOpacity style={styles.btn} onPress={() => call(item.phone)}>
                    <Text style={styles.btnText}>📞 Call</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={[styles.btn, styles.dirBtn]} onPress={() => openMaps(item)}>
                  <Text style={[styles.btnText, { color: "#0f4c81" }]}>🗺 Directions</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>No hospitals found nearby. Try increasing search radius.</Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f8f9fa" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
  title: { fontSize: 22, fontWeight: "700", color: "#0f4c81" },
  refresh: { color: "#0f4c81", fontSize: 14 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  rank: { color: "#999", fontSize: 12, marginBottom: 2 },
  name: { fontWeight: "700", fontSize: 17, color: "#222", marginBottom: 4 },
  address: { color: "#666", fontSize: 13, marginBottom: 12 },
  actions: { flexDirection: "row", gap: 8 },
  btn: {
    backgroundColor: "#c62828",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  dirBtn: { backgroundColor: "#e3f2fd" },
  btnText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  empty: { textAlign: "center", color: "#999", marginTop: 40 },
});
