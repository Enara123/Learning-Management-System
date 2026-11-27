const MASTERY_THRESHOLD = 0.95;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/**
 * Maps a 1..5 question complexity rating onto an IRT difficulty parameter b in [-2, 2].
 */
function complexityToDifficulty(complexity = 3) {
  const numeric = Number(complexity);
  const clamped = Number.isFinite(numeric) ? clamp(Math.round(numeric), 1, 5) : 3;
  return clamped - 3; // 1 -> -2, 2 -> -1, 3 -> 0, 4 -> +1, 5 -> +2
}

/**
 * Scales internal BKT mastery probability against MASTERY_THRESHOLD (0.95) for UI display.
 */
function scaleDisplayMastery(probMastery) {
  return clamp(Number(probMastery || 0) / MASTERY_THRESHOLD, 0, 1);
}

/**
 * 3-Parameter Logistic (3PL) Item Response Theory probability of a correct answer.
 */
function predictCorrectProb(
  theta = 0,
  difficulty = 0,
  discrimination = 1.0,
  guessing = 0.25
) {
  const exponent = -discrimination * (theta - difficulty);
  return guessing + (1 - guessing) / (1 + Math.exp(exponent));
}

/**
 * 3PL Fisher Information at ability theta for optimal item matching.
 */
function itemInformation(
  theta = 0,
  difficulty = 0,
  discrimination = 1.0,
  guessing = 0.25
) {
  const p = predictCorrectProb(theta, difficulty, discrimination, guessing);
  const q = 1 - p;
  if (p <= guessing || q <= 0) return 0;
  const num =
    discrimination *
    discrimination *
    Math.pow(p - guessing, 2) *
    q;
  const den = Math.pow(1 - guessing, 2) * p;
  return den > 0 ? num / den : 0;
}

/**
 * OATutor-style Bayesian Knowledge Tracing update with complexity weighting and slow-response dampening.
 */
function updateBKT(
  prior = 0.3,
  isCorrect = false,
  complexity = 3,
  responseTimeMs = 15000,
  params = {}
) {
  const level = clamp(Number(complexity) || 3, 1, 5);
  const baseGuess = params.probGuess ?? 0.25;
  const baseSlip = params.probSlip ?? 0.12;
  const baseTransit = params.probTransit ?? 0.14;

  // Harder questions are harder to guess; easier questions are less likely to be slipped
  const probGuess = clamp(baseGuess - (level - 3) * 0.03, 0.1, 0.35);
  const probSlip = clamp(baseSlip + (level - 3) * 0.02, 0.05, 0.25);

  // Correctly solving harder items conveys slightly more learning gain; very slow responses dampen transit
  let probTransit = clamp(baseTransit + (level - 3) * 0.02, 0.06, 0.25);
  if (Number(responseTimeMs) > 45000) {
    probTransit *= 0.7;
  }

  const pKnown = clamp(Number(prior) || 0.3, 0.01, 0.99);
  let pGivenObs;

  if (isCorrect) {
    const pCorrectGivenKnown = 1 - probSlip;
    const pCorrectGivenNotKnown = probGuess;
    const pCorrect =
      pCorrectGivenKnown * pKnown + pCorrectGivenNotKnown * (1 - pKnown);
    pGivenObs = pCorrect > 0 ? (pCorrectGivenKnown * pKnown) / pCorrect : pKnown;
  } else {
    const pIncorrectGivenKnown = probSlip;
    const pIncorrectGivenNotKnown = 1 - probGuess;
    const pIncorrect =
      pIncorrectGivenKnown * pKnown + pIncorrectGivenNotKnown * (1 - pKnown);
    pGivenObs =
      pIncorrect > 0 ? (pIncorrectGivenKnown * pKnown) / pIncorrect : pKnown;
  }

  const updated = pGivenObs + (1 - pGivenObs) * probTransit;
  return clamp(updated, 0.01, 0.99);
}

/**
 * 25-point Expected A Posteriori (EAP) ability estimation on [-3, 3] using 3PL IRT.
 */
function estimateThetaEAP(priorTheta = 0, priorSe = 1.5, observations = []) {
  const safePriorTheta = clamp(Number(priorTheta) || 0, -3, 3);
  const safePriorSe = clamp(Number(priorSe) || 1.5, 0.25, 2.5);

  if (!Array.isArray(observations) || observations.length === 0) {
    return { theta: safePriorTheta, seMeasurement: safePriorSe };
  }

  const points = 25;
  const minT = -3;
  const maxT = 3;
  const step = (maxT - minT) / (points - 1);
  const grid = [];
  const weights = [];
  let weightSum = 0;

  for (let i = 0; i < points; i++) {
    const t = minT + i * step;
    grid.push(t);
    const z = (t - safePriorTheta) / safePriorSe;
    let logW = -0.5 * z * z;

    for (const obs of observations) {
      const b = complexityToDifficulty(obs.complexity);
      const p = clamp(predictCorrectProb(t, b, 1.0, 0.25), 1e-6, 1 - 1e-6);
      logW += obs.isCorrect ? Math.log(p) : Math.log(1 - p);
    }
    weights.push(logW);
  }

  const maxLogW = Math.max(...weights);
  const expWeights = weights.map((lw) => {
    const w = Math.exp(lw - maxLogW);
    weightSum += w;
    return w;
  });

  if (weightSum <= 0 || !Number.isFinite(weightSum)) {
    return { theta: safePriorTheta, seMeasurement: safePriorSe };
  }

  let mean = 0;
  for (let i = 0; i < points; i++) {
    mean += grid[i] * (expWeights[i] / weightSum);
  }

  let variance = 0;
  for (let i = 0; i < points; i++) {
    const diff = grid[i] - mean;
    variance += diff * diff * (expWeights[i] / weightSum);
  }

  return {
    theta: clamp(Number(mean.toFixed(4)), -3, 3),
    seMeasurement: clamp(Number(Math.sqrt(variance).toFixed(4)), 0.15, 2.5),
  };
}

/**
 * FSRS forgetting-curve retrievability at elapsedDays given memory stabilityDays.
 */
function computeRetrievability(stabilityDays = 1, elapsedDays = 0) {
  const s = Math.max(Number(stabilityDays) || 0.1, 0.1);
  const t = Math.max(Number(elapsedDays) || 0, 0);
  return Math.pow(1 + t / (9 * s), -1);
}

/**
 * FSRS-inspired spaced repetition state update for a topic.
 */
function updateSpacedRepetition(
  fsrsState = {},
  isCorrect = false,
  responseTimeMs = 15000,
  now = new Date()
) {
  const currentTime = now instanceof Date ? now : new Date(now);
  const prevStability = Math.max(Number(fsrsState.stability) || 1, 0.5);
  const prevDifficulty = clamp(Number(fsrsState.difficulty) || 5, 1, 10);
  const prevReps = Number(fsrsState.reps) || 0;
  const prevLapses = Number(fsrsState.lapses) || 0;

  let stability;
  let difficulty;
  let reps = prevReps;
  let lapses = prevLapses;
  let dueDate;

  if (isCorrect) {
    reps += 1;
    const isSlow = Number(responseTimeMs) > 30000;
    const factor = isSlow ? 1.35 : 2.1 - (prevDifficulty - 1) * 0.08;
    stability = clamp(Number((prevStability * Math.max(factor, 1.15)).toFixed(2)), 0.5, 180);
    difficulty = clamp(Number((prevDifficulty - (isSlow ? 0.1 : 0.35)).toFixed(2)), 1, 10);
    dueDate = new Date(currentTime.getTime() + stability * 24 * 60 * 60 * 1000);
  } else {
    lapses += 1;
    stability = prevLapses >= 2 ? 0.5 : 0.75;
    difficulty = clamp(Number((prevDifficulty + 0.7).toFixed(2)), 1, 10);
    // Immediately due for targeted remediation
    dueDate = new Date(currentTime.getTime());
  }

  return {
    stability,
    difficulty,
    reps,
    lapses,
    lastReviewedAt: currentTime,
    dueDate,
  };
}

/**
 * Khan-style bidirectional mastery tiers.
 */
function classifyTier(probMastery, attempts = 0) {
  if (!attempts || attempts <= 0) return "Not Started";
  if (probMastery >= 0.85) return "Mastered";
  if (probMastery >= 0.65) return "Proficient";
  if (probMastery >= 0.4) return "Familiar";
  return "Attempted";
}

/**
 * Buckets a topic into strong / developing / weak.
 */
function classifyStrength(probMastery) {
  if (probMastery >= 0.75) return "strong";
  if (probMastery >= 0.45) return "developing";
  return "weak";
}

/**
 * Combines accuracy and response speed to distinguish fluent mastery from fragile or careless answers.
 */
function classifyFluency(accuracy = 0, avgResponseTimeMs = 0) {
  const isFast = Number(avgResponseTimeMs) <= 25000;
  if (accuracy >= 0.7 && isFast) return "fluent";
  if (accuracy >= 0.7 && !isFast) return "fragile";
  if (accuracy < 0.45 && isFast) return "careless";
  if (accuracy < 0.45 && !isFast) return "gap";
  return "developing";
}

/**
 * Hake's normalized learning gain: (current - baseline) / (1 - baseline).
 */
function computeNormalizedGain(baseline, current) {
  if (baseline === null || baseline === undefined || Number.isNaN(Number(baseline))) {
    return 0;
  }
  const b = clamp(Number(baseline), 0, 1);
  const c = clamp(Number(current), 0, 1);
  if (b >= 0.99) {
    return c >= b ? 0 : Number((c - b).toFixed(4));
  }
  return Number(((c - b) / (1 - b)).toFixed(4));
}

function linearSlope(values = []) {
  if (!Array.isArray(values) || values.length < 2) return 0;
  const n = values.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    const x = i;
    const y = Number(values[i]) || 0;
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  }
  const denom = n * sumXX - sumX * sumX;
  return denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
}

/**
 * Generates predictive exam readiness, risk score/level, strong vs. weak topics, and recommended action.
 */
function predictStudentOutcome(skillStates = [], recentAttemptPercentages = [], now = new Date()) {
  const currentTime = now instanceof Date ? now : new Date(now);
  const activeStates = skillStates.filter((s) => (s.attempts || 0) > 0);
  const scoreTrendSlope = Number(linearSlope(recentAttemptPercentages).toFixed(2));

  const strongTopics = [];
  const developingTopics = [];
  const weakTopics = [];
  const dueTopics = [];

  for (const state of activeStates) {
    const strength = state.strengthStatus || classifyStrength(state.probMastery);
    if (strength === "strong") strongTopics.push(state.topic);
    else if (strength === "weak") weakTopics.push(state.topic);
    else developingTopics.push(state.topic);

    if (state.fsrs?.dueDate && new Date(state.fsrs.dueDate) <= currentTime) {
      dueTopics.push(state.topic);
    }
  }

  let predictedScorePct = 0;
  if (activeStates.length > 0) {
    const avgIrt =
      activeStates.reduce(
        (sum, s) => sum + predictCorrectProb(s.theta || 0, 0, 1.0, 0.25),
        0
      ) / activeStates.length;
    const avgBkt =
      activeStates.reduce((sum, s) => sum + (s.probMastery || 0), 0) /
      activeStates.length;
    predictedScorePct = Math.round(
      clamp((0.5 * avgIrt + 0.5 * avgBkt) * 100, 0, 100)
    );
  } else if (recentAttemptPercentages.length > 0) {
    const avg =
      recentAttemptPercentages.reduce((a, b) => a + b, 0) /
      recentAttemptPercentages.length;
    predictedScorePct = Math.round(clamp(avg, 0, 100));
  }

  const weakRatio =
    activeStates.length > 0 ? weakTopics.length / activeStates.length : 0;
  const avgMastery =
    activeStates.length > 0
      ? activeStates.reduce((sum, s) => sum + (s.probMastery || 0), 0) /
        activeStates.length
      : 0.5;

  // Risk increases when predicted score is near/below 40% pass bar, weak topics dominate, or scores trend down
  const passShortfall = Math.max(0, 60 - predictedScorePct);
  const trendPenalty = scoreTrendSlope < 0 ? Math.min(20, Math.abs(scoreTrendSlope) * 1.5) : 0;
  const rawRisk =
    passShortfall * 0.85 +
    weakRatio * 35 +
    (1 - avgMastery) * 20 +
    trendPenalty;

  const riskScore =
    activeStates.length === 0 && recentAttemptPercentages.length === 0
      ? 50
      : Math.round(clamp(rawRisk, 0, 100));

  let riskLevel = "low";
  if (riskScore >= 60 || (activeStates.length > 0 && predictedScorePct < 45)) {
    riskLevel = "high";
  } else if (riskScore >= 35 || predictedScorePct < 65) {
    riskLevel = "medium";
  }

  let recommendedAction = "Take a Diagnostic Baseline Quiz to map your strong and weak topics.";
  if (activeStates.length > 0) {
    if (weakTopics.length > 0) {
      recommendedAction = `Focus on weak topics (${weakTopics.slice(0, 2).join(", ")}) with a Targeted Remediation Drill, then run a Retest.`;
    } else if (dueTopics.length > 0) {
      recommendedAction = `Topics due for spaced-repetition check (${dueTopics.slice(0, 2).join(", ")}). Run a Retest to verify retention.`;
    } else if (developingTopics.length > 0) {
      recommendedAction = `Good foundation! Push developing topics (${developingTopics.slice(0, 2).join(", ")}) to Mastered.`;
    } else {
      recommendedAction = "All attempted topics are Strong! Challenge yourself with higher-complexity standard practice.";
    }
  }

  return {
    predictedScorePct,
    scoreTrendSlope,
    riskScore,
    riskLevel,
    strongTopics,
    developingTopics,
    weakTopics,
    dueTopics,
    recommendedAction,
  };
}

function fisherYatesShuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Selects up to `count` questions tailored to the requested mode:
 * diagnostic | remediate | retest | standard
 */
function selectAdaptiveQuestions({
  allQuestions = [],
  skillStates = [],
  answeredQuestionIds = [],
  mode = "standard",
  focusTopics = [],
  count = 10,
  now = new Date(),
}) {
  const currentTime = now instanceof Date ? now : new Date(now);
  const safeCount = clamp(Number(count) || 10, 1, 30);

  const activeQuestions = allQuestions.filter(
    (q) => String(q.status || "Active").toLowerCase() !== "hidden"
  );

  if (activeQuestions.length === 0) {
    return { selectedQuestions: [], targetTopics: [], mode };
  }

  const answeredSet = new Set((answeredQuestionIds || []).map(String));
  const stateByTopic = new Map(
    skillStates.map((s) => [s.topic || "General", s])
  );

  const normalizeTopic = (q) => (q.topic && String(q.topic).trim()) || "General";

  // Helper to rank candidate questions by IRT closeness to student's topic theta (or scaffold low complexity)
  const rankForTopic = (questions, topicState) => {
    const mastery = topicState?.probMastery ?? 0.3;
    const theta = topicState?.theta ?? 0;
    const targetB = mastery < 0.35 ? -1.2 : theta;

    return fisherYatesShuffle(questions).sort((a, b) => {
      const diffA = Math.abs(complexityToDifficulty(a.complexity) - targetB);
      const diffB = Math.abs(complexityToDifficulty(b.complexity) - targetB);
      return diffA - diffB;
    });
  };

  const selected = [];
  const selectedIds = new Set();
  const addQuestion = (q) => {
    const id = String(q._id);
    if (!selectedIds.has(id) && selected.length < safeCount) {
      selectedIds.add(id);
      selected.push(q);
      return true;
    }
    return false;
  };

  if (mode === "diagnostic") {
    const byTopic = new Map();
    for (const q of activeQuestions) {
      const t = normalizeTopic(q);
      if (!byTopic.has(t)) byTopic.set(t, []);
      byTopic.get(t).push(q);
    }

    const topicLists = [...byTopic.entries()].map(([topic, qs]) => ({
      topic,
      qs: fisherYatesShuffle(qs).sort((a, b) => {
        const unseenA = answeredSet.has(String(a._id)) ? 1 : 0;
        const unseenB = answeredSet.has(String(b._id)) ? 1 : 0;
        if (unseenA !== unseenB) return unseenA - unseenB;
        return (
          Math.abs((Number(a.complexity) || 3) - 2.5) -
          Math.abs((Number(b.complexity) || 3) - 2.5)
        );
      }),
    }));

    let madeProgress = true;
    while (selected.length < safeCount && madeProgress) {
      madeProgress = false;
      for (const bucket of topicLists) {
        if (selected.length >= safeCount) break;
        const nextQ = bucket.qs.shift();
        if (nextQ && addQuestion(nextQ)) {
          madeProgress = true;
        }
      }
    }

    return {
      selectedQuestions: selected,
      targetTopics: [...byTopic.keys()],
      mode,
    };
  }

  if (mode === "remediate" || mode === "retest") {
    const allTopics = [...new Set(activeQuestions.map(normalizeTopic))];
    const focusSet = new Set(
      (focusTopics || []).map((t) => String(t).trim()).filter(Boolean)
    );

    const prioritizedTopics = allTopics
      .filter((t) => (focusSet.size > 0 ? focusSet.has(t) : true))
      .sort((tA, tB) => {
        const sA = stateByTopic.get(tA);
        const sB = stateByTopic.get(tB);
        const dueA =
          sA?.fsrs?.dueDate && new Date(sA.fsrs.dueDate) <= currentTime ? 1 : 0;
        const dueB =
          sB?.fsrs?.dueDate && new Date(sB.fsrs.dueDate) <= currentTime ? 1 : 0;
        if (mode === "retest" && dueA !== dueB) return dueB - dueA;
        const mA = sA?.probMastery ?? 0.3;
        const mB = sB?.probMastery ?? 0.3;
        return mA - mB;
      });

    const weakTopics = prioritizedTopics.filter((t) => {
      const m = stateByTopic.get(t)?.probMastery ?? 0.3;
      return focusSet.size > 0 ? true : m < 0.75;
    });
    const weakTargetTopics =
      weakTopics.length > 0 ? weakTopics : prioritizedTopics;
    const strongTopics = allTopics.filter((t) => !weakTargetTopics.includes(t));

    if (mode === "remediate") {
      const weakQuota = Math.max(1, Math.round(safeCount * 0.7));
      const missedQuota = Math.round(safeCount * 0.2);

      // 1. ~70% weak-topic IRT-matched questions (unseen preferred first)
      for (const topic of weakTargetTopics) {
        if (selected.length >= weakQuota) break;
        const topicState = stateByTopic.get(topic);
        const pool = rankForTopic(
          activeQuestions.filter((q) => normalizeTopic(q) === topic),
          topicState
        ).sort((a, b) => {
          const unseenA = answeredSet.has(String(a._id)) ? 1 : 0;
          const unseenB = answeredSet.has(String(b._id)) ? 1 : 0;
          return unseenA - unseenB;
        });
        for (const q of pool) {
          if (selected.length >= weakQuota) break;
          addQuestion(q);
        }
      }

      // 2. ~20% previously missed questions from weak/target topics
      const missedIds = new Set(
        weakTargetTopics.flatMap((t) =>
          (stateByTopic.get(t)?.missedQuestionIds || []).map(String)
        )
      );
      const missedPool = fisherYatesShuffle(
        activeQuestions.filter((q) => missedIds.has(String(q._id)))
      );
      let missedAdded = 0;
      for (const q of missedPool) {
        if (missedAdded >= missedQuota || selected.length >= safeCount) break;
        if (addQuestion(q)) missedAdded += 1;
      }

      // 3. ~10% strong-topic reinforcement (unseen preferred)
      const strongPool = fisherYatesShuffle(
        activeQuestions.filter((q) => strongTopics.includes(normalizeTopic(q)))
      ).sort((a, b) => {
        const unseenA = answeredSet.has(String(a._id)) ? 1 : 0;
        const unseenB = answeredSet.has(String(b._id)) ? 1 : 0;
        return unseenA - unseenB;
      });
      for (const q of strongPool) {
        if (selected.length >= safeCount) break;
        addQuestion(q);
      }

      // 4. Fill any remaining slots from remaining weak or active questions
      for (const topic of [...weakTargetTopics, ...allTopics]) {
        if (selected.length >= safeCount) break;
        const pool = rankForTopic(
          activeQuestions.filter((q) => normalizeTopic(q) === topic),
          stateByTopic.get(topic)
        );
        for (const q of pool) {
          if (selected.length >= safeCount) break;
          addQuestion(q);
        }
      }

      return {
        selectedQuestions: selected,
        targetTopics: weakTargetTopics,
        mode,
      };
    }

    // mode === "retest": prioritize unseen questions in weak/due topics to verify improvement
    for (const topic of weakTargetTopics) {
      if (selected.length >= safeCount) break;
      const topicState = stateByTopic.get(topic);
      const unseenInTopic = rankForTopic(
        activeQuestions.filter(
          (q) =>
            normalizeTopic(q) === topic && !answeredSet.has(String(q._id))
        ),
        topicState
      );
      for (const q of unseenInTopic) {
        if (selected.length >= safeCount) break;
        addQuestion(q);
      }
    }

    // Fallback to previously missed/seen questions in target topics if unseen bank is exhausted
    for (const topic of [...weakTargetTopics, ...allTopics]) {
      if (selected.length >= safeCount) break;
      const pool = rankForTopic(
        activeQuestions.filter((q) => normalizeTopic(q) === topic),
        stateByTopic.get(topic)
      );
      for (const q of pool) {
        if (selected.length >= safeCount) break;
        addQuestion(q);
      }
    }

    return {
      selectedQuestions: selected,
      targetTopics: weakTargetTopics,
      mode,
    };
  }

  // mode === "standard": unseen active questions shuffled with Fisher-Yates
  const unseen = fisherYatesShuffle(
    activeQuestions.filter((q) => !answeredSet.has(String(q._id)))
  );
  for (const q of unseen) {
    if (selected.length >= safeCount) break;
    addQuestion(q);
  }

  return {
    selectedQuestions: selected,
    targetTopics: [...new Set(selected.map(normalizeTopic))],
    mode: "standard",
  };
}

module.exports = {
  MASTERY_THRESHOLD,
  clamp,
  complexityToDifficulty,
  scaleDisplayMastery,
  predictCorrectProb,
  itemInformation,
  updateBKT,
  estimateThetaEAP,
  computeRetrievability,
  updateSpacedRepetition,
  classifyTier,
  classifyStrength,
  classifyFluency,
  computeNormalizedGain,
  linearSlope,
  predictStudentOutcome,
  fisherYatesShuffle,
  selectAdaptiveQuestions,
};
