/**
 * Module 4 — POST OPD: Lab Results
 * 4.1 AI-Flagged High-Risk Results | 4.2 Notifications | 4.3 Lab Orders | 4.4 Sample Tracking | 4.5 History
 */
import React, { useState, useEffect, useCallback } from "react";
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
  FlatList,
} from "react-native";
import {
  getLabTestCatalog,
  createLabOrder,
  getPatientOrders,
  updateOrderStatus,
  submitLabResults,
  getPatientLabResults,
  getLabNotifications,
  markNotificationRead,
  LabOrder,
  LabResultItem,
  LabNotification,
  LabResultsResponse,
} from "../services/api";
import { PatientProfileScreen } from "./PatientProfileScreen";

type Tab = "order" | "track" | "results" | "history";

const STATUS_PIPELINE = ["ordered", "sample_collected", "processing", "results_ready"];
const STATUS_LABELS: Record<string, string> = {
  ordered: "Order Placed",
  sample_collected: "Sample Collected",
  processing: "Processing",
  results_ready: "Results Ready",
};

const COLOR_MAP: Record<string, string> = {
  green: "#27ae60",
  yellow: "#e67e22",
  red: "#c0392b",
  grey: "#95a5a6",
};

const BLUE = "#0f4c81";
const RED = "#c0392b";

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function StatusPipeline({ currentStatus }: { currentStatus: string }) {
  const currentIdx = STATUS_PIPELINE.indexOf(currentStatus);
  return (
    <View style={styles.pipeline}>
      {STATUS_PIPELINE.map((s, i) => {
        const done = i <= currentIdx;
        const active = i === currentIdx;
        return (
          <View key={s} style={styles.pipelineStep}>
            <View style={[styles.pipelineDot, done && styles.pipelineDotDone, active && styles.pipelineDotActive]}>
              <Text style={styles.pipelineDotText}>{done ? "✓" : i + 1}</Text>
            </View>
            <Text style={[styles.pipelineLabel, done && styles.pipelineLabelDone]}>{STATUS_LABELS[s]}</Text>
            {i < STATUS_PIPELINE.length - 1 && (
              <View style={[styles.pipelineLine, done && i < currentIdx && styles.pipelineLineDone]} />
            )}
          </View>
        );
      })}
    </View>
  );
}

function ResultRow({ item }: { item: LabResultItem }) {
  const color = COLOR_MAP[item.color] || "#666";
  return (
    <View style={[styles.resultRow, { borderLeftColor: color }]}>
      <View style={styles.resultMain}>
        <Text style={styles.resultTestName}>{item.test_name}</Text>
        <Text style={[styles.resultValue, { color }]}>
          {item.value} {item.unit}
        </Text>
      </View>
      <View style={styles.resultMeta}>
        <View style={[styles.statusBadge, { backgroundColor: color }]}>
          <Text style={styles.statusBadgeText}>{item.status.replace("_", " ").toUpperCase()}</Text>
        </View>
        <Text style={styles.normalRange}>Ref: {item.normal_range}</Text>
      </View>
      {item.flag_message !== "" && (
        <Text style={[styles.flagMsg, { color }]}>{item.flag_message}</Text>
      )}
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export function LabScreen() {
  const [patientId, setPatientId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("order");

  // 4.3 Order state
  const [catalog, setCatalog] = useState<string[]>([]);
  const [selectedTests, setSelectedTests] = useState<string[]>([]);
  const [orderNotes, setOrderNotes] = useState("");
  const [orderLoading, setOrderLoading] = useState(false);
  const [testSearch, setTestSearch] = useState("");

  // 4.4 Track state
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);

  // 4.1 Results state
  const [resultInputs, setResultInputs] = useState<{ test: string; value: string }[]>([]);
  const [resultLoading, setResultLoading] = useState(false);
  const [latestResult, setLatestResult] = useState<LabResultsResponse | null>(null);

  // 4.2 Notification state
  const [notifications, setNotifications] = useState<LabNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);

  // Load catalog on mount
  useEffect(() => {
    getLabTestCatalog().then(setCatalog).catch(() => {});
  }, []);

  // ── 4.3 Order helpers ─────────────────────────────────────────────────────

  const toggleTest = (test: string) => {
    setSelectedTests((prev) =>
      prev.includes(test) ? prev.filter((t) => t !== test) : [...prev, test]
    );
  };

  const submitOrder = async () => {
    if (!patientId || selectedTests.length === 0) {
      Alert.alert("Required", "Select at least one test.");
      return;
    }
    setOrderLoading(true);
    try {
      await createLabOrder(patientId, selectedTests, orderNotes);
      Alert.alert("Order Placed", `${selectedTests.length} test(s) ordered successfully.`);
      setSelectedTests([]);
      setOrderNotes("");
    } catch {
      Alert.alert("Error", "Failed to place lab order.");
    } finally {
      setOrderLoading(false);
    }
  };

  // ── 4.4 Track helpers ─────────────────────────────────────────────────────

  const loadOrders = useCallback(async () => {
    if (!patientId) return;
    setOrdersLoading(true);
    try {
      const data = await getPatientOrders(patientId);
      setOrders(data.sort((a, b) => b.created_at.localeCompare(a.created_at)));
    } catch {
      Alert.alert("Error", "Failed to load orders.");
    } finally {
      setOrdersLoading(false);
    }
  }, [patientId]);

  const advanceStatus = async (order: LabOrder) => {
    const currentIdx = STATUS_PIPELINE.indexOf(order.status);
    if (currentIdx >= STATUS_PIPELINE.length - 1) return;
    const next = STATUS_PIPELINE[currentIdx + 1];
    setStatusUpdating(order.order_id);
    try {
      await updateOrderStatus(order.order_id, next);
      await loadOrders();
    } catch {
      Alert.alert("Error", "Failed to update status.");
    } finally {
      setStatusUpdating(null);
    }
  };

  // ── 4.1 Results helpers ───────────────────────────────────────────────────

  const addResultInput = (test: string) => {
    if (!resultInputs.find((r) => r.test === test)) {
      setResultInputs((prev) => [...prev, { test, value: "" }]);
    }
  };

  const updateResultValue = (test: string, value: string) => {
    setResultInputs((prev) => prev.map((r) => (r.test === test ? { ...r, value } : r)));
  };

  const removeResultInput = (test: string) => {
    setResultInputs((prev) => prev.filter((r) => r.test !== test));
  };

  const runAnalysis = async () => {
    if (!patientId) return;
    const valid = resultInputs.filter((r) => r.value.trim() !== "" && !isNaN(Number(r.value)));
    if (valid.length === 0) {
      Alert.alert("Required", "Enter at least one test value.");
      return;
    }
    setResultLoading(true);
    try {
      const payload = valid.map((r) => ({ test_name: r.test, value: Number(r.value) }));
      const data = await submitLabResults(patientId, payload);
      setLatestResult(data);
    } catch {
      Alert.alert("Error", "Failed to analyse results.");
    } finally {
      setResultLoading(false);
    }
  };

  // ── 4.2 Notification helpers ──────────────────────────────────────────────

  const loadNotifications = useCallback(async () => {
    if (!patientId) return;
    setNotifLoading(true);
    try {
      const data = await getLabNotifications(patientId);
      setNotifications(data.notifications);
      setUnreadCount(data.unread_count);
    } catch {
      Alert.alert("Error", "Failed to load notifications.");
    } finally {
      setNotifLoading(false);
    }
  }, [patientId]);

  const handleMarkRead = async (notif: LabNotification) => {
    if (notif.read) return;
    try {
      await markNotificationRead(patientId!, notif.notif_id);
      setNotifications((prev) =>
        prev.map((n) => (n.notif_id === notif.notif_id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {}
  };

  // Tab change side effects
  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    if (tab === "track") loadOrders();
    if (tab === "history") loadNotifications();
  };

  // ── Patient gate ──────────────────────────────────────────────────────────

  if (!patientId) {
    return <PatientProfileScreen onPatientReady={setPatientId} />;
  }

  const filteredCatalog = catalog.filter((t) =>
    t.toLowerCase().includes(testSearch.toLowerCase())
  );
  const tabs: { key: Tab; label: string }[] = [
    { key: "order", label: "Order" },
    { key: "track", label: "Track" },
    { key: "results", label: "Results" },
    { key: "history", label: `Alerts${unreadCount > 0 ? ` (${unreadCount})` : ""}` },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Lab Results</Text>
          <Text style={styles.headerSub}>Patient: {patientId}</Text>
        </View>
        <TouchableOpacity onPress={() => setPatientId(null)} style={styles.changeBtn}>
          <Text style={styles.changeBtnText}>Change</Text>
        </TouchableOpacity>
      </View>

      {/* Tab bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll}>
        <View style={styles.tabBar}>
          {tabs.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabBtn, activeTab === t.key && styles.tabBtnActive]}
              onPress={() => handleTabChange(t.key)}
            >
              <Text style={[styles.tabBtnText, activeTab === t.key && styles.tabBtnTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <ScrollView style={styles.content} contentContainerStyle={{ padding: 16, gap: 16 }}>

        {/* ── 4.3 Order Tab ────────────────────────────────────────────────────── */}
        {activeTab === "order" && (
          <SectionCard title="Lab Order (Simulated)">
            <Text style={styles.helpText}>
              Select tests to order. Orders are stored locally and can be tracked on the Track tab.
            </Text>
            <TextInput
              style={styles.input}
              value={testSearch}
              onChangeText={setTestSearch}
              placeholder="Search tests..."
            />
            {selectedTests.length > 0 && (
              <View style={styles.selectedBox}>
                <Text style={styles.selectedLabel}>Selected ({selectedTests.length}):</Text>
                <View style={styles.tagRow}>
                  {selectedTests.map((t) => (
                    <TouchableOpacity key={t} style={styles.tag} onPress={() => toggleTest(t)}>
                      <Text style={styles.tagText}>{t}</Text>
                      <Text style={styles.tagRemove}>×</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
            <View style={styles.catalogList}>
              {filteredCatalog.map((test) => {
                const selected = selectedTests.includes(test);
                return (
                  <TouchableOpacity
                    key={test}
                    style={[styles.catalogItem, selected && styles.catalogItemSelected]}
                    onPress={() => toggleTest(test)}
                  >
                    <Text style={[styles.catalogItemText, selected && styles.catalogItemTextSelected]}>
                      {test}
                    </Text>
                    {selected && <Text style={styles.checkMark}>✓</Text>}
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.fieldLabel}>Notes (optional)</Text>
            <TextInput
              style={[styles.input, { minHeight: 60, textAlignVertical: "top" }]}
              value={orderNotes}
              onChangeText={setOrderNotes}
              placeholder="Clinical notes for lab..."
              multiline
            />
            <TouchableOpacity
              style={[styles.primaryBtn, selectedTests.length === 0 && styles.btnDisabled]}
              onPress={submitOrder}
              disabled={orderLoading || selectedTests.length === 0}
            >
              {orderLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>Place Lab Order</Text>
              )}
            </TouchableOpacity>
          </SectionCard>
        )}

        {/* ── 4.4 Track Tab ────────────────────────────────────────────────────── */}
        {activeTab === "track" && (
          <SectionCard title="Sample Status Tracker (Simulated)">
            <Text style={styles.helpText}>
              Advance the order through the pipeline stages. In production this would update automatically from the lab system.
            </Text>
            <TouchableOpacity style={styles.secondaryBtn} onPress={loadOrders}>
              <Text style={styles.secondaryBtnText}>Refresh Orders</Text>
            </TouchableOpacity>
            {ordersLoading && <ActivityIndicator color={BLUE} style={{ marginTop: 12 }} />}
            {!ordersLoading && orders.length === 0 && (
              <Text style={styles.emptyText}>No orders found. Place an order first.</Text>
            )}
            {orders.map((order) => {
              const isLast = order.status === "results_ready";
              return (
                <View key={order.order_id} style={styles.orderCard}>
                  <View style={styles.orderHeader}>
                    <Text style={styles.orderId}>Order #{order.order_id}</Text>
                    <Text style={styles.orderDate}>{order.created_at}</Text>
                  </View>
                  <Text style={styles.orderTests}>{order.tests.join(", ")}</Text>
                  <StatusPipeline currentStatus={order.status} />
                  {!isLast && (
                    <TouchableOpacity
                      style={styles.advanceBtn}
                      onPress={() => advanceStatus(order)}
                      disabled={statusUpdating === order.order_id}
                    >
                      {statusUpdating === order.order_id ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <Text style={styles.advanceBtnText}>
                          Advance → {STATUS_LABELS[STATUS_PIPELINE[STATUS_PIPELINE.indexOf(order.status) + 1]]}
                        </Text>
                      )}
                    </TouchableOpacity>
                  )}
                  {isLast && (
                    <View style={styles.readyBadge}>
                      <Text style={styles.readyBadgeText}>Results Ready — Enter values in Results tab</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </SectionCard>
        )}

        {/* ── 4.1 Results Tab ──────────────────────────────────────────────────── */}
        {activeTab === "results" && (
          <>
            <SectionCard title="Enter Lab Values (4.1)">
              <Text style={styles.helpText}>
                Search and add tests, enter values, then run AI analysis to get colour-coded flags and plain-language interpretation.
              </Text>
              <TextInput
                style={styles.input}
                value={testSearch}
                onChangeText={setTestSearch}
                placeholder="Search test to add..."
              />
              {testSearch.length > 0 && (
                <View style={styles.searchDropdown}>
                  {filteredCatalog.slice(0, 6).map((t) => (
                    <TouchableOpacity
                      key={t}
                      style={styles.dropdownItem}
                      onPress={() => {
                        addResultInput(t);
                        setTestSearch("");
                      }}
                    >
                      <Text style={styles.dropdownItemText}>{t}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              {resultInputs.map((r) => (
                <View key={r.test} style={styles.resultInputRow}>
                  <Text style={styles.resultInputLabel}>{r.test}</Text>
                  <TextInput
                    style={[styles.input, styles.resultValueInput]}
                    value={r.value}
                    onChangeText={(v) => updateResultValue(r.test, v)}
                    placeholder="Value"
                    keyboardType="decimal-pad"
                  />
                  <TouchableOpacity onPress={() => removeResultInput(r.test)}>
                    <Text style={styles.removeBtn}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity
                style={[styles.primaryBtn, resultInputs.length === 0 && styles.btnDisabled]}
                onPress={runAnalysis}
                disabled={resultLoading || resultInputs.length === 0}
              >
                {resultLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.primaryBtnText}>Analyse Results</Text>
                )}
              </TouchableOpacity>
            </SectionCard>

            {latestResult && (
              <>
                {/* Summary bar */}
                <View style={[styles.summaryBar, latestResult.has_critical && styles.summaryBarCritical]}>
                  {latestResult.has_critical && (
                    <Text style={styles.criticalAlert}>
                      CRITICAL VALUES DETECTED: {latestResult.critical_tests.join(", ")}
                    </Text>
                  )}
                  <View style={styles.summaryStats}>
                    <View style={[styles.statChip, { backgroundColor: "#27ae60" }]}>
                      <Text style={styles.statChipText}>{latestResult.summary.normal} Normal</Text>
                    </View>
                    <View style={[styles.statChip, { backgroundColor: "#e67e22" }]}>
                      <Text style={styles.statChipText}>{latestResult.summary.abnormal} Abnormal</Text>
                    </View>
                    <View style={[styles.statChip, { backgroundColor: RED }]}>
                      <Text style={styles.statChipText}>{latestResult.summary.critical} Critical</Text>
                    </View>
                  </View>
                </View>

                {/* Individual results */}
                <SectionCard title="Colour-Coded Report">
                  {latestResult.results.map((item, i) => (
                    <ResultRow key={i} item={item} />
                  ))}
                </SectionCard>

                {/* AI interpretation */}
                <SectionCard title="AI Interpretation">
                  <View style={[styles.interpretBox, latestResult.has_critical && styles.interpretBoxCritical]}>
                    <Text style={styles.interpretText}>{latestResult.interpretation}</Text>
                  </View>
                  <Text style={styles.disclaimer}>
                    AI-generated interpretation. Always review with a qualified doctor.
                  </Text>
                </SectionCard>
              </>
            )}
          </>
        )}

        {/* ── 4.2 Notification History Tab ──────────────────────────────────────── */}
        {activeTab === "history" && (
          <SectionCard title="Notification History (4.2)">
            <Text style={styles.helpText}>
              Alerts generated each time lab results are submitted. Tap to mark as read.
            </Text>
            <TouchableOpacity style={styles.secondaryBtn} onPress={loadNotifications}>
              <Text style={styles.secondaryBtnText}>Refresh</Text>
            </TouchableOpacity>
            {notifLoading && <ActivityIndicator color={BLUE} style={{ marginTop: 12 }} />}
            {!notifLoading && notifications.length === 0 && (
              <Text style={styles.emptyText}>No notifications yet.</Text>
            )}
            {notifications.map((n) => (
              <TouchableOpacity
                key={n.notif_id}
                style={[styles.notifCard, n.is_critical && styles.notifCardCritical, n.read && styles.notifCardRead]}
                onPress={() => handleMarkRead(n)}
              >
                <View style={styles.notifHeader}>
                  <Text style={[styles.notifTitle, n.is_critical && { color: RED }]}>{n.title}</Text>
                  {!n.read && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.notifBody}>{n.body}</Text>
                <Text style={styles.notifTime}>{n.timestamp}</Text>
              </TouchableOpacity>
            ))}
          </SectionCard>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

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
  tabScroll: { maxHeight: 46, backgroundColor: "#fff" },
  tabBar: { flexDirection: "row", paddingHorizontal: 12, gap: 4, alignItems: "center", height: 46 },
  tabBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, backgroundColor: "#f0f4f8" },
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
  fieldLabel: { fontSize: 12, fontWeight: "600", color: "#555", textTransform: "uppercase", letterSpacing: 0.5 },
  selectedBox: { gap: 6 },
  selectedLabel: { fontSize: 12, fontWeight: "600", color: "#555" },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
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
  catalogList: { gap: 4, maxHeight: 240 },
  catalogItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e4eaf2",
    backgroundColor: "#fafcff",
  },
  catalogItemSelected: { backgroundColor: "#eaf4ff", borderColor: BLUE },
  catalogItemText: { fontSize: 14, color: "#333" },
  catalogItemTextSelected: { color: BLUE, fontWeight: "600" },
  checkMark: { color: BLUE, fontWeight: "700", fontSize: 14 },
  primaryBtn: { backgroundColor: BLUE, borderRadius: 10, paddingVertical: 13, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  btnDisabled: { opacity: 0.45 },
  secondaryBtn: { borderWidth: 1, borderColor: BLUE, borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  secondaryBtnText: { color: BLUE, fontSize: 14, fontWeight: "600" },
  emptyText: { textAlign: "center", color: "#aaa", fontSize: 14, paddingVertical: 12 },
  orderCard: {
    borderWidth: 1,
    borderColor: "#dce3ec",
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  orderHeader: { flexDirection: "row", justifyContent: "space-between" },
  orderId: { fontWeight: "700", color: BLUE, fontSize: 14 },
  orderDate: { fontSize: 11, color: "#aaa" },
  orderTests: { fontSize: 13, color: "#555" },
  pipeline: { flexDirection: "row", alignItems: "flex-start", gap: 4, marginVertical: 8 },
  pipelineStep: { flex: 1, alignItems: "center", gap: 4, position: "relative" },
  pipelineDot: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: "#dce3ec", alignItems: "center", justifyContent: "center",
  },
  pipelineDotDone: { backgroundColor: BLUE },
  pipelineDotActive: { backgroundColor: "#27ae60" },
  pipelineDotText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  pipelineLabel: { fontSize: 9, color: "#aaa", textAlign: "center" },
  pipelineLabelDone: { color: BLUE, fontWeight: "600" },
  pipelineLine: {
    position: "absolute",
    top: 14, left: "60%", right: "-60%",
    height: 2, backgroundColor: "#dce3ec",
  },
  pipelineLineDone: { backgroundColor: BLUE },
  advanceBtn: {
    backgroundColor: "#27ae60",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
  },
  advanceBtnText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  readyBadge: {
    backgroundColor: "#eafaf1",
    borderRadius: 8,
    padding: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#27ae60",
  },
  readyBadgeText: { color: "#27ae60", fontWeight: "600", fontSize: 12 },
  searchDropdown: {
    borderWidth: 1, borderColor: "#dce3ec", borderRadius: 8, backgroundColor: "#fff",
    overflow: "hidden",
  },
  dropdownItem: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#f0f4f8" },
  dropdownItemText: { fontSize: 14, color: "#333" },
  resultInputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  resultInputLabel: { flex: 1, fontSize: 13, color: "#333", fontWeight: "500" },
  resultValueInput: { width: 90, textAlign: "right" },
  removeBtn: { fontSize: 22, color: RED, lineHeight: 28, paddingHorizontal: 4 },
  summaryBar: {
    backgroundColor: "#eafaf1",
    borderRadius: 10,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: "#27ae60",
  },
  summaryBarCritical: { backgroundColor: "#fdeaea", borderColor: RED },
  criticalAlert: { fontWeight: "700", color: RED, fontSize: 13, textAlign: "center" },
  summaryStats: { flexDirection: "row", justifyContent: "center", gap: 8 },
  statChip: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  statChipText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  resultRow: {
    borderLeftWidth: 4,
    borderRadius: 8,
    padding: 10,
    backgroundColor: "#fafcff",
    gap: 4,
    borderWidth: 1,
    borderColor: "#eee",
  },
  resultMain: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  resultTestName: { fontSize: 14, fontWeight: "600", color: "#1a2a3a", flex: 1 },
  resultValue: { fontSize: 16, fontWeight: "700" },
  resultMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusBadge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  statusBadgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  normalRange: { fontSize: 11, color: "#888" },
  flagMsg: { fontSize: 12, fontWeight: "500", marginTop: 2 },
  interpretBox: {
    backgroundColor: "#eaf4ff",
    borderLeftWidth: 3,
    borderLeftColor: BLUE,
    borderRadius: 8,
    padding: 12,
  },
  interpretBoxCritical: { backgroundColor: "#fdeaea", borderLeftColor: RED },
  interpretText: { fontSize: 14, color: "#1a2a3a", lineHeight: 22 },
  disclaimer: { fontSize: 11, color: "#aaa", fontStyle: "italic" },
  notifCard: {
    borderWidth: 1,
    borderColor: "#dce3ec",
    borderRadius: 10,
    padding: 12,
    gap: 4,
    backgroundColor: "#fff",
  },
  notifCardCritical: { borderColor: RED, backgroundColor: "#fff5f5" },
  notifCardRead: { opacity: 0.6 },
  notifHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  notifTitle: { fontSize: 14, fontWeight: "700", color: "#1a2a3a", flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: BLUE },
  notifBody: { fontSize: 13, color: "#555", lineHeight: 18 },
  notifTime: { fontSize: 11, color: "#aaa" },
});
