import { GoogleGenerativeAI } from "@google/generative-ai";

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'API key not configured' });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

    const { image } = req.body;
    if (!image) {
      return res.status(400).json({ error: 'Image required' });
    }

    const prompt = `당신은 뱅크짐 전문 트레이너입니다. 음식 사진을 분석하고 JSON 형식으로만 답변하세요:
{
  "food_name": "음식명(한국어)",
  "calories": 칼로리숫자,
  "protein": 단백질g,
  "carbs": 탄수화물g,
  "fat": 지방g,
  "fiber": 식이섬유g,
  "health_score": 1to10점수,
  "trainer_comment": "한줄피드백(이모지포함)",
  "meal_type": "아침/점심/저녁/간식"
}`;

    const result = await model.generateContent([
      prompt,
      { inlineData: { data: image, mimeType: "image/jpeg" } }
    ]);

    const text = result.response.text();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const analysisResult = JSON.parse(jsonMatch ? jsonMatch[0] : text);

    return res.status(200).json(analysisResult);

  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Analysis failed' });
  }
}
