import { Link } from "react-router-dom";
import { PublicNavbar } from "../components/layout/PublicNavbar";
import { PublicFooter } from "../components/layout/PublicFooter";

export function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--sahay-bg)]">
      <PublicNavbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="space-y-3">
          <h1 className="text-[34px] font-bold tracking-tight text-[var(--sahay-heading)]">
            About SAHAY
          </h1>
          <p className="text-[16px] text-[var(--sahay-muted)] leading-relaxed">
            SAHAY — meaning “helpful companion” — exists to help People Operations teams, managers, and CHROs turn disconnected communication and meeting context into timely, thoughtful human support.
          </p>
        </div>

        <div className="sahay-card p-6 space-y-4 text-[14px] text-[var(--sahay-body)] leading-relaxed">
          <h2 className="text-[17px] font-semibold text-[var(--sahay-heading)]">Why we built SAHAY</h2>
          <p>
            Growing organizations generate critical employee context across HRIS directories, calendar cadences, Slack channels, and 1:1 transcripts — yet leaders still discover burnout or disengagement months later during exit interviews.
          </p>
          <p>
            SAHAY brings those signals together into calm executive summaries, preparation briefs, and cited Copilot answers while keeping people decisions firmly in human hands.
          </p>
        </div>

        <div className="sahay-card p-6 space-y-3">
          <h2 className="text-[17px] font-semibold text-[var(--sahay-heading)]">Engineering &amp; Architecture</h2>
          <p className="text-[13.5px] text-[var(--sahay-muted)] leading-relaxed">
            Engineered with React, Express.js, MongoDB Atlas, AWS Lambda &amp; SQS asynchronous pipelines, DistilBERT ONNX sentiment scoring, and Groq-backed Retrieval-Augmented Generation.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link to="/features" className="sahay-btn-primary px-4 py-2 text-[13px]">
              Explore Platform Modules
            </Link>
            <Link to="/pricing" className="sahay-btn-secondary px-4 py-2 text-[13px]">
              View Subscription Plans
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
