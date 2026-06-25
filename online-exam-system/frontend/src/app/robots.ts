import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Exam-taking and result pages are dynamic & user-specific — keep
        // them out of search indexes.
        disallow: ['/exams/*/take', '/exams/*/result', '/history', '/login', '/register'],
      },
    ],
    sitemap: '/sitemap.xml',
  };
}
