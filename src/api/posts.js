import { req } from "./_request.js";

export async function listPosts(userId) {
  const qs = userId ? `?userId=${encodeURIComponent(userId)}` : "";
  return req("GET", `/posts${qs}`);
}

export async function createPost({ content, step }) {
  return req("POST", `/posts`, { content, step: step ?? null });
}

export async function toggleLike(postId) {
  return req("POST", `/posts/${postId}/like`);
}

export async function deletePost(postId) {
  return req("DELETE", `/posts/${postId}`);
}
