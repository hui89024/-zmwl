export function calculateInterviewTotal(scores) {
  const { expression_score, knowledge_score, adaptability_score, professionalism_score } = scores
  return (expression_score + knowledge_score + adaptability_score + professionalism_score) / 4
}

export function calculateFinalScore(resumeScore, interviewAvg) {
  return resumeScore * 0.3 + interviewAvg * 0.7
}
