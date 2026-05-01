"use client";

const STATUS_STEPS = [
  "DD Requested",
  "Partner Information Requested",
  "Supplementary Information Requested",
  "Additional Partner Information Requested",
  "DD Review",
  "DD Approved",
];

interface Props {
  currentStatus: string;
}

export function CaseTimeline({ currentStatus }: Props) {
  const currentIndex = STATUS_STEPS.findIndex(
    (s) => s.toLowerCase() === currentStatus.toLowerCase()
  );

  const labels = [
    "DD Req.",
    "Info Req.",
    "Supp. Info",
    "Add. Info",
    "Review",
    "Approved",
  ];

  return (
    <div className="flex items-center gap-0.5 overflow-x-auto pb-1">
      {STATUS_STEPS.map((step, i) => {
        const isCompleted = currentIndex > i;
        const isCurrent = currentIndex === i;
        return (
          <div key={step} className="flex items-center">
            <div
              className={`flex h-6 items-center rounded px-2 text-xs whitespace-nowrap
                ${isCurrent ? "bg-blue-600 text-white font-medium" : isCompleted ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"}`}
              title={step}
            >
              {labels[i]}
            </div>
            {i < STATUS_STEPS.length - 1 && (
              <div className={`h-px w-3 ${isCompleted ? "bg-green-400" : "bg-gray-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
