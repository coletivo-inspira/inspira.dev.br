import type { Metadata } from "next";
import { HistoriaLiveClient } from "@/components/HistoryTimeline/HistoriaLiveClient";

export const metadata: Metadata = {
  title: "História | Coletivo Inspira",
  description:
    "Antes de sermos coletivo, a gente já era movimento. Exposição cultural em 7 capítulos com datas comprovadas e lacunas assumidas.",
};

export default function HistoriaPage() {
  return <HistoriaLiveClient />;
}
