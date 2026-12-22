import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { upsertDocumentsToChroma } from "../services/rag/chromaStore.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_DIR = path.resolve(__dirname, "../../mock_data");
const ORG_ID = process.env.DEFAULT_ORG_ID || "org-live";

function loadJson(filename) {
  const full = path.join(MOCK_DIR, filename);
  return fs.existsSync(full) ? JSON.parse(fs.readFileSync(full, "utf-8")) : null;
}

const docs = [];

// 1. Slack messages — grouped into readable natural-language documents per channel.
const slack = loadJson("hr_slack_simulation.json");
if (slack && typeof slack === "object") {
  for (const [channel, messages] of Object.entries(slack)) {
    if (!Array.isArray(messages) || messages.length === 0) continue;
    for (let i = 0; i < messages.length; i += 1) {
      const m = messages[i];
      if (!m?.text || !String(m.text).trim()) continue;
      const speaker = m.realName || m.userId || "Unknown";
      docs.push({
        orgId: ORG_ID,
        documentId: `slack:${channel}:${i}`,
        sourceSystem: "slack",
        documentType: "slack_message",
        sensitivity: "standard",
        text: `Slack message in #${channel} from ${speaker}: ${String(m.text).trim()}`,
      });
    }
  }
}

// 2. Meeting transcripts & briefs — one clean document per meeting brief + transcript.
const meetingData = loadJson("meeting_transcript.json");
if (Array.isArray(meetingData?.meetings)) {
  for (const meeting of meetingData.meetings) {
    const email = meeting.employeeEmail ? String(meeting.employeeEmail).toLowerCase() : null;
    const brief = meeting.meeting_brief || {};
    const takeaways = Array.isArray(brief.key_takeaways) ? brief.key_takeaways.join(" ") : "";
    const attendees = Array.isArray(brief.attendees)
      ? brief.attendees.map((a) => `${a.name} (${a.role})`).join(", ")
      : "";

    if (takeaways || brief.meeting_objective) {
      docs.push({
        orgId: ORG_ID,
        documentId: `meeting_brief:${meeting.meetingId}`,
        employeeEmail: email,
        sourceSystem: "fireflies",
        documentType: "meeting_brief",
        sensitivity: "standard",
        text: [
          `1:1 HR meeting brief on ${brief.date || "recent date"} for ${email || "employee"}.`,
          attendees ? `Attendees: ${attendees}.` : "",
          brief.meeting_objective ? `Objective: ${brief.meeting_objective}` : "",
          takeaways ? `Key takeaways: ${takeaways}` : "",
        ]
          .filter(Boolean)
          .join(" "),
      });
    }

    if (Array.isArray(meeting.transcript) && meeting.transcript.length > 0) {
      const transcriptText = meeting.transcript
        .map((turn) => `${turn.speaker || "Speaker"}: ${turn.text || ""}`)
        .join("\n");
      docs.push({
        orgId: ORG_ID,
        documentId: `meeting_transcript:${meeting.meetingId}`,
        employeeEmail: email,
        sourceSystem: "fireflies",
        documentType: "meeting_transcript",
        sensitivity: "standard",
        text: `1:1 meeting transcript for ${email || "employee"}:\n${transcriptText}`,
      });
    }
  }
}

// 3. BambooHR employee directory — one readable profile document per employee.
const bamboo = loadJson("bamboohr_data.json");
if (Array.isArray(bamboo?.employees)) {
  for (const emp of bamboo.employees) {
    const email = emp.workEmail ? String(emp.workEmail).toLowerCase() : null;
    const name = emp.displayName || `${emp.firstName || ""} ${emp.lastName || ""}`.trim();
    docs.push({
      orgId: ORG_ID,
      documentId: `bamboohr:emp:${emp.id || name}`,
      employeeId: emp.id ? String(emp.id) : null,
      employeeEmail: email,
      sourceSystem: "bamboohr",
      documentType: "hrms_profile",
      sensitivity: "standard",
      text: [
        `Employee profile: ${name}.`,
        email ? `Email: ${email}.` : "",
        emp.role ? `Role: ${emp.role}.` : "",
        emp.department ? `Department: ${emp.department}.` : "",
        emp.location ? `Location: ${emp.location}.` : "",
        emp.supervisor ? `Manager/Supervisor: ${emp.supervisor}.` : "",
        emp.hireDate ? `Hire date: ${emp.hireDate}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    });
  }
}

console.log(`[ingestToChroma] Ingesting ${docs.length} structured document(s) into orgId="${ORG_ID}"...`);
const result = await upsertDocumentsToChroma(docs, { maxWords: 120 });
console.log("[ingestToChroma] Done:", result);
