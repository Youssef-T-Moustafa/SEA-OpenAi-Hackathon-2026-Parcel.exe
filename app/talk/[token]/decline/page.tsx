"use client";
// Shipper tapped ❌ Decline on the Telegram call invite → we send the hold notice instead.
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function Declined() {
  const { token } = useParams<{ token: string }>();
  const [done, setDone] = useState(false);
  useEffect(() => {
    fetch("/api/voice/decline", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) }).finally(() => setDone(true));
  }, [token]);
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-2 bg-surface p-6 text-center">
      <div className="text-[34px]">📵</div>
      <div className="text-[16px] font-semibold">Call declined</div>
      <p className="text-[13.5px] text-muted">{done ? "We've sent you the details by message. You can call us back any time from that message." : "One moment…"}</p>
    </main>
  );
}
