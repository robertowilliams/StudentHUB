import { req } from "./_request.js";

export async function listFriends(userId) {
  return req("GET", `/users/${userId}/friends`);
}

export async function getPublicUser(userId) {
  return req("GET", `/users/${userId}/public`);
}

export async function addFriend(targetId) {
  return req("POST", `/friends/add/${targetId}`);
}
