"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Share2, CheckCircle2, Sparkles } from "lucide-react";

interface BadgeGeneratorProps {
  studentName: string;
  subject: string;
  topic: string;
  completionDate: Date;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawAtomMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBenzeneMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  alpha: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = "#FACC15";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawDnaMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  alpha: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.45);
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 3;

  ctx.strokeStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(-24, -75);
  ctx.bezierCurveTo(28, -45, -28, -10, 24, 20);
  ctx.bezierCurveTo(56, 40, -28, 60, 24, 85);
  ctx.stroke();

  ctx.strokeStyle = "#FACC15";
  ctx.beginPath();
  ctx.moveTo(24, -75);
  ctx.bezierCurveTo(-28, -45, 28, -10, -24, 20);
  ctx.bezierCurveTo(-56, 40, 28, 60, -24, 85);
  ctx.stroke();

  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 2;
  for (const y of [-55, -28, 0, 28, 55]) {
    ctx.beginPath();
    ctx.moveTo(-14, y);
    ctx.lineTo(14, y);
    ctx.stroke();
  }
  ctx.restore();
}

function getSubjectFormulas(subject: string): [string, string, string] {
  const s = subject.toLowerCase();
  if (s.includes("bio")) {
    return ["DNA • RNA", "C₆H₁₂O₆ → ATP", "Mitosis • Genetics"];
  }
  if (s.includes("chem")) {
    return ["PV = nRT", "H₂SO₄ + 2NaOH", "pH = −log[H⁺]"];
  }
  if (s.includes("math")) {
    return ["a² + b² = c²", "∫ f(x) dx", "x = (−b ± √Δ)/2a"];
  }
  if (s.includes("phys")) {
    return ["E = mc²", "v² = u² + 2as", "s = ut + ½at²"];
  }
  return ["E = mc²", "π • ∑ • ∫", "H₂O • DNA"];
}

export function BadgeGenerator({
  studentName,
  subject,
  topic,
  completionDate,
}: BadgeGeneratorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [badgeUrl, setBadgeUrl] = useState<string>("");
  const [shareStatus, setShareStatus] = useState<string>("");

  const cleanSubject = subject?.trim() || "Physics";
  const cleanTopic = topic?.trim() || "General Mastery";

  const formattedDate = completionDate.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  useEffect(() => {
    let cancelled = false;

    async function renderBadge() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const W = 1080;
      const H = 1080;
      canvas.width = W;
      canvas.height = H;

      // 1. Deep Royal Navy Gradient Background
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, "#061854");
      bgGrad.addColorStop(0.5, "#082170");
      bgGrad.addColorStop(1, "#0B2A8F");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle radial spotlight behind center
      const spot = ctx.createRadialGradient(W / 2, 430, 40, W / 2, 430, 560);
      spot.addColorStop(0, "rgba(250, 204, 21, 0.14)");
      spot.addColorStop(0.55, "rgba(56, 189, 248, 0.05)");
      spot.addColorStop(1, "rgba(6, 24, 84, 0)");
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, W, H);

      // 2. Subtle Subject-Tailored Motifs in Background
      const subjLower = cleanSubject.toLowerCase();
      if (subjLower.includes("bio")) {
        drawDnaMotif(ctx, 160, 215, 0.12);
        drawDnaMotif(ctx, 920, 845, 0.1);
        drawBenzeneMotif(ctx, 915, 205, 56, 0.09);
      } else if (subjLower.includes("chem")) {
        drawBenzeneMotif(ctx, 165, 205, 64, 0.12);
        drawBenzeneMotif(ctx, 915, 855, 58, 0.1);
        drawAtomMotif(ctx, 910, 210, 74, 26, "#FACC15", 0.1);
      } else {
        drawAtomMotif(ctx, 165, 200, 82, 30, "#FACC15", 0.11);
        drawAtomMotif(ctx, 915, 860, 74, 26, "#FFFFFF", 0.09);
        drawBenzeneMotif(ctx, 910, 210, 54, 0.09);
        drawDnaMotif(ctx, 165, 845, 0.09);
      }

      const [f1, f2, f3] = getSubjectFormulas(cleanSubject);
      ctx.save();
      ctx.globalAlpha = 0.095;
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "italic 700 40px Georgia, serif";
      ctx.fillText(f1, 86, 560);
      ctx.fillStyle = "#FACC15";
      ctx.font = "italic 700 32px Georgia, serif";
      ctx.fillText(f2, 775, 520);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "italic 700 28px Georgia, serif";
      ctx.fillText(f3, 770, 690);
      ctx.restore();

      // 3. Double Gold Frame Border + Corner Accents
      const goldGrad = ctx.createLinearGradient(0, 0, W, H);
      goldGrad.addColorStop(0, "#FDE047");
      goldGrad.addColorStop(0.5, "#FACC15");
      goldGrad.addColorStop(1, "#CA8A04");

      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 8;
      drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 36);
      ctx.stroke();

      ctx.strokeStyle = "rgba(250, 204, 21, 0.42)";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 26);
      ctx.stroke();

      const corners = [
        [76, 76],
        [W - 76, 76],
        [76, H - 76],
        [W - 76, H - 76],
      ];
      ctx.fillStyle = "#FACC15";
      for (const [cx, cy] of corners) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-6, -6, 12, 12);
        ctx.restore();
      }

      // 4. Impact Erudition Center Logo at Top
      const logoImg = new Image();
      logoImg.crossOrigin = "anonymous";

      await new Promise<void>((resolve) => {
        logoImg.onload = () => {
          const logoH = 152;
          const logoW = Math.round(
            logoH * (logoImg.naturalWidth / logoImg.naturalHeight || 965 / 615)
          );
          const boxPadX = 28;
          const boxPadY = 16;
          const boxW = logoW + boxPadX * 2;
          const boxH = logoH + boxPadY * 2;
          const boxX = (W - boxW) / 2;
          const boxY = 88;

          ctx.fillStyle = "rgba(2, 8, 30, 0.82)";
          ctx.strokeStyle = "rgba(250, 204, 21, 0.45)";
          ctx.lineWidth = 2.5;
          drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 28);
          ctx.fill();
          ctx.stroke();

          ctx.drawImage(
            logoImg,
            (W - logoW) / 2,
            boxY + boxPadY,
            logoW,
            logoH
          );
          resolve();
        };
        logoImg.onerror = () => {
          resolve();
        };
        logoImg.src = "/iiec-logo.png";
      });

      if (cancelled) return;

      // 5. Header: IMPACT INTERNATIONAL ERUDITION CENTER
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font =
        "800 30px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif";
      ctx.fillText("IMPACT INTERNATIONAL ERUDITION CENTER", W / 2, 316);

      ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 190, 338);
      ctx.lineTo(W / 2 + 190, 338);
      ctx.stroke();

      // 6. Gold Pill Banner: BADGE OF PARTICIPATION
      const pillW = 540;
      const pillH = 68;
      const pillX = (W - pillW) / 2;
      const pillY = 374;

      const pillGrad = ctx.createLinearGradient(
        pillX,
        pillY,
        pillX + pillW,
        pillY
      );
      pillGrad.addColorStop(0, "#FDE047");
      pillGrad.addColorStop(0.5, "#FACC15");
      pillGrad.addColorStop(1, "#EAB308");

      ctx.save();
      ctx.shadowColor = "rgba(250, 204, 21, 0.35)";
      ctx.shadowBlur = 24;
      ctx.fillStyle = pillGrad;
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 34);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#061854";
      ctx.font =
        "900 30px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif";
      ctx.fillText("BADGE OF PARTICIPATION", W / 2, pillY + 45);

      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.font =
        "600 22px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif";
      ctx.fillText("PROUDLY PRESENTED TO", W / 2, 502);

      // 7. Student's Full Name (Large, Bold White Text — auto-fit)
      const displayName = studentName.trim() || "IIEC Scholar";
      let nameFontSize = 68;
      ctx.font = `800 ${nameFontSize}px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif`;
      while (ctx.measureText(displayName).width > W - 180 && nameFontSize > 34) {
        nameFontSize -= 2;
        ctx.font = `800 ${nameFontSize}px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif`;
      }

      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(displayName, W / 2, 586);
      ctx.restore();

      const nameWidth = Math.min(ctx.measureText(displayName).width + 60, 660);
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(W / 2 - nameWidth / 2, 616);
      ctx.lineTo(W / 2 + nameWidth / 2, 616);
      ctx.stroke();

      // 8. Achievement Box (Dynamic Subject & Topic)
      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 120, 656, W - 240, 144, 22);
      ctx.fill();
      ctx.stroke();

      const achievementLine = `Completed UTME ${cleanSubject} Mastery Test:`;
      let achFontSize = 31;
      ctx.font = `700 ${achFontSize}px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif`;
      while (
        ctx.measureText(achievementLine).width > W - 290 &&
        achFontSize > 20
      ) {
        achFontSize -= 1;
        ctx.font = `700 ${achFontSize}px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif`;
      }
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(achievementLine, W / 2, 714);

      let topicFontSize = 38;
      ctx.font = `800 ${topicFontSize}px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif`;
      while (
        ctx.measureText(cleanTopic).width > W - 290 &&
        topicFontSize > 22
      ) {
        topicFontSize -= 2;
        ctx.font = `800 ${topicFontSize}px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif`;
      }
      ctx.fillStyle = "#FACC15";
      ctx.fillText(cleanTopic, W / 2, 768);

      // 9. Host: "with JESURANTI"
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.font =
        "600 30px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif";
      ctx.fillText("with ", W / 2 - 96, 858);

      ctx.fillStyle = "#FACC15";
      ctx.font =
        "800 34px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif";
      ctx.fillText("JESURANTI", W / 2 + 34, 858);

      // 10. Date of Completion
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.font =
        "500 24px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif";
      ctx.fillText(`Completed on ${formattedDate}`, W / 2, 912);

      // 11. Footer Tagline: "Prepare. Practice. Excel."
      ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(280, 948);
      ctx.lineTo(W - 280, 948);
      ctx.stroke();

      ctx.fillStyle = "#FACC15";
      ctx.font =
        "700 28px 'Segoe UI', system-ui, -apple-system, Arial, sans-serif";
      ctx.fillText("Prepare.  Practice.  Excel.", W / 2, 994);

      const dataUrl = canvas.toDataURL("image/png", 1.0);
      if (!cancelled) {
        setBadgeUrl(dataUrl);
      }
    }

    renderBadge();

    return () => {
      cancelled = true;
    };
  }, [studentName, cleanSubject, cleanTopic, formattedDate]);

  const getSafeFileName = () => {
    const cleanName = (studentName || "Student")
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const cleanSubj = cleanSubject
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return `IIEC-${cleanSubj}-Badge-${cleanName || "Scholar"}.png`;
  };

  const handleDownload = () => {
    if (!badgeUrl) return;
    const link = document.createElement("a");
    link.href = badgeUrl;
    link.download = getSafeFileName();
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = async () => {
    if (!canvasRef.current) return;
    setShareStatus("");

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvasRef.current?.toBlob((b) => resolve(b), "image/png", 1.0)
      );
      if (!blob) {
        handleDownload();
        return;
      }

      const file = new File([blob], getSafeFileName(), { type: "image/png" });
      const shareData: ShareData = {
        title: `IIEC UTME ${cleanSubject} Badge of Participation`,
        text: `I just completed the UTME ${cleanSubject} Mastery Test: ${cleanTopic} with JESURANTI at Impact International Erudition Center! Prepare. Practice. Excel.`,
        files: [file],
      };

      if (
        typeof navigator !== "undefined" &&
        navigator.share &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share(shareData);
        setShareStatus("Badge shared successfully!");
      } else if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: shareData.title,
          text: shareData.text,
        });
        setShareStatus("Shared! Use the Download button to attach the image.");
      } else {
        handleDownload();
        setShareStatus(
          "Direct sharing isn't supported on this browser — badge downloaded instead!"
        );
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      handleDownload();
      setShareStatus("Badge downloaded so you can post it to WhatsApp Status!");
    }
  };

  return (
    <div className="rounded-2xl border border-[#FACC15]/40 bg-[#061854]/80 p-5 sm:p-6 shadow-2xl backdrop-blur-md">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#FACC15]" />
          <h3 className="text-lg font-bold text-white">
            Your Shareable Badge of Participation
          </h3>
        </div>
        <span className="rounded-full border border-[#FACC15]/40 bg-[#FACC15]/15 px-3 py-1 text-xs font-semibold text-[#FACC15]">
          1080 × 1080 HD
        </span>
      </div>

      {/* Hidden high-res canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Preview */}
      <div className="mx-auto mb-5 max-w-md overflow-hidden rounded-xl border-2 border-[#FACC15]/60 shadow-[0_0_30px_rgba(250,204,21,0.18)]">
        {badgeUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={badgeUrl}
            alt={`IIEC ${cleanSubject} Badge of Participation for ${studentName}`}
            className="block h-auto w-full"
          />
        ) : (
          <div className="flex aspect-square w-full items-center justify-center bg-[#061854] text-sm text-white/70">
            Generating your HD badge...
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={handleDownload}
          disabled={!badgeUrl}
          className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FACC15] px-5 py-3.5 text-sm font-extrabold text-[#061854] shadow-lg shadow-[#FACC15]/20 transition hover:bg-[#FDE047] active:scale-[0.99] disabled:opacity-50"
        >
          <Download className="h-5 w-5" />
          Download for WhatsApp Status
        </button>

        <button
          type="button"
          onClick={handleShare}
          disabled={!badgeUrl}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#FACC15] bg-[#0B2A8F]/60 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#FACC15]/15 active:scale-[0.99] disabled:opacity-50 sm:w-40"
        >
          <Share2 className="h-5 w-5 text-[#FACC15]" />
          Share
        </button>
      </div>

      {shareStatus && (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs font-medium text-[#FACC15]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {shareStatus}
        </p>
      )}
    </div>
  );
}
