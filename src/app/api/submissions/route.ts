import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { appendSubmission, readSubmissions } from "@/lib/storage";
import type { StudentSubmission } from "@/types/quiz";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const submissions = await readSubmissions();
    return NextResponse.json({ submissions });
  } catch (err) {
    console.error("Failed to read submissions:", err);
    return NextResponse.json(
      { error: "Failed to load submissions." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName =
      typeof body?.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";

    if (!fullName || !email) {
      return NextResponse.json(
        { error: "Full name and email address are required." },
        { status: 400 }
      );
    }

    const score = Number(body?.score) || 0;
    const totalQuestions = Math.max(1, Number(body?.totalQuestions) || 1);
    const percentage = Math.round((score / totalQuestions) * 100);
    const timeTakenSeconds = Math.max(0, Number(body?.timeTakenSeconds) || 0);
    const subject =
      typeof body?.subject === "string" && body.subject.trim()
        ? body.subject.trim()
        : "Physics";
    const topic =
      typeof body?.topic === "string" && body.topic.trim()
        ? body.topic.trim()
        : "General Practice";
    const testTitle =
      typeof body?.testTitle === "string" && body.testTitle.trim()
        ? body.testTitle.trim()
        : `UTME ${subject} Mastery Test: ${topic}`;

    const submission: StudentSubmission = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fullName,
      email,
      score,
      totalQuestions,
      percentage,
      timeTakenSeconds,
      submittedAt: new Date().toISOString(),
      testTitle,
      subject,
      topic,
    };

    await appendSubmission(submission);

    return NextResponse.json({ success: true, submission }, { status: 201 });
  } catch (err) {
    console.error("Failed to log submission:", err);
    return NextResponse.json(
      { error: "Failed to record submission." },
      { status: 500 }
    );
  }
}
