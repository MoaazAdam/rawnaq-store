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

const COLORS = ["#765334", "#59554F", "#A7927A", "#365674"];

export function AdminAnalyticsCharts({
  showRevenue,
  revenueSeries,
  fulfillmentSplit,
  paymentSplit,
  topProducts,
}: AnalyticsProps) {
  const { isAdminRtl } = useAdminLocale();

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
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
                  stroke="#765334"
                  fill="#765334"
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
        {fulfillmentSplit.some(item => item.value > 0) ? <><div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={fulfillmentSplit}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={72}
              >
                {fulfillmentSplit.map((entry, idx) => (
                  <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="space-y-1 text-sm">{fulfillmentSplit.map((item, i) => <li key={item.name} className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />{item.name} <bdi>{item.value}</bdi></li>)}</ul></> :
          <p className="text-sm text-[var(--fg-muted)]">{isAdminRtl ? "لا توجد طلبات للعرض." : "No orders to display."}</p>}
      </div>

      <div className="lg:col-span-6 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[var(--fg)]">
          {isAdminRtl ? "أكثر 5 منتجات مبيعاً" : "Top 5 Best Sellers"}
        </h2>
        {topProducts.length ? <div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topProducts} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="title" type="category" width={130} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="sold" fill="#765334" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div> : <p className="text-sm text-[var(--fg-muted)]">{isAdminRtl ? "لا توجد مبيعات للعرض." : "No sales to display."}</p>}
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
              <Bar dataKey="value" fill="#765334" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
