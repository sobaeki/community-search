export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const { q } = req.query;
  if (!q) return res.status(400).json({ error: '검색어를 입력해주세요.' });

  const API_KEY = process.env.SERPER_API_KEY;

  const sites = [
    { name: '디시인사이드', domain: 'dcinside.com' },
    { name: 'FM코리아', domain: 'fmkorea.com' },
    { name: '뽐뿌', domain: 'ppomppu.co.kr' },
    { name: '더쿠', domain: 'theqoo.net' },
    { name: '클리앙', domain: 'clien.net' },
  ];

  try {
    const results = await Promise.allSettled(
      sites.map(async (site) => {
        const response = await fetch('https://google.serper.dev/search', {
          method: 'POST',
          headers: {
            'X-API-KEY': API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            q: `site:${site.domain} ${q}`,
            num: 5,
            gl: 'kr',
            hl: 'ko',
          }),
        });

        const data = await response.json();

        if (data.error) return { site: site.name, items: [], error: data.error };

        const items = (data.organic || []).map((item) => ({
          title: item.title,
          link: item.link,
          snippet: item.snippet || '',
        }));

        return { site: site.name, items };
      })
    );

    const output = results.map((r) =>
      r.status === 'fulfilled' ? r.value : { site: '알 수 없음', items: [], error: '요청 실패' }
    );

    return res.status(200).json({ results: output });
  } catch (err) {
    return res.status(500).json({ error: '서버 오류가 발생했습니다.' });
  }
}
