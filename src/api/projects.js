import { req } from "./_request.js";

export async function listProjects(userId) {
  return req("GET", `/users/${userId}/projects`);
}

export async function createProject(userId, fields) {
  return req("POST", `/users/${userId}/projects`, fields);
}

export async function updateProject(id, fields) {
  return req("PATCH", `/projects/${id}`, fields);
}

export async function deleteProject(id) {
  return req("DELETE", `/projects/${id}`);
}

// Fetch GitHub repo metadata via server proxy (avoids CORS, no auth needed client-side)
export async function fetchGitHubRepo(url) {
  return req("POST", `/github/fetch`, { url });
}
