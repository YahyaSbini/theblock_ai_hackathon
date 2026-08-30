"use client";

export interface TraceEntry {
  _id: string;
  stepIndex: number;
  toolName: string;
  inputArgs: string;
  resultSummary: string;
}

export default function ExecutionTrace({ logs }: { logs: TraceEntry[] }) {
  if (logs.length === 0) return null;

  return (
    <div
      className="bg-white p-3"
      style={{ border: "2px solid #E8E5DF", borderRadius: "24px" }}
    >
      <h3 className="mb-2 text-[13px] font-bold text-[#1E293B]">
        📝 What your buddy did
      </h3>
      <ol className="flex flex-col gap-1.5">
        {[...logs]
          .sort((a, b) => a.stepIndex - b.stepIndex)
          .map((log) => (
            <li key={log._id} className="text-[11px] leading-snug">
              <span
                className="mr-1.5 inline-block px-2 py-0.5 font-semibold"
                style={{
                  background: "#F3E8FF",
                  color: "#581C87",
                  borderRadius: "9999px",
                }}
              >
                {log.toolName}
              </span>
              <span className="text-[#64748B]">{log.resultSummary}</span>
            </li>
          ))}
      </ol>
    </div>
  );
}
