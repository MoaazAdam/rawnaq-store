"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useAdminLocale } from "@/components/providers/AppProviders";

interface AnalyticsProps {
  showRevenue: boolean;
  revenueSeries: Array<{ label: string; revenue: number; orders: number }>;
  fulfillmentSplit: Array<{ name: string; value: number }>;
  paymentSplit: Array<{ name: string; value: number }>;
  topProducts: Array<{ title: string; sold: number }>;
}

const COLORS = ["#9B7338", "#1E293B", "#556B2F", "#64748B"];

export function AdminAnalyticsCharts({
  showRevenue,
  revenueSeries,
  fulfillmentSplit,
  paymentSplit,
  topProducts,
}: AnalyticsProps) {
  const { isAdminRtl } = useAdminLocale();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {showRevenue && (
        <div className="lg:col-span-8 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
          <h2 className="text-base font-extrabold text-[var(--fg)]">
            {isAdminRtl ? "الإيرادات خلال آخر 30 يوماً" : "Revenue (Last 30 Days)"}
          </h2>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries}>
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#9B7338"
                  fill="#9B7338"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className={`${showRevenue ? "lg:col-span-4" : "lg:col-span-6"} rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4`}>
        <h2 className="text-base font-extrabold text-[var(--fg)]">
          {isAdminRtl ? "توزيع الاستلام والتوصيل" : "Pickup vs Delivery"}
        </h2>
        <div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={fulfillmentSplit}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={72}
                label
              >
                {fulfillmentSplit.map((entry, idx) => (
                  <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="lg:col-span-6 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[var(--fg)]">
          {isAdminRtl ? "أكثر 5 منتجات مبيعاً" : "Top 5 Best Sellers"}
        </h2>
        <div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topProducts} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="title" type="category" width={130} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="sold" fill="#9B7338" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="lg:col-span-6 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[var(--fg)]">
          {isAdminRtl ? "طرق الدفع المستخدمة" : "Payment Methods"}
        </h2>
        <div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={paymentSplit}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#1E293B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
