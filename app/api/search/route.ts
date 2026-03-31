import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { query } = await request.json();

    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    // Use DuckDuckGo instant answers API for web search
    const searchUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;

    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Alpha Chat App/1.0'
      }
    });

    if (!response.ok) {
      throw new Error('Search request failed');
    }

    const data = await response.json();

    // Format search results
    const results = [];

    // Add instant answer if available
    if (data.Answer) {
      results.push({
        title: 'Instant Answer',
        url: data.AnswerURL || '#',
        snippet: data.Answer,
        source: 'DuckDuckGo'
      });
    }

    // Add abstract if available
    if (data.Abstract) {
      results.push({
        title: data.Heading || 'Abstract',
        url: data.AbstractURL || '#',
        snippet: data.Abstract,
        source: 'DuckDuckGo'
      });
    }

    // Add related topics
    if (data.RelatedTopics && data.RelatedTopics.length > 0) {
      data.RelatedTopics.slice(0, 5).forEach((topic: any) => {
        if (topic.Text && topic.FirstURL) {
          results.push({
            title: topic.Text.split(' - ')[0] || 'Related Topic',
            url: topic.FirstURL,
            snippet: topic.Text,
            source: 'DuckDuckGo'
          });
        }
      });
    }

    // Fallback: Use web search if no instant answers
    if (results.length === 0) {
      // Use a simple web search API (you might want to replace this with a more robust service)
      const webSearchUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1`;

      const webResponse = await fetch(webSearchUrl);
      const webData = await webResponse.json();

      if (webData.RelatedTopics) {
        webData.RelatedTopics.slice(0, 3).forEach((topic: any) => {
          if (topic.Text && topic.FirstURL) {
            results.push({
              title: topic.Text.split(' - ')[0] || 'Search Result',
              url: topic.FirstURL,
              snippet: topic.Text,
              source: 'DuckDuckGo'
            });
          }
        });
      }
    }

    return NextResponse.json({
      results: results.slice(0, 5), // Limit to 5 results
      query
    });

  } catch (error) {
    console.error('Search API error:', error);
    return NextResponse.json(
      { error: 'Search failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}