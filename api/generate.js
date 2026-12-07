export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: '허용되지 않은 요청 방식입니다.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: '서버에 API 키가 설정되지 않았습니다.' });
  }

  const { storeName, storeFeature, tone } = req.body || {};
  if (!storeName || !storeFeature) {
    return res.status(400).json({ error: '가게 이름과 홍보 내용을 모두 입력해 주세요.' });
  }

  const prompt = `
당신은 대한민국 자영업자 및 소상공인 전문 로컬 마케팅 카피라이터입니다.
아래 가게 정보를 바탕으로 실제 사장님이 직접 쓴 것처럼 자연스럽고 설득력 있는 홍보글 3가지를 작성해 주세요.

[가게 정보]
- 가게명/위치: ${storeName}
- 홍보 핵심 내용: ${storeFeature}
- 원하는 분위기: ${tone || '친근하고 따뜻한 동네 단골 가게 느낌'}

[작성 규칙]
1. 반드시 아래 JSON 형식으로만 응답하세요. 마크다운 코드블록 없이 순수 JSON만 출력하세요.
2. 네이버 블로그(blog): 지역명+업종 검색 키워드가 포함된 추천 제목 3개와, 사진 넣을 위치 안내([사진 가이드: ...])가 포함된 500자 내외의 본문을 작성하세요.
3. 인스타그램(insta): 시선을 끄는 첫 줄 후킹 문구, 가독성 좋은 줄바꿈 본문, 동네 상권 맞춤 해시태그 15개를 포함하세요.
4. 당근마켓(karrot): 동네 이웃에게 건네는 친근하고 간결한 비즈프로필 소식글(200자 내외)을 작성하세요.

{
  "blog": "네이버 블로그 원고 내용",
  "insta": "인스타그램 피드 내용",
  "karrot": "당근마켓 소식 내용"
}
`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite
:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.8,
            responseMimeType: 'application/json'
          }
        })
      }
    );

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error?.message || 'Gemini API 호출 실패');
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(rawText);

    return res.status(200).json(parsed);
  } catch (error) {
    return res.status(500).json({ error: '글 생성 중 오류가 발생했습니다: ' + error.message });
  }
}
