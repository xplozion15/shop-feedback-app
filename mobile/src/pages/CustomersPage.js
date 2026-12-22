import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

const statuses = [
  ["all", "All"],
  ["submitted", "Submitted"],
  ["pending", "Pending"],
];
function Metric({ label, value }) {
  return (
    <View style={s.metric}>
      <Text style={s.metricLabel}>{label}</Text>
      <Text style={s.metricValue}>{value}</Text>
    </View>
  );
}

export default function CustomersPage() {
  const { token } = useAuth();
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("all");
  const [rating, setRating] = useState();
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(next = 1) {
    const qs = new URLSearchParams({
      page: String(next),
      limit: "10",
      status,
      sort,
      ...(rating ? { rating: String(rating) } : {}),
    });

    setLoading(true);
    setError("");

    try {
      const [dash, list] = await Promise.all([
        apiRequest("/dashboard/summary", { token }),
        apiRequest(`/dashboard/customers?${qs}`, { token }),
      ]);

      setSummary(dash);
      setItems((current) =>
        next === 1 ? list.customers : [...current, ...list.customers],
      );
      setPage(next);
      setMore(next < list.pagination.totalPages);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }
  useFocusEffect(
    useCallback(() => {
      load();
    }, [status, rating, sort, token]),
  );
  const max = Math.max(...Object.values(summary?.ratingCounts || { 1: 0 }), 1);
  return (
    <SafeAreaView style={s.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.header}>
          <Text style={s.title}>Customer feedback</Text>
          <Text style={s.subtitle}>
            Monitor feedback and follow up on pending responses.
          </Text>
          <View style={s.metrics}>
            {summary && (
              <>
                <Metric
                  label="Total checked in"
                  value={summary.totalCustomers}
                />
                <Metric
                  label="Total submitted"
                  value={summary.completedFeedback}
                />
                <Metric
                  label="Pending feedback"
                  value={summary.notCompletedFeedback}
                />
                <Metric
                  label="Average rating"
                  value={summary.averageRating?.toFixed(1) ?? "—"}
                />
              </>
            )}
          </View>
          {!summary && loading && (
            <Text style={s.loadingText}>Loading dashboard…</Text>
          )}
        </View>
        <View style={s.section}>
          <Text style={s.sectionTitle}>Rating distribution</Text>
          <Text style={s.help}>Completed feedback by star rating</Text>
          <View style={s.chart}>
            {[5, 4, 3, 2, 1].map((star) => (
              <View key={star} style={s.barRow}>
                <Text style={s.star}>{star} ★</Text>
                <View style={s.track}>
                  <View
                    style={[
                      s.bar,
                      {
                        width: `${((summary?.ratingCounts[star] || 0) / max) * 100}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={s.count}>{summary?.ratingCounts[star] || 0}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={s.listSection}>
          <Text style={s.sectionTitle}>Customers</Text>
          <View style={s.segment}>
            {statuses.map(([key, label]) => (
              <Pressable
                key={key}
                onPress={() => setStatus(key)}
                style={[s.segmentItem, status === key && s.segmentActive]}
              >
                <Text
                  style={[s.segmentText, status === key && s.segmentTextActive]}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={s.pills}
          >
            <View style={s.pillRow}>
              {[undefined, 5, 4, 3, 2, 1].map((value) => (
                <Pressable
                  key={value ?? "all"}
                  onPress={() => setRating(value)}
                  style={[s.pill, rating === value && s.pillActive]}
                >
                  <Text
                    style={[s.pillText, rating === value && s.pillTextActive]}
                  >
                    {value ? `${value} stars` : "All ratings"}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
          <Pressable
            onPress={() => setSort(sort === "newest" ? "oldest" : "newest")}
          >
            <Text style={s.sort}>
              {sort === "newest"
                ? "↓ Newest checkout first"
                : "↑ Oldest checkout first"}
            </Text>
          </Pressable>
          {loading && items.length > 0 && (
            <Text style={s.loadingText}>Updating customers…</Text>
          )}
          {error && <Text style={s.errorText}>{error}</Text>}
          <View style={s.cards}>
            {loading && !items.length ? (
              <View style={s.empty}>
                <Text style={s.name}>Loading customers…</Text>
              </View>
            ) : (
              items.map((item) => (
                <View key={item.id} style={s.card}>
                  <View style={s.cardDetails}>
                    <Text style={s.name} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={s.phone} numberOfLines={1}>
                      {item.phone}
                    </Text>
                    <Text style={s.phone} numberOfLines={1}>
                      {item.email}
                    </Text>
                  </View>
                  <View style={[s.badge, item.rating ? s.done : s.pending]}>
                    <Text style={[s.badgeText, item.rating && s.badgeTextDone]}>
                      {item.rating ? `${item.rating} ★` : "Pending"}
                    </Text>
                  </View>
                </View>
              ))
            )}
            {!loading && !items.length && !error && (
              <View style={s.empty}>
                <Text style={s.name}>No customers found</Text>
                <Text style={s.phone}>Try another filter.</Text>
              </View>
            )}
          </View>
          {more && (
            <Pressable
              disabled={loading}
              style={s.load}
              onPress={() => load(page + 1)}
            >
              <Text style={[s.loadText, loading && s.loadTextDisabled]}>
                {loading ? "Loading more customers…" : "Load more customers"}
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f8fafc" },
  content: { paddingBottom: 32 },
  header: { backgroundColor: "#e0f2fe", padding: 20, paddingTop: 64 },
  title: { fontSize: 26, fontWeight: "700", color: "#075985" },
  subtitle: { fontSize: 14, color: "#475569", marginTop: 6, lineHeight: 20 },
  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
    marginTop: 20,
  },
  metric: {
    width: "48%",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#bae6fd",
    borderRadius: 14,
    padding: 14,
  },
  metricLabel: { fontSize: 12, color: "#666" },
  metricValue: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 7,
    color: "#0284c7",
  },
  section: {
    margin: 20,
    marginBottom: 0,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
  },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: "#075985" },
  help: { fontSize: 13, color: "#666", marginTop: 4 },
  chart: { marginTop: 18, gap: 13 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  star: { width: 34, fontSize: 13 },
  track: {
    height: 8,
    backgroundColor: "#e0f2fe",
    borderRadius: 8,
    flex: 1,
    overflow: "hidden",
  },
  bar: { height: 8, backgroundColor: "#0284c7", borderRadius: 8 },
  count: { width: 20, textAlign: "right", color: "#666" },
  listSection: { paddingHorizontal: 20, paddingTop: 26 },
  segment: {
    marginTop: 14,
    flexDirection: "row",
    backgroundColor: "#e0f2fe",
    padding: 4,
    borderRadius: 12,
  },
  segmentItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 9,
    borderRadius: 9,
  },
  segmentActive: { backgroundColor: "#fff" },
  segmentText: { fontSize: 13, color: "#666" },
  segmentTextActive: { fontWeight: "700", color: "#0284c7" },
  pills: { marginTop: 14 },
  pillRow: { flexDirection: "row", gap: 8 },
  pill: {
    borderWidth: 1,
    borderColor: "#bae6fd",
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#fff",
  },
  pillActive: { backgroundColor: "#0284c7", borderColor: "#0284c7" },
  pillText: { fontSize: 13, color: "#333" },
  pillTextActive: { color: "#fff", fontWeight: "700" },
  sort: {
    marginTop: 16,
    fontSize: 14,
    fontWeight: "600",
    textDecorationLine: "underline",
    color: "#0284c7",
  },
  cards: { marginTop: 15, gap: 10 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  cardDetails: { flex: 1, minWidth: 0, paddingRight: 12 },
  name: { fontSize: 16, fontWeight: "700", color: "#075985" },
  phone: { fontSize: 13, color: "#666", marginTop: 4 },
  badge: {
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexShrink: 0,
  },
  done: { backgroundColor: "#0284c7" },
  pending: { backgroundColor: "#fef3c7" },
  badgeText: { fontSize: 12, fontWeight: "700", color: "#111" },
  badgeTextDone: { color: "#fff" },
  empty: { backgroundColor: "#fff", borderRadius: 14, padding: 22 },
  load: { alignItems: "center", paddingVertical: 18 },
  loadText: {
    fontWeight: "700",
    textDecorationLine: "underline",
    color: "#0284c7",
  },
  loadTextDisabled: { color: "#94a3b8" },
  loadingText: { color: "#64748b", fontSize: 13, marginTop: 12 },
  errorText: { color: "#dc2626", fontSize: 13, marginTop: 12 },
});
