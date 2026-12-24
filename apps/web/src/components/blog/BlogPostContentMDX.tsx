/**
 * Copyright (c) 2026 Xiro The Dev <lethanhtrung.trungle@gmail.com>
 *
 * Source Available License
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to:
 * - View and study the Software for educational purposes
 * - Fork this repository on GitHub for personal reference
 * - Share links to this repository
 *
 * THE FOLLOWING ARE PROHIBITED:
 * - Using the Software in production or commercial applications
 * - Copying substantial portions of the Software into other projects
 * - Distributing modified versions of the Software
 * - Removing or altering copyright notices
 *
 * For commercial licensing or usage permissions, contact: lethanhtrung.trungle@gmail.com
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
 */

import { getMDXComponents } from '@/app/mdx-components';
import { compileMarkdownToMDX } from '@/lib/mdx-compile';

interface BlogPostContentMDXProps {
  content: string;
}

/**
 * Blog post content renderer using MDX (RSC)
 * Compiles markdown to MDX with Shiki syntax highlighting
 * Uses compileMDX for RSC rendering
 */
export async function BlogPostContentMDX({ content }: BlogPostContentMDXProps) {
  if (!content) {
    console.warn('BlogPostContentMDX: No content provided');
    return null;
  }

  const components = getMDXComponents({});
  let mdxContent: Awaited<ReturnType<typeof compileMarkdownToMDX>> | null = null;
  let renderError: unknown = null;

  try {
    mdxContent = await compileMarkdownToMDX(content, components);
  } catch (error) {
    renderError = error;
  }

  if (renderError) {
    console.error('BlogPostContentMDX: Error rendering content', renderError);
    if (renderError instanceof Error) {
      console.error('Error details:', {
        message: renderError.message,
        stack: renderError.stack,
      });
    }
    return (
      <div className="prose prose-invert max-w-none">
        <div className="rounded-lg border border-red-500/50 bg-red-500/10 p-4 text-red-400">
          <p className="mb-2 font-semibold">Error rendering content:</p>
          <pre className="text-sm whitespace-pre-wrap">
            {renderError instanceof Error ? renderError.message : String(renderError)}
          </pre>
        </div>
        <div className="mt-4">
          <p className="text-wds-text/70 mb-2">Raw content (fallback):</p>
          <pre className="text-wds-text bg-wds-accent/5 rounded-lg p-4 text-sm whitespace-pre-wrap">
            {content.substring(0, 500)}
            {content.length > 500 ? '...' : ''}
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="prose prose-invert max-w-none [&_pre]:bg-transparent! [&_pre]:text-inherit! [&_pre_code]:text-inherit!">
      {mdxContent}
    </div>
  );
}
