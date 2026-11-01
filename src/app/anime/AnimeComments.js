"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getSupabaseBrowserClient } from "../supabase-browser";
import { useProfile } from "../ProfileProvider";

const COMMENT_MAX_LENGTH = 1000;

function formatCommentDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleString();
}

function getCommentError(action, error) {
  const detail = error.message || "Unknown error.";
  if (/failed to fetch|networkerror/i.test(detail)) {
    return `${action} comments failed. Check your Supabase URL and key, network connection, and whether the comments migration has been applied.`;
  }
  return `${action} comments: ${detail}`;
}

export default function AnimeComments({ animeId, animeTitle }) {
  const { user, loading: profileLoading } = useProfile();
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const [configured, setConfigured] = useState(true);
  const requestId = useRef(0);

  const loadComments = useCallback(async () => {
    const request = ++requestId.current;
    const client = getSupabaseBrowserClient();
    if (!client) {
      setConfigured(false);
      setComments([]);
      setLoading(false);
      return;
    }

    setConfigured(true);
    setError("");
    setLoading(true);
    try {
      const { data, error: queryError } = await client
        .from("anime_comments")
        .select("id, anime_id, author_username, body, created_at")
        .eq("anime_id", animeId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(100);
      if (queryError) throw queryError;
      if (request === requestId.current) setComments(data || []);
    } catch (queryError) {
      if (request === requestId.current) {
        setError(getCommentError("Loading", queryError));
      }
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [animeId]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadComments();
    });
    return () => {
      active = false;
      requestId.current += 1;
    };
  }, [loadComments]);

  async function handleSubmit(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || body.length > COMMENT_MAX_LENGTH || posting) return;

    const client = getSupabaseBrowserClient();
    if (!client || !user) return;

    setPosting(true);
    setError("");
    try {
      const { error: postError } = await client.rpc("post_anime_comment", {
        p_anime_id: animeId,
        p_body: body,
      });
      if (postError) throw postError;
      setDraft("");
      await loadComments();
    } catch (postError) {
      setError(getCommentError("Posting", postError));
    } finally {
      setPosting(false);
    }
  }

  return (
    <section className="anime-comments" id="comments" aria-labelledby="comments-heading">
      <div className="anime-comments-heading">
        <div>
          <span className="section-eyebrow">COMMUNITY</span>
          <h2 id="comments-heading">Comments on {animeTitle}</h2>
        </div>
        <span className="anime-comments-count">
          {comments.length}{comments.length === 100 ? "+" : ""}
        </span>
      </div>

      {!configured && (
        <p className="anime-comments-notice">
          Comments are unavailable until Supabase is configured.
        </p>
      )}

      {configured && !profileLoading && user && (
        <form className="anime-comment-form" onSubmit={handleSubmit}>
          <label className="anime-comment-sr-only" htmlFor={`comment-${animeId}`}>
            Write a comment about {animeTitle}
          </label>
          <textarea
            id={`comment-${animeId}`}
            maxLength={COMMENT_MAX_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Share your thoughts about ${animeTitle}...`}
            value={draft}
            required
            rows={4}
          />
          <div className="anime-comment-form-footer">
            <span>{draft.length}/{COMMENT_MAX_LENGTH}</span>
            <button type="submit" disabled={posting || !draft.trim()}>
              {posting ? "Posting…" : "Post comment"}
            </button>
          </div>
        </form>
      )}

      {configured && !profileLoading && !user && (
        <p className="anime-comments-notice">
          <Link href="/profile">Sign in</Link> to join the conversation.
        </p>
      )}

      {error && <p className="anime-comments-error" role="alert">{error}</p>}

      {loading ? (
        <p className="anime-comments-notice" role="status">Loading comments…</p>
      ) : !error && configured && comments.length === 0 ? (
        <p className="anime-comments-notice">No comments yet. Start the conversation.</p>
      ) : configured && comments.length > 0 ? (
        <ol className="anime-comment-list" aria-label={`Comments on ${animeTitle}`}>
          {comments.map((comment) => (
            <li className="anime-comment" key={comment.id}>
              <div className="anime-comment-meta">
                <strong>{comment.author_username}</strong>
                <time dateTime={comment.created_at}>
                  {formatCommentDate(comment.created_at)}
                </time>
              </div>
              <p>{comment.body}</p>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
