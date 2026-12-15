import { NextRequest, NextResponse } from "next/server";
import { computeTop5Matches } from "@/lib/match-engine";
import { getServerEnv } from "@/lib/env";
import { StudentProfile } from "@/types/edupath";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { profile?: StudentProfile };
    if (!body?.profile) {
      return NextResponse.json(
        { error: "Student profile is required." },
        { status: 400 }
      );
    }

    const top5 = computeTop5Matches(body.profile);
    const { groqApiKey } = getServerEnv();

    let advisorNote =
      "Top 5 colleges locked by NIRF Median Salary, 3-Year Placement %, and Fee-to-Package ROI.";

    if (groqApiKey && !groqApiKey.includes("your_")) {
      try {
        const res = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${groqApiKey}`,
            },
            body: JSON.stringify({
              model: "llama-3.3-70b-versatile",
              max_tokens: 180,
              messages: [
                {
                  role: "system",
                  content:
                    "You are AdmissionSarthi AI Chief Admission Advisor. Summarize the Top-5 engineering choices in 2 concise sentences.",
                },
                {
                  role: "user",
                  content: `Student: ${body.profile.full_name}, Rank: ${body.profile.jee_main_crl_rank}, Category: ${body.profile.category}, Income: ${body.profile.annual_family_income_inr}. Top 5: ${top5
                    .map(
                      (c) =>
                        `${c.short_name} (${c.branch_code}, ROI ${c.roi_score}%, Prob ${c.match_probability_pct}%)`
                    )
                    .join("; ")}`,
                },
              ],
            }),
          }
        );

        if (res.ok) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) advisorNote = content;
        }
      } catch {
        // Fallback to deterministic note cleanly without failing request
      }
    }

    return NextResponse.json({
      top5,
      advisorNote,
      lockedCount: top5.length,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to run Match & Lock engine." },
      { status: 500 }
    );
  }
}
