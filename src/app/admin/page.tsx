import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin Dashboard | IIEC UTME Mastery Portal",
  description:
    "Manage UTME tests across Physics, Biology, Chemistry, Mathematics & more, extract questions from PDFs using Gemini AI, and view student submissions.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
