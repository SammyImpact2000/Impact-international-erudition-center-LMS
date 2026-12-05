import { readActiveTest } from "@/lib/storage";
import { StudentPortal } from "@/components/StudentPortal";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const activeTest = await readActiveTest();
  return <StudentPortal initialTest={activeTest} />;
}
