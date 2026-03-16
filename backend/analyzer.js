import * as cheerio from 'cheerio';
import fetch from 'node-fetch';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function fetchPage(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; GeoPilot/1.0; +https://geopilot.ai)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    return await res.text();
  } finally {
    clearTimeout(timeout);
  }
}

function extractContent(html) {
  const $ = cheerio.load(html);

  const title = $('title').text().trim();
  const metaDescription = $('meta[name="description"]').attr('content') || '';
  const ogDescription = $('meta[property="og:description"]').attr('content') || '';

  const headings = [];
  $('h1, h2, h3').each((_, el) => {
    const text = $(el).text().trim();
    if (text) headings.push(`${el.tagName.toUpperCase()}: ${text}`);
  });

  // FAQ detection
  const faqSections = [];
  $('[itemtype*="FAQPage"], [class*="faq"], [id*="faq"]').each((_, el) => {
    faqSections.push($(el).text().trim().slice(0, 300));
  });
  // Also look for Q&A patterns
  $('details, [class*="accordion"], [class*="question"]').each((_, el) => {
    const text = $(el).text().trim();
    if (text) faqSections.push(text.slice(0, 200));
  });

  // Structured data
  const structuredData = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const json = JSON.parse($(el).html());
      structuredData.push(JSON.stringify(json).slice(0, 500));
    } catch { /* ignore malformed JSON */ }
  });

  // Main body text (limited)
  $('script, style, nav, footer, header').remove();
  const bodyText = $('body').text().replace(/\s+/g, ' ').trim().slice(0, 2000);

  return {
    title,
    metaDescription: metaDescription || ogDescription,
    headings: headings.slice(0, 20),
    faqSections: faqSections.slice(0, 5),
    structuredData: structuredData.slice(0, 3),
    bodyText,
  };
}

async function scoreWithOpenAI(content, url, industry) {
  const industryContext = industry ? ` The website is in the ${industry} industry.` : '';

  const prompt = `Analyze this website for Generative Engine Optimization (GEO). Score it 0-100 on AI search visibility.${industryContext}

Website URL: ${url}

Extracted content:
Title: ${content.title}
Meta Description: ${content.metaDescription}
Headings: ${content.headings.join(' | ')}
FAQ Sections Found: ${content.faqSections.length > 0 ? content.faqSections.join('\n---\n') : 'None detected'}
Structured Data (JSON-LD): ${content.structuredData.length > 0 ? content.structuredData.join('\n') : 'None found'}
Body Text Sample: ${content.bodyText}

Check for:
1) Structured data/schema markup (JSON-LD, microdata)
2) FAQ content that AI can cite
3) Entity clarity (clear brand/product/service descriptions)
4) Citation-worthy facts, stats, or data points
5) Conversational content style suited for AI-generated answers

Respond ONLY with valid JSON in this exact format:
{"score": <number 0-100>, "issues": ["<issue 1>", "<issue 2>", "<issue 3>"], "recommendations": ["<rec 1>", "<rec 2>", "<rec 3>", "<rec 4>", "<rec 5>"]}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    response_format: { type: 'json_object' },
  });

  const raw = response.choices[0].message.content;
  const parsed = JSON.parse(raw);

  if (typeof parsed.score !== 'number' || !Array.isArray(parsed.issues) || !Array.isArray(parsed.recommendations)) {
    throw new Error('Invalid response structure from AI');
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(parsed.score))),
    issues: parsed.issues.slice(0, 5),
    recommendations: parsed.recommendations.slice(0, 5),
  };
}

export async function analyzeUrl(url, industry) {
  const html = await fetchPage(url);
  const content = extractContent(html);
  const analysis = await scoreWithOpenAI(content, url, industry);

  return {
    url,
    industry: industry || null,
    ...analysis,
    extractedData: {
      title: content.title,
      metaDescription: content.metaDescription,
      headingsCount: content.headings.length,
      faqSectionsFound: content.faqSections.length,
      structuredDataFound: content.structuredData.length,
    },
    analyzedAt: new Date().toISOString(),
  };
}
