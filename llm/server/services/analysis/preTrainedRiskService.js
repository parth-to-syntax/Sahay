/**
 * Pre-Trained HR Risk & Burnout Classification Service
 * 
 * Uses an in-process Zero-Shot NLI Classifier (Xenova/distilbert-base-uncased-mnli or distilbert pipeline)
 * to evaluate employee text against specific workplace risk hypotheses:
 * - Workplace burnout and cognitive exhaustion
 * - Flight risk and resignation intent
 * - Compensation and promotion dissatisfaction
 * - Interpersonal conflict
 * 
 * Runs in-process in Node.js via @xenova/transformers (CPU / ONNX) in ~30-50ms with zero third-party API costs.
 */

let zeroShotClassifierPromise = null;

const RISK_CANDIDATE_LABELS = [
  "workplace burnout and exhaustion",
  "intent to resign or looking for new job",
  "compensation dissatisfaction",
  "manager or team conflict",
  "engaged and productive",
];

async function getZeroShotClassifier() {
  if (zeroShotClassifierPromise) {
    return zeroShotClassifierPromise;
  }

  zeroShotClassifierPromise = (async () => {
    try {
      const { pipeline, env } = await import("@xenova/transformers");
      if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
        env.cacheDir = "/tmp/transformers-cache";
      }

      console.log("[preTrainedRisk] Initializing zero-shot-classification pipeline...");
      const pipe = await pipeline("zero-shot-classification", "Xenova/distilbert-base-uncased-mnli", {
        quantized: true,
      });
      console.log("[preTrainedRisk] Zero-shot risk model loaded successfully.");
      return pipe;
    } catch (err) {
      console.warn("[preTrainedRisk] Zero-shot model init failed, will use heuristic fallback:", err?.message);
      return null;
    }
  })();

  return zeroShotClassifierPromise;
}

/**
 * Heuristic fallback if local ONNX zero-shot weights are still downloading or unavailable.
 */
function heuristicRiskExtraction(text) {
  const lower = String(text || "").toLowerCase();
  
  const burnoutKeywords = ["exhausted", "burnout", "burned out", "drowning", "no bandwidth", "working weekends", "overloaded", "unsustainable"];
  const flightKeywords = ["other offers", "linkedin", "reassess my options", "interviewing", "leaving the team", "internal transfer", "headhunter"];
  const compKeywords = ["underpaid", "compensation", "below market", "raise", "salary mismatch"];

  const burnoutHits = burnoutKeywords.filter(k => lower.includes(k)).length;
  const flightHits = flightKeywords.filter(k => lower.includes(k)).length;
  const compHits = compKeywords.filter(k => lower.includes(k)).length;

  const burnoutScore = Math.min(1.0, burnoutHits * 0.35);
  const flightScore = Math.min(1.0, flightHits * 0.45);
  const compScore = Math.min(1.0, compHits * 0.30);

  return {
    burnoutProbability: burnoutScore,
    flightIntentProbability: flightScore,
    compDissatisfactionProbability: compScore,
    isBurnoutAlert: burnoutScore >= 0.5,
    isFlightAlert: flightScore >= 0.45,
    engine: "heuristic-fallback"
  };
}

/**
 * Analyze text for burnout and flight risk using the pre-trained model.
 * @param {string} text - Meeting transcript turns or merged Slack context
 * @returns {Promise<{burnoutScore: number, flightRiskScore: number, topSignals: string[], isAlert: boolean, engine: string}>}
 */
export async function analyzePreTrainedRiskAndBurnout(text) {
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return {
      burnoutScore: 0,
      flightRiskScore: 0,
      topSignals: [],
      isAlert: false,
      engine: "none",
    };
  }

  const truncated = text.trim().slice(0, 1500);

  try {
    const pipe = await getZeroShotClassifier();
    if (!pipe) {
      const fallback = heuristicRiskExtraction(truncated);
      return {
        burnoutScore: Math.round(fallback.burnoutProbability * 100),
        flightRiskScore: Math.round(fallback.flightIntentProbability * 100),
        topSignals: [
          ...(fallback.isBurnoutAlert ? ["High Workload & Burnout Detected"] : []),
          ...(fallback.isFlightAlert ? ["Explicit Flight Signals Detected"] : []),
        ],
        isAlert: fallback.isBurnoutAlert || fallback.isFlightAlert,
        engine: fallback.engine,
      };
    }

    const output = await pipe(truncated, RISK_CANDIDATE_LABELS);
    // output format: { sequence: '...', labels: [...], scores: [...] }
    const labelScores = {};
    if (Array.isArray(output.labels) && Array.isArray(output.scores)) {
      output.labels.forEach((label, idx) => {
        labelScores[label] = output.scores[idx];
      });
    }

    const burnoutProb = labelScores["workplace burnout and exhaustion"] || 0;
    const flightProb = labelScores["intent to resign or looking for new job"] || 0;
    const compProb = labelScores["compensation dissatisfaction"] || 0;

    const burnoutScore = Math.round(burnoutProb * 100);
    const flightRiskScore = Math.round(Math.max(flightProb, compProb * 0.8) * 100);

    const topSignals = [];
    if (burnoutScore >= 40) topSignals.push(`Workplace Burnout Risk (${burnoutScore}%)`);
    if (flightRiskScore >= 40) topSignals.push(`Resignation Flight Signal (${flightRiskScore}%)`);
    if (compProb >= 0.4) topSignals.push(`Compensation Dissatisfaction (${Math.round(compProb * 100)}%)`);

    return {
      burnoutScore,
      flightRiskScore,
      topSignals,
      isAlert: burnoutScore >= 50 || flightRiskScore >= 50,
      engine: "distilbert-mnli-zero-shot",
    };
  } catch (err) {
    console.warn("[preTrainedRisk] Zero-shot inference error, falling back:", err?.message);
    const fallback = heuristicRiskExtraction(truncated);
    return {
      burnoutScore: Math.round(fallback.burnoutProbability * 100),
      flightRiskScore: Math.round(fallback.flightIntentProbability * 100),
      topSignals: fallback.isBurnoutAlert ? ["Burnout Detected"] : [],
      isAlert: fallback.isBurnoutAlert || fallback.isFlightAlert,
      engine: "heuristic-fallback",
    };
  }
}
