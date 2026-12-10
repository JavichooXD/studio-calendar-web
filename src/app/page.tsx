import { Suspense } from "react";
import { connection } from "next/server";
import { StudioCalendarApp } from "@/components/StudioCalendarApp";

async function DynamicStudioCalendar() {
  await connection();
  return <StudioCalendarApp initialNowIso={new Date().toISOString()} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">
          Cargando Studio Calendar…
        </div>
      }
    >
      <DynamicStudioCalendar />
    </Suspense>
  );
}
