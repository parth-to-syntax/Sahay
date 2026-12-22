const SIGNAL_WEIGHTS = [
  ["burnout", 22, "Mentions of burnout or exhaustion in recent sources"],
  ["overtime", 16, "Repeated overtime or unsustainable workload signals"],
  ["resign", 35, "Explicit resignation or exit-intent mention"],
  ["leaving", 28, "Signals about leaving the team or organization"],
  ["offer", 25, "Mention of external job offers or interviews"],
  ["unhappy", 15, "Negative sentiment or dissatisfaction signal"],
  ["frustrated", 15, "Expressed frustration with work or management"],
  ["stagnation", 14, "Concerns about career growth or stagnation"],
  ["compensation", 18, "Compensation or pay equity dissatisfaction"],
  ["missed meeting", 10, "Attendance or missed meeting signal"],
];

/**
 * Deterministic retention risk score (0–100).
 * Computed strictly in code from retrieved evidence — never invented by the LLM.
 */
export function computeRetentionRisk({ employeeId = "org-wide", employeeEmail = null, citations = [] } = {}) {
  const combined = citations.map((c) => String(c.excerpt || "").toLowerCase()).join(" ");
  let score = 0;
  const riskFactors = [];

  for (const [keyword, weight, description] of SIGNAL_WEIGHTS) {
    if (combined.includes(keyword)) {
      score += weight;
      riskFactors.push(description);
    }
  }

  score = Number(Math.min(100, score).toFixed(1));

  let riskLevel = "low";
  let recommendations = [
    "Maintain regular 1:1 cadence; no urgent intervention indicated from available evidence.",
  ];

  if (score >= 60) {
    riskLevel = "high";
    recommendations = [
      "Schedule a confidential 1:1 check-in with HR and the manager.",
      "Review workload distribution and recent compensation alignment.",
      "Document a concrete 90-day growth or retention plan.",
    ];
  } else if (score >= 30) {
    riskLevel = "medium";
    recommendations = [
      "Hold a proactive manager check-in to discuss workload and goals.",
      "Monitor engagement trend over the next 2–4 weeks.",
    ];
  }

  if (citations.length === 0) {
    riskFactors.push("Insufficient indexed evidence found; score defaults to baseline.");
  }

  return {
    employeeId,
    employeeEmail,
    riskScore: score,
    riskLevel,
    riskFactors,
    supportingEvidence: citations.slice(0, 5),
    recommendations,
  };
}

/**
 * Defensive multi-signal scoring (Sentiment, Engagement, Risk — 0–100 each).
 * Combines in-process ONNX classification probabilities with deterministic rules.
 * Neither model is a regression head: both output class probabilities (0–1)
 * that we deterministically map to 0–100.
 */
export function computeDefensiveScores({
  sentimentLabel = "NEUTRAL",
  sentimentProb = 0.5,
  zeroShotScores = {},
  keywordRiskScore = 0,
} = {}) {
  const clamp = (n) => Number(Math.max(0, Math.min(100, n)).toFixed(1));

  // 1. Sentiment (0–100): POSITIVE -> 50..100, NEGATIVE -> 0..50, NEUTRAL -> 50
  const p = Math.max(0, Math.min(1, Number(sentimentProb) || 0.5));
  const label = String(sentimentLabel || "NEUTRAL").toUpperCase();
  const sentimentScore =
    label === "POSITIVE" ? clamp(50 + p * 50) : label === "NEGATIVE" ? clamp(50 - p * 50) : 50;

  // 2. Engagement (0–100): zero-shot probability for "engaged and productive"
  const engagedProb = Number(zeroShotScores["engaged and productive"] ?? 0.5);
  const engagementScore = clamp(engagedProb * 100);

  // 3. Risk (0–100): max of NLI risk labels blended defensively with keyword risk
  const mlRiskProb = Math.max(
    Number(zeroShotScores["workplace burnout and exhaustion"] ?? 0),
    Number(zeroShotScores["intent to resign or looking for new job"] ?? 0),
    Number(zeroShotScores["compensation dissatisfaction"] ?? 0),
    Number(zeroShotScores["manager or team conflict"] ?? 0)
  );
  const mlRiskScore = clamp(mlRiskProb * 100);
  const riskScore = clamp(Math.max(mlRiskScore, keywordRiskScore * 0.85));
  const riskLevel = riskScore >= 60 ? "high" : riskScore >= 30 ? "medium" : "low";

  return {
    sentimentScore,
    engagementScore,
    riskScore,
    riskLevel,
  };
}
