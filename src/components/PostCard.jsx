import { Heart, MessageCircle, Share2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import Avatar from "./Avatar.jsx";

export default function PostCard({ post, onLike }) {
  return (
    <article className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
      <header className="flex items-center gap-3 mb-3">
        <Avatar initials={post.author.initials} color={post.author.avatar_color} />
        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-100">
            {post.author.full_name}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
          </div>
        </div>
      </header>

      {/* Attached milestone step */}
      {post.step && (
        <div className="mb-3 flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5">
          <div
            className={`h-10 w-10 rounded-full ${post.step.color} flex items-center justify-center text-xl shrink-0 shadow-sm`}
          >
            {post.step.emoji}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                {post.step.title}
              </span>
              <span className="text-xs bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-600">
                {post.step.year}
              </span>
            </div>
            {post.step.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                {post.step.description}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Post text */}
      {post.content && (
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-800 dark:text-slate-200">
          {post.content}
        </p>
      )}

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-4">
        <span>
          {post.likes} {post.likes === 1 ? "like" : "likes"}
        </span>
        <span>{post.comments} comments</span>
      </div>

      <div className="grid grid-cols-3 mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800">
        <button
          onClick={() => onLike?.(post)}
          className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${
            post.liked_by_me ? "text-red-500" : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <Heart className="h-6 w-6" fill={post.liked_by_me ? "currentColor" : "none"} />
          Like
        </button>
        <button className="flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
          <MessageCircle className="h-6 w-6" />
          Comment
        </button>
        <button className="flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
          <Share2 className="h-6 w-6" />
          Share
        </button>
      </div>
    </article>
  );
}
