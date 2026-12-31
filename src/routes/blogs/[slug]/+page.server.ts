import { error } from '@sveltejs/kit';
import { getAllPosts, getPost } from '$lib/utils/blog';
import type { PageServerLoad } from './$types';

export const prerender = true;

export const entries = async () => {
  const posts = await getAllPosts();
  return posts.map(post => ({ slug: post.slug }));
};

export const load: PageServerLoad = async ({ params }) => {
  const post = await getPost(params.slug);

  if (!post) {
    throw error(404, 'Post not found');
  }

  return {
    post
  };
};
