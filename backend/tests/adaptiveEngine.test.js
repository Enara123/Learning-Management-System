const test = require("node:test");
const assert = require("node:assert/strict");

const {
  MASTERY_THRESHOLD,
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
  predictStudentOutcome,
  selectAdaptiveQuestions,
} = require("../services/adaptiveEngine");

test("complexityToDifficulty maps 1..5 to [-2..2] and clamps out-of-range inputs", () => {
  assert.equal(complexityToDifficulty(1), -2);
  assert.equal(complexityToDifficulty(3), 0);
  assert.equal(complexityToDifficulty(5), 2);
  assert.equal(complexityToDifficulty(0), -2);
  assert.equal(complexityToDifficulty(99), 2);
});

test("scaleDisplayMastery reaches 1.0 at MASTERY_THRESHOLD (0.95)", () => {
  assert.equal(scaleDisplayMastery(MASTERY_THRESHOLD), 1);
  assert.equal(scaleDisplayMastery(0), 0);
  assert.ok(scaleDisplayMastery(0.475) > 0.49 && scaleDisplayMastery(0.475) < 0.51);
});

test("3PL IRT predictCorrectProb & itemInformation behave monotonically", () => {
  const lowProb = predictCorrectProb(-2, 1, 1.0, 0.25);
  const midProb = predictCorrectProb(0, 0, 1.0, 0.25);
  const highProb = predictCorrectProb(2, -1, 1.0, 0.25);

  assert.ok(lowProb >= 0.25 && lowProb < midProb);
  assert.ok(midProb < highProb && highProb <= 1);
  assert.ok(itemInformation(0, 0, 1.0, 0.25) > 0);
});

test("updateBKT increases mastery on correct answer and decreases on incorrect answer", () => {
  const start = 0.3;
  const afterCorrect = updateBKT(start, true, 3, 12000);
  const afterWrong = updateBKT(start, false, 2, 12000);
  const afterSlowCorrect = updateBKT(start, true, 3, 60000);

  assert.ok(afterCorrect > start);
  assert.ok(afterWrong < start);
  assert.ok(afterCorrect >= afterSlowCorrect);
  assert.ok(afterCorrect <= 0.99 && afterWrong >= 0.01);
});

test("estimateThetaEAP shifts theta upward for correct responses and shrinks SE", () => {
  const resUp = estimateThetaEAP(0, 1.5, [
    { complexity: 3, isCorrect: true },
    { complexity: 4, isCorrect: true },
    { complexity: 5, isCorrect: true },
  ]);
  const resDown = estimateThetaEAP(0, 1.5, [
    { complexity: 1, isCorrect: false },
    { complexity: 2, isCorrect: false },
  ]);

  assert.ok(resUp.theta > 0);
  assert.ok(resUp.seMeasurement < 1.5);
  assert.ok(resDown.theta < 0);
});

test("FSRS spaced repetition schedules future dueDate on success and immediate dueDate on lapse", () => {
  const now = new Date("2026-01-01T00:00:00Z");
  const passed = updateSpacedRepetition(
    { stability: 2, difficulty: 5, reps: 1, lapses: 0 },
    true,
    10000,
    now
  );
  assert.ok(passed.stability > 2);
  assert.ok(passed.dueDate.getTime() > now.getTime());
  assert.ok(computeRetrievability(passed.stability, 0) === 1);
  assert.ok(computeRetrievability(passed.stability, 30) < 1);

  const failed = updateSpacedRepetition(passed, false, 40000, now);
  assert.equal(failed.lapses, 1);
  assert.ok(failed.stability < passed.stability);
  assert.equal(failed.dueDate.getTime(), now.getTime());
});

test("tier, strength, fluency, and normalized gain edge cases", () => {
  assert.equal(classifyTier(0.9, 0), "Not Started");
  assert.equal(classifyTier(0.25, 2), "Attempted");
  assert.equal(classifyTier(0.5, 2), "Familiar");
  assert.equal(classifyTier(0.75, 3), "Proficient");
  assert.equal(classifyTier(0.9, 4), "Mastered");

  assert.equal(classifyStrength(0.8), "strong");
  assert.equal(classifyStrength(0.55), "developing");
  assert.equal(classifyStrength(0.3), "weak");

  assert.equal(classifyFluency(0.85, 10000), "fluent");
  assert.equal(classifyFluency(0.85, 40000), "fragile");
  assert.equal(classifyFluency(0.2, 10000), "careless");
  assert.equal(classifyFluency(0.2, 40000), "gap");

  assert.equal(computeNormalizedGain(null, 0.7), 0);
  assert.equal(computeNormalizedGain(0.4, 0.7), 0.5);
  assert.equal(computeNormalizedGain(0.99, 0.99), 0);
  assert.ok(computeNormalizedGain(0.99, 0.8) < 0);
});

test("selectAdaptiveQuestions excludes Hidden items and respects diagnostic/remediate/retest/standard modes", () => {
  const allQuestions = [
    { _id: "q1", topic: "Arrays", complexity: 2, status: "Active" },
    { _id: "q2", topic: "Arrays", complexity: 4, status: "Active" },
    { _id: "q3", topic: "Graphs", complexity: 1, status: "Active" },
    { _id: "q4", topic: "Graphs", complexity: 2, status: "Active" },
    { _id: "q5", topic: "Graphs", complexity: 3, status: "Active" },
    { _id: "q6", topic: "Graphs", complexity: 4, status: "Active" },
    { _id: "q7", topic: "DP", complexity: 2, status: "Hidden" },
    { _id: "q8", topic: "DP", complexity: 3, status: "Active" },
  ];

  // Diagnostic balances across visible topics and excludes Hidden q7
  const diag = selectAdaptiveQuestions({
    allQuestions,
    skillStates: [],
    answeredQuestionIds: [],
    mode: "diagnostic",
    count: 6,
  });
  assert.ok(!diag.selectedQuestions.some((q) => q._id === "q7"));
  const diagTopics = new Set(diag.selectedQuestions.map((q) => q.topic));
  assert.equal(diagTopics.size, 3);

  // Remediate targets weak topic (Graphs) and resurfaces missed question
  const skillStates = [
    { topic: "Arrays", probMastery: 0.88, theta: 1.5, attempts: 4, strengthStatus: "strong" },
    {
      topic: "Graphs",
      probMastery: 0.22,
      theta: -1.4,
      attempts: 3,
      strengthStatus: "weak",
      missedQuestionIds: ["q3"],
      fsrs: { dueDate: new Date("2025-12-01T00:00:00Z") },
    },
    { topic: "DP", probMastery: 0.82, theta: 1.0, attempts: 3, strengthStatus: "strong" },
  ];

  const rem = selectAdaptiveQuestions({
    allQuestions,
    skillStates,
    answeredQuestionIds: ["q3"],
    mode: "remediate",
    count: 4,
    now: new Date("2026-01-01T00:00:00Z"),
  });
  assert.ok(!rem.selectedQuestions.some((q) => q._id === "q7"));
  const graphCount = rem.selectedQuestions.filter((q) => q.topic === "Graphs").length;
  assert.ok(graphCount >= 2);

  // Retest prefers unseen questions in weak/due topic (Graphs)
  const retest = selectAdaptiveQuestions({
    allQuestions,
    skillStates,
    answeredQuestionIds: ["q3"],
    mode: "retest",
    count: 3,
    now: new Date("2026-01-01T00:00:00Z"),
  });
  assert.ok(retest.selectedQuestions.every((q) => q._id !== "q7"));
  assert.ok(retest.selectedQuestions.some((q) => q.topic === "Graphs" && q._id !== "q3"));

  // Standard excludes answered and hidden
  const std = selectAdaptiveQuestions({
    allQuestions,
    skillStates,
    answeredQuestionIds: ["q1", "q2", "q3"],
    mode: "standard",
    count: 10,
  });
  assert.equal(std.selectedQuestions.length, 4);
  assert.ok(!std.selectedQuestions.some((q) => ["q1", "q2", "q3", "q7"].includes(q._id)));
});

test("End-to-end diagnostic -> weak-side remediation -> retest proves mastery gain & lower risk", () => {
  // 1. Diagnostic baseline: Strong in OOP (all right), Weak in Recursion (all wrong)
  let oopMastery = 0.3;
  let recMastery = 0.3;
  for (let i = 0; i < 3; i++) {
    oopMastery = updateBKT(oopMastery, true, 3, 12000);
    recMastery = updateBKT(recMastery, false, 2, 35000);
  }
  const recBaseline = recMastery;

  const initialOutcome = predictStudentOutcome(
    [
      { topic: "OOP", probMastery: oopMastery, theta: 1.1, attempts: 3, strengthStatus: classifyStrength(oopMastery) },
      { topic: "Recursion", probMastery: recMastery, theta: -1.5, attempts: 3, strengthStatus: classifyStrength(recMastery) },
    ],
    [50]
  );
  assert.ok(initialOutcome.strongTopics.includes("OOP"));
  assert.ok(initialOutcome.weakTopics.includes("Recursion"));

  // 2. Student drills & retests Recursion and answers 4 questions correctly
  for (let i = 0; i < 4; i++) {
    recMastery = updateBKT(recMastery, true, i < 2 ? 2 : 3, 14000);
  }
  const gain = computeNormalizedGain(recBaseline, recMastery);
  assert.ok(gain > 0.5);

  const postOutcome = predictStudentOutcome(
    [
      { topic: "OOP", probMastery: oopMastery, theta: 1.1, attempts: 3, strengthStatus: classifyStrength(oopMastery) },
      { topic: "Recursion", probMastery: recMastery, theta: 0.9, attempts: 7, strengthStatus: classifyStrength(recMastery) },
    ],
    [50, 75, 90]
  );

  assert.ok(postOutcome.predictedScorePct > initialOutcome.predictedScorePct);
  assert.ok(postOutcome.riskScore < initialOutcome.riskScore);
  assert.equal(postOutcome.weakTopics.length, 0);
});
