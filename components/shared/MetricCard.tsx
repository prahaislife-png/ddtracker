"use client";

interface Props {
  label: string;
  value: number | string;
  sub?: string;
  color?: "default" | "red" | "orange" | "yellow" | "green" | "blue";
}

const colors = {
  default: "bg-white border-gray-200",
  red: "bg-red-50 border-red-200",
  orange: "bg-orange-50 border-orange-200",
  yellow: "bg-yellow-50 border-yellow-200",
  green: "bg-green-50 border-green-200",
  blue: "bg-blue-50 border-blue-200",
};

const valueColors = {
  default: "text-gray-900",
  red: "text-red-700",
  orange: "text-orange-700",
  yellow: "text-yellow-700",
  green: "text-green-700",
  blue: "text-blue-700",
};

export function MetricCard({ label, value, sub, color = "default" }: Props) {
  return (
    <div className={`rounded-lg border p-4 ${colors[color]}`}>
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${valueColors[color]}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
    </div>
  );
}
