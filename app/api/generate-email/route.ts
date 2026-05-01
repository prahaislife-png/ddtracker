import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { daysSince, parseDDRequirements } from "@/lib/utils";
import type { DDCase } from "@/lib/types";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are an email drafting assistant for SAP's Partner Due Diligence team. You write professional, concise follow-up emails to partner compliance contacts about pending due diligence assessments.

Context about the DD process:
- Partners must complete a due diligence questionnaire as part of SAP's compliance requirements
- DD Levels range from 1 (basic) to 4 (comprehensive forensic review)
- The assessment includes multiple components: Checklist, PECQ (Partner Ethics & Compliance Questionnaire), Government Ownership screening, Sanctions screening, Third Party Forensic review, and Web Search/OSINT review
- Partners in higher-risk countries or with government ownership require more thorough review

Email tone rules:
- FIRST REMINDER (case < 30 days old): Polite, helpful. "We wanted to check in on the status of your due diligence questionnaire."
- SECOND REMINDER (30-60 days): Professional but firmer. "We notice the questionnaire remains incomplete. Completing this promptly will help avoid delays in your partner status."
- FINAL REMINDER (60+ days): Urgent. "This is a final reminder. The incomplete assessment may impact your active partner status with SAP. Please prioritize completion."
- ESCALATION (90+ days or red flag): Direct. "Despite multiple reminders, the assessment remains incomplete. We are escalating this to partner management."
- RED FLAG cases: Reference that additional documentation has been flagged and requires prompt attention.
- INITIATION (DD Requested, not yet sent): Internal email to team member to initiate the DD process.

Always include:
1. What is needed (specific pending items from DD requirements)
2. Current completion status (X% of Y questions answered)
3. How long the assessment has been open
4. What happens if not completed (delay in partner approval/renewal)
5. Who to contact for help

Keep emails under 150 words. Be direct and professional.
Format: First line is the subject line (no "Subject:" prefix), then a blank line, then the email body.
Sign off with the assessment owner's name and "SAP Partner Due Diligence Team".`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { case: ddCase, emailType, customInstruction } = body as {
      case: DDCase;
      emailType: string;
      customInstruction?: string;
    };

    const age = daysSince(ddCase.date);
    const pendingItems = parseDDRequirements(ddCase.ddRequirements)
      .filter((r) => r.status !== "completed" && r.status !== "approved")
      .map((r) => r.label)
      .join(", ");

    const userMessage = `Draft a ${emailType} email for this due diligence case:

Partner: ${ddCase.partner}
Country: ${ddCase.country}
DD Level: ${ddCase.ddLevel}
Status: ${ddCase.status}
Assessment Age: ${age} days
Questionnaire: ${ddCase.pctAnswered}% complete (${ddCase.numResponses} of ${ddCase.numQuestions} questions answered)
Red Flags: ${ddCase.redFlags}
Pending Requirements: ${pendingItems || "See DD requirements"}
Assessment Owner: ${ddCase.assessmentOwner || "DD Team"}
Partner Contact: ${ddCase.partnerContact || "Compliance team"}
Reminder 1 Status: ${ddCase.reminder1 || "N/A"}
Final Reminder Status: ${ddCase.reminderFinal || "N/A"}
Notes: ${ddCase.notes || "None"}
${customInstruction ? `\nAdditional instructions: ${customInstruction}` : ""}`;

    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 600,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage }],
    });

    const content = message.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type");
    }

    const lines = content.text.split("\n");
    const subject = lines[0].trim();
    const emailBody = lines.slice(2).join("\n").trim();

    const urgencyLevel =
      ddCase.redFlags > 0 ? "escalation" :
      age >= 90 ? "escalation" :
      age >= 60 ? "final_reminder" :
      age >= 30 ? "second_reminder" : "first_reminder";

    return NextResponse.json({
      subject,
      body: emailBody,
      to: ddCase.partnerContact || "",
      urgencyLevel,
    });
  } catch (error) {
    console.error("Email generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate email. Please check your API key and try again." },
      { status: 500 }
    );
  }
}
