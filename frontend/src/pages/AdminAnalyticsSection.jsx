
import { useEffect, useState } from "react";
import {
  RefreshCw,
  BarChart3,
  AlertTriangle,
  Building2,
  ClipboardList,
} from "lucide-react";

import { getAdminAnalytics } from "../services/analyticsService";


function formatLabel(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}


function AnalyticsCard({ title, icon: Icon, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-900">
          <Icon size={21} />
        </div>

        <h3 className="font-bold text-slate-900">
          {title}
        </h3>
      </div>

      {children}
    </div>
  );
}


function BreakdownChart({
  items,
  labelKey,
  valueKey,
  emptyMessage,
}) {
  if (!items?.length) {
    return (
      <p className="py-5 text-center text-sm text-slate-500">
        {emptyMessage}
      </p>
    );
  }

  const maxValue = Math.max(
    ...items.map((item) => Number(item[valueKey] || 0)),
    1
  );

  return (
    <div className="space-y-5">
      {items.map((item, index) => {
        const value = Number(item[valueKey] || 0);
        const width = (value / maxValue) * 100;

        return (
          <div key={`${item[labelKey]}-${index}`}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-sm font-medium capitalize text-slate-700">
                {formatLabel(item[labelKey])}
              </span>

              <span className="text-sm font-bold tabular-nums text-slate-900">
                {value}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-800 transition-all duration-500"
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}


export default function AdminAnalyticsSection() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  async function loadAnalytics(isRefresh = false) {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await getAdminAnalytics();

      setAnalytics(data);
    } catch (err) {
      setError(
        err.message || "Unable to load analytics."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm text-slate-500">
          Loading campus analytics...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Campus Analytics
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Analyse incidents, priorities and department performance.
          </p>
        </div>

        <button
          onClick={() => loadAnalytics(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">
            {error}
          </p>

          <button
            onClick={() => loadAnalytics()}
            className="mt-2 text-sm font-semibold text-red-800 underline"
          >
            Try again
          </button>
        </div>
      )}

      {analytics && (
        <>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

            <AnalyticsCard
              title="Incidents by Status"
              icon={ClipboardList}
            >
              <BreakdownChart
                items={analytics.status_breakdown}
                labelKey="status"
                valueKey="count"
                emptyMessage="No incident status data available."
              />
            </AnalyticsCard>

            <AnalyticsCard
              title="Incidents by Priority"
              icon={AlertTriangle}
            >
              <BreakdownChart
                items={analytics.priority_breakdown}
                labelKey="priority"
                valueKey="count"
                emptyMessage="No priority data available."
              />
            </AnalyticsCard>

            <AnalyticsCard
              title="Complaint vs SOS"
              icon={BarChart3}
            >
              <BreakdownChart
                items={analytics.type_breakdown}
                labelKey="incident_type"
                valueKey="count"
                emptyMessage="No complaint or SOS data available."
              />
            </AnalyticsCard>

            <AnalyticsCard
              title="Department-wise Incidents"
              icon={Building2}
            >
              <BreakdownChart
                items={analytics.department_breakdown}
                labelKey="department_name"
                valueKey="incident_count"
                emptyMessage="No department incident data available."
              />
            </AnalyticsCard>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-bold text-slate-900">
              Analytics Information
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              These statistics are calculated from incident records stored
              in the CampusShield database. Use Refresh to retrieve the
              latest available breakdowns.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
