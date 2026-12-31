<script lang="ts">
  import type { PageData } from './$types';
  import Markdown from "$lib/components/Markdown.svelte";
  import Giscus from "$lib/components/Giscus.svelte";

  const SITE_URL = 'https://hp77-creator.github.io';

  export let data: PageData;

  $: post = data.post;
  $: postUrl = `${SITE_URL}/blogs/${post.slug}`;
  $: pageTitle = `${post.title} | hp77's Blog`;
  $: ogImage = post.image
    ? post.image.startsWith('http')
      ? post.image
      : `${SITE_URL}${post.image.startsWith('/') ? '' : '/'}${post.image}`
    : undefined;

  // Generate structured data for the blog post
  $: structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    'headline': post.title,
    'description': post.description,
    'datePublished': post.date,
    'dateModified': post.date,
    ...(ogImage ? { 'image': ogImage } : {}),
    'author': {
      '@type': 'Person',
      'name': 'Himanshu Pandey'
    },
    'mainEntityOfPage': {
      '@type': 'WebPage',
      '@id': postUrl
    }
  };
  $: jsonLdTag = `<script type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, '\\u003c')}<\/script>`;
</script>

<svelte:head>
  <title>{pageTitle}</title>
  <meta name="title" content={pageTitle} />
  <meta name="description" content={post.description} />

  <!-- Open Graph / Facebook / LinkedIn -->
  <meta property="og:type" content="article" />
  <meta property="og:title" content={pageTitle} />
  <meta property="og:description" content={post.description} />
  <meta property="og:url" content={postUrl} />
  <meta property="og:site_name" content="hp77's Blog" />
  {#if ogImage}
    <meta property="og:image" content={ogImage} />
  {/if}
  <meta property="article:published_time" content={post.date} />
  <meta property="article:author" content="Himanshu Pandey" />
  {#if post.tags}
    {#each post.tags as tag}
      <meta property="article:tag" content={tag} />
    {/each}
  {/if}

  <!-- Twitter -->
  <meta name="twitter:card" content={ogImage ? 'summary_large_image' : 'summary'} />
  <meta name="twitter:site" content="@theboycalledhp" />
  <meta name="twitter:creator" content="@theboycalledhp" />
  <meta name="twitter:title" content={pageTitle} />
  <meta name="twitter:description" content={post.description} />
  {#if ogImage}
    <meta name="twitter:image" content={ogImage} />
  {/if}

  <!-- Additional Meta Tags -->
  <link rel="canonical" href={postUrl} />

  {@html jsonLdTag}
</svelte:head>

<article class="layout-md py-8" itemscope itemtype="https://schema.org/BlogPosting">
  <header class="mb-8">
    <h1 class="text-3xl font-bold mb-4" itemprop="headline">{post.title}</h1>
    <time datetime={post.date} itemprop="datePublished" class="text-neutral-500">
      {new Date(post.date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })}
    </time>
    {#if post.description}
      <p class="text-neutral-600 mt-2" itemprop="description">{post.description}</p>
    {/if}
  </header>

  <div class="prose prose-neutral max-w-none prose-headings:font-semibold prose-a:text-blue-600" itemprop="articleBody">
    <Markdown source={post.content} />
  </div>

  <Giscus />

  <footer class="mt-12 pt-8 border-t border-neutral-200">
    <a href="/blogs" class="text-blue-600 hover:underline">← Back to all posts</a>
  </footer>
</article>

<style>
  :global(.prose) {
    @apply text-neutral-800;
  }
  :global(.prose h1) {
    @apply text-3xl mt-8 mb-4;
  }
  :global(.prose h2) {
    @apply text-2xl mt-8 mb-4;
  }
  :global(.prose h3) {
    @apply text-xl mt-6 mb-3;
  }
  :global(.prose p) {
    @apply mb-4;
  }
  :global(.prose ul) {
    @apply list-disc pl-6 mb-4;
  }
  :global(.prose ol) {
    @apply list-decimal pl-6 mb-4;
  }
  :global(.prose li) {
    @apply mb-1;
  }
  :global(.prose a) {
    @apply text-blue-600 hover:underline;
  }
  :global(.prose code) {
    @apply bg-neutral-100 px-1.5 py-0.5 rounded text-sm;
  }
  :global(.prose pre) {
    @apply bg-neutral-100 p-4 rounded-lg mb-4 overflow-x-auto;
  }
  :global(.prose pre code) {
    @apply bg-transparent p-0;
  }
  :global(.prose blockquote) {
    @apply border-l-4 border-neutral-300 pl-4 italic;
  }
</style>
