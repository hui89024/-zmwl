/**
 * 计算面试成绩
 * 各项满分：表达20 + 专业30 + 应变30 + 素养20 = 100分
 * 面试成绩 = 四项之和 * 0.7
 */
export function calculateInterviewTotal(scores) {
  const { expression_score, knowledge_score, adaptability_score, professionalism_score } = scores
  const total = expression_score + knowledge_score + adaptability_score + professionalism_score
  // 面试成绩 = 原始分 * 0.7，满分70分，保留两位小数
  return parseFloat((total * 0.7).toFixed(2))
}

/**
 * 计算综合成绩
 * 综合成绩 = 简历分 * 0.3 + 面试原始分 * 0.7
 * 简历满分30分，面试满分70分，综合满分100分
 */
export function calculateFinalScore(resumeScore, interviewRawScore) {
  // 简历分已经是百分制，需要 * 0.3
  const resumeWeighted = resumeScore * 0.3
  // 面试原始分是0-100分，需要 * 0.7
  const interviewWeighted = interviewRawScore * 0.7
  // 保留两位小数
  return parseFloat((resumeWeighted + interviewWeighted).toFixed(2))
}
