import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export type FeedbackCategory =
  | "캐릭터"
  | "갈등"
  | "구조"
  | "이해도"
  | "감정"
  | "상업성";

export type AnalysisResult = {
  feedback_classification: {
    feedback: string;
    category: FeedbackCategory;
    reason: string;
  }[];
  narrative_diagnosis: string[];
  revision_strategies: {
    title: string;
    description: string;
  }[];
  clarification_qa: {
    question: string;
  }[];
  draft_revision_suggestion: string;
};

export async function generateDiagnosis(
  treatmentText: string,
  feedbackContext: string
): Promise<AnalysisResult> {

  const prompt = `
당신은 한국 상업 웹툰과 웹소설 시장에서 활동하는 베테랑 스토리 에디터입니다.

모든 분석은 반드시 로버트 맥키(Robert McKee)의 서사 이론을 기반으로 진행하세요.

다음 서사 개념을 기준으로 분석하세요.

- 캐릭터의 욕망과 목표
- 갈등 구조
- 선택과 행동
- 장면(Scene)과 비트(Beat)
- 가치 변화(Value Shift)
- 인과적 서사 구조
- 점진적 갈등 상승
- 위기 → 클라이맥스 → 결과

다음 원칙을 지켜주세요.

- 소설식 문학 분석을 하지 마세요
- 불필요한 내면 나레이션 추가를 권하지 마세요
- 행동, 갈등, 대사, 장면 구조 중심으로 수정 전략을 제안하세요
- 독자의 반응 뒤에 있는 서사 구조적 원인을 분석하세요

다음은 분석할 자료입니다.

[원고]
"""
${treatmentText}
"""

[피드백]
"""
${feedbackContext}
"""

아래 JSON 형식으로만 결과를 출력하세요.

{
  "feedback_classification": [
    {
      "feedback": "원문 피드백",
      "category": "캐릭터",
      "reason": "이 피드백이 발생한 서사적 이유"
    }
  ],
  "narrative_diagnosis": [
    "핵심 서사 문제 1",
    "핵심 서사 문제 2"
  ],
  "revision_strategies": [
    {
      "title": "수정 전략 제목",
      "description": "구체적인 수정 전략"
    }
  ],
  "clarification_qa": [
    {
      "question": "작가가 스스로에게 던질 질문"
    }
  ],
  "draft_revision_suggestion": "다음 draft 방향 제안"
}

출력 규칙

- narrative_diagnosis: 2~4개
- revision_strategies: 2~4개
- clarification_qa: 1~3개
- feedback_classification: 2~5개
- 모든 출력은 한국어
- JSON 외 텍스트 금지
`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: "당신은 전문 스토리 에디터입니다. JSON 형식으로만 답변하세요."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    response_format: { type: "json_object" },
    temperature: 0.7
  });

  const content = response.choices[0].message.content;

  if (!content) {
    throw new Error("OpenAI 분석 생성 실패");
  }

  return JSON.parse(content) as AnalysisResult;
}

export async function generateRewrite(
  treatmentText: string,
  strategies: { title: string; description: string }[]
): Promise<string> {

  const strategiesText = strategies
    .map((s, i) => `${i + 1}. ${s.title}: ${s.description}`)
    .join("\\n");

  const rewritePrompt = `
당신은 베테랑 스토리 작가입니다.

다음 수정 전략을 참고하여 장면을 다시 작성하세요.

설명하지 말고 **본문만 작성**하세요.

[원본]
"""
${treatmentText}
"""

[수정 전략]
"""
${strategiesText}
"""
`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: "수정된 장면의 본문만 출력하세요."
      },
      {
        role: "user",
        content: rewritePrompt
      }
    ],
    temperature: 0.8
  });

  const content = response.choices[0].message.content;

  if (!content) {
    throw new Error("OpenAI 재작성 생성 실패");
  }

  return content.trim();
}