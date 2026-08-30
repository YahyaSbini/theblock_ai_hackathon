"use client";

export type BubblePlacement = "top" | "bottom";
export type BubbleAlign = "left" | "center" | "right";

const ALIGN_CLASS: Record<BubbleAlign, string> = {
  left: "left-0",
  center: "left-1/2 -translate-x-1/2",
  right: "right-0",
};

/**
 * Anchored to the sprite tile, but flipped/aligned inward near the board edges
 * so the bubble never spills outside the board card.
 */
export default function SpeechBubble({
  text,
  placement = "top",
  align = "center",
}: {
  text: string;
  placement?: BubblePlacement;
  align?: BubbleAlign;
}) {
  const bubble = (
    <div
      className="loopi-pop bg-white px-3 py-1.5 text-[11px] font-semibold leading-snug text-[#1E293B] shadow-[0_3px_10px_rgba(15,23,42,0.1)]"
      style={{ border: "2px solid #E8E5DF", borderRadius: "18px" }}
    >
      {text}
    </div>
  );

  const tail = (
    <div
      className="mx-auto h-2 w-2 rotate-45 bg-white"
      style={
        placement === "top"
          ? {
              marginTop: "-5px",
              borderRight: "2px solid #E8E5DF",
              borderBottom: "2px solid #E8E5DF",
            }
          : {
              marginBottom: "-5px",
              borderLeft: "2px solid #E8E5DF",
              borderTop: "2px solid #E8E5DF",
            }
      }
    />
  );

  return (
    <div
      className={`pointer-events-none absolute z-20 w-max max-w-[150px] ${
        placement === "top" ? "bottom-[105%]" : "top-[105%]"
      } ${ALIGN_CLASS[align]}`}
    >
      {placement === "top" ? (
        <>
          {bubble}
          {tail}
        </>
      ) : (
        <>
          {tail}
          {bubble}
        </>
      )}
    </div>
  );
}
