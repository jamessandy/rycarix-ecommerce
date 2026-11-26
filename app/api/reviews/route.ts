import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('productId')?.trim();

    if (!productId) {
      return NextResponse.json({ error: 'productId is required' }, { status: 400 });
    }

    const reviews = await prisma.review.findMany({
      where: { productId, isApproved: true },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = reviews.map((r) => ({
      id: r.id,
      productId: r.productId,
      authorName: r.user?.name || 'Verified Client',
      rating: r.rating,
      headline: r.headline || '',
      body: r.body,
      isVerifiedPurchase: r.isVerifiedPurchase,
      createdAt: r.createdAt.toISOString(),
    }));

    const totalCount = formatted.length;
    const averageRating =
      totalCount > 0
        ? Math.round((formatted.reduce((sum, r) => sum + r.rating, 0) / totalCount) * 10) / 10
        : 5.0;

    return NextResponse.json({ reviews: formatted, totalCount, averageRating });
  } catch (err: any) {
    console.error('GET /api/reviews error:', err);
    return NextResponse.json({ reviews: [], totalCount: 0, averageRating: 5.0 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const productId = String(payload.productId || '').trim();
    const rating = Math.min(5, Math.max(1, Math.round(Number(payload.rating || 5))));
    const headline = String(payload.headline || '').trim();
    const body = String(payload.body || '').trim();
    const authorName = String(payload.authorName || '').trim() || 'Rycarix Client';
    const rawEmail = String(payload.authorEmail || '').trim().toLowerCase();

    if (!productId) {
      return NextResponse.json({ error: 'Product ID is required.' }, { status: 400 });
    }
    if (!body || body.length < 3) {
      return NextResponse.json(
        { error: 'Please write a review or comment (at least 3 characters).' },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, slug: true },
    });
    if (!product) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }

    const safeSlugName = authorName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'guest';
    const email =
      rawEmail && rawEmail.includes('@')
        ? rawEmail
        : `${safeSlugName}.${Date.now().toString().slice(-5)}@guest.rycarix.local`;

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: authorName,
          role: 'USER',
        },
      });
    } else if (!user.name && authorName) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { name: authorName },
      });
    }

    // Check if the reviewer has a completed order containing this product
    let isVerifiedPurchase = false;
    if (rawEmail && rawEmail.includes('@')) {
      const matchedOrder = await prisma.orderItem.findFirst({
        where: {
          productId,
          order: {
            OR: [
              { userId: user.id },
              { guestEmail: { equals: rawEmail, mode: 'insensitive' } },
              { customerEmail: { equals: rawEmail, mode: 'insensitive' } },
            ],
            status: { in: ['PAID', 'AUTHORIZED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] },
          },
        },
        select: { id: true },
      });
      isVerifiedPurchase = Boolean(matchedOrder);
    }

    const created = await prisma.review.create({
      data: {
        productId,
        userId: user.id,
        rating,
        headline: headline || null,
        body,
        isVerifiedPurchase,
        isApproved: true,
      },
      include: { user: { select: { name: true } } },
    });

    const stats = await prisma.review.aggregate({
      where: { productId, isApproved: true },
      _avg: { rating: true },
      _count: { id: true },
    });

    const nextRating = Math.round(Number(stats._avg.rating ?? rating) * 10) / 10;
    const nextCount = stats._count.id;

    await prisma.product.update({
      where: { id: productId },
      data: { rating: nextRating, reviewsCount: nextCount },
    });

    revalidatePath(`/products/${product.slug}`);

    return NextResponse.json(
      {
        review: {
          id: created.id,
          productId: created.productId,
          authorName: created.user?.name || authorName,
          rating: created.rating,
          headline: created.headline || '',
          body: created.body,
          isVerifiedPurchase: created.isVerifiedPurchase,
          createdAt: created.createdAt.toISOString(),
        },
        averageRating: nextRating,
        totalCount: nextCount,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error('POST /api/reviews error:', err);
    return NextResponse.json(
      { error: err?.message || 'Unable to submit review right now.' },
      { status: 500 }
    );
  }
}
