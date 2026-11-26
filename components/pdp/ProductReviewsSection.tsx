'use client';

import React, { useEffect, useState } from 'react';
import { Star, MessageSquare, CheckCircle2, Send } from 'lucide-react';
import { useAuthStore } from '@/lib/store/useAuthStore';

interface ReviewEntry {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  headline?: string;
  body: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

interface ProductReviewsSectionProps {
  productId: string;
  productTitle: string;
  initialRating?: number;
  initialCount?: number;
}

export default function ProductReviewsSection({
  productId,
  productTitle,
  initialRating = 5.0,
  initialCount = 0,
}: ProductReviewsSectionProps) {
  const { user, isAuthenticated } = useAuthStore();

  const [reviews, setReviews] = useState<ReviewEntry[]>([]);
  const [averageRating, setAverageRating] = useState<number>(initialRating);
  const [totalCount, setTotalCount] = useState<number>(initialCount);
  const [loading, setLoading] = useState<boolean>(true);

  const [showForm, setShowForm] = useState<boolean>(false);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [authorName, setAuthorName] = useState<string>('');
  const [authorEmail, setAuthorEmail] = useState<string>('');
  const [headline, setHeadline] = useState<string>('');
  const [body, setBody] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isAuthenticated && user) {
      if (!authorName && user.name) setAuthorName(user.name);
      if (!authorEmail && user.email) setAuthorEmail(user.email);
    }
  }, [isAuthenticated, user, authorName, authorEmail]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.reviews)) {
          setReviews(data.reviews);
          setTotalCount(data.totalCount ?? data.reviews.length);
          if (data.totalCount > 0 && data.averageRating) {
            setAverageRating(data.averageRating);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!body.trim() || body.trim().length < 3) {
      setFeedback({ type: 'error', text: 'Please enter your review or comment.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          rating,
          headline: headline.trim(),
          body: body.trim(),
          authorName: authorName.trim() || 'Rycarix Client',
          authorEmail: authorEmail.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit review.');
      }

      if (data.review) {
        setReviews((prev) => [data.review, ...prev]);
      }
      if (data.averageRating !== undefined) setAverageRating(data.averageRating);
      if (data.totalCount !== undefined) setTotalCount(data.totalCount);

      setHeadline('');
      setBody('');
      setRating(5);
      setShowForm(false);
      setFeedback({ type: 'success', text: 'Thank you — your review has been published.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to submit review.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-16 pt-12 border-t border-ry-ash/60 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-[10px] uppercase tracking-[0.28em] text-ry-stone font-semibold block mb-1.5">
            Client Impressions &amp; Comments
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl text-ry-onyx">
            Reviews for {productTitle}
          </h2>
          <div className="flex items-center gap-3 mt-2">
            <div className="flex items-center gap-0.5 text-amber-500">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-4 h-4 ${
                    star <= Math.round(averageRating) ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'
                  }`}
                />
              ))}
            </div>
            <span className="text-sm font-medium text-ry-onyx">
              {totalCount > 0 ? `${averageRating.toFixed(1)} out of 5` : 'Be the first to review'}
            </span>
            <span className="text-xs text-ry-stone">
              ({totalCount} {totalCount === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((v) => !v);
            setFeedback(null);
          }}
          className="px-5 py-2.5 bg-ry-onyx text-ry-white text-xs uppercase tracking-editorial font-medium hover:bg-ry-charcoal transition-colors flex items-center gap-2 self-start cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{showForm ? 'Cancel' : 'Write a Review / Comment'}</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`mb-6 p-3.5 text-xs border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-10 p-6 bg-ry-pearl/60 border border-ry-ash/80 space-y-4 animate-fade-in"
        >
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-ry-charcoal font-semibold mb-2">
              Your Rating *
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="p-0.5 cursor-pointer focus:outline-none"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        active ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'
                      }`}
                    />
                  </button>
                );
              })}
              <span className="ml-2 text-xs text-ry-stone font-mono">{rating}/5</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-ry-charcoal font-semibold mb-1">
                Your Name *
              </label>
              <input
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g., Amara O."
                className="w-full px-3.5 py-2.5 bg-white border border-ry-ash text-sm text-ry-onyx focus:outline-none focus:border-ry-onyx"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-ry-charcoal font-semibold mb-1">
                Email (Optional — verifies purchase)
              </label>
              <input
                type="email"
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 bg-white border border-ry-ash text-sm text-ry-onyx focus:outline-none focus:border-ry-onyx"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-ry-charcoal font-semibold mb-1">
              Review Headline (Optional)
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g., Intoxicating oud & incredible longevity"
              className="w-full px-3.5 py-2.5 bg-white border border-ry-ash text-sm text-ry-onyx focus:outline-none focus:border-ry-onyx"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-ry-charcoal font-semibold mb-1">
              Your Review / Comment *
            </label>
            <textarea
              rows={4}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share your thoughts on scent notes, texture, longevity, or packaging..."
              className="w-full px-3.5 py-2.5 bg-white border border-ry-ash text-sm text-ry-onyx focus:outline-none focus:border-ry-onyx"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-ry-burgundy text-ry-white text-xs uppercase tracking-editorial font-medium hover:bg-ry-burgundyLight transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Publishing...' : 'Publish Review'}</span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-24 bg-neutral-100 animate-pulse rounded-sm" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="p-8 bg-ry-pearl/40 border border-ry-ash/60 text-center">
          <p className="font-serif text-base text-ry-onyx mb-1">No reviews yet for this edition.</p>
          <p className="text-xs text-ry-stone">
            Be the first to share your experience or leave a comment above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-5 bg-white border border-ry-ash/70 flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-ry-stone font-mono">
                    {new Date(rev.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                {rev.headline && (
                  <h4 className="font-serif text-base text-ry-onyx font-medium mb-1">
                    {rev.headline}
                  </h4>
                )}
                <p className="text-xs text-ry-charcoal leading-relaxed whitespace-pre-line">
                  {rev.body}
                </p>
              </div>

              <div className="pt-3 border-t border-ry-ash/40 flex items-center justify-between text-[11px]">
                <span className="font-medium text-ry-onyx">{rev.authorName}</span>
                {rev.isVerifiedPurchase && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verified Buyer</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
