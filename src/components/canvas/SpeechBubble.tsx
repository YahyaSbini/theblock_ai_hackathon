"use client";

export default function SpeechBubble({ text }: { text: string }) {
  return (
    <div className="pointer-events-none absolute bottom-[105%] left-1/2 z-20 w-max max-w-[180px] -translate-x-1/2">
      <div
        className="bg-white px-2.5 py-1.5 text-[11px] font-medium leading-snug text-[#1E293B] shadow-[0_2px_8px_rgba(15,23,42,0.08)]"
        style={{ border: "1.5px solid #EBECEF", borderRadius: "12px" }}
      >
        {text}
      </div>
      <div
        className="mx-auto h-2 w-2 rotate-45 bg-white"
        style={{
          marginTop: "-5px",
          borderRight: "1.5px solid #EBECEF",
          borderBottom: "1.5px solid #EBECEF",
        }}
      />
    </div>
  );
}
