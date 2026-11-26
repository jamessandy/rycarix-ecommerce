import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string; index: string } | Promise<{ id: string; index: string }> }
) {
  try {
    const resolved = await Promise.resolve(params);
    const id = resolved.id;
    const idx = Math.max(0, parseInt(resolved.index || '0', 10) || 0);

    const product = await prisma.product.findUnique({
      where: { id },
      select: { images: true },
    });

    if (!product || !Array.isArray(product.images) || product.images.length === 0) {
      return NextResponse.redirect(new URL('/images/perfumes/princess-reef.jpg', req.url));
    }

    const rawImg = product.images[idx] || product.images[0];
    if (!rawImg) {
      return NextResponse.redirect(new URL('/images/perfumes/princess-reef.jpg', req.url));
    }

    if (rawImg.startsWith('data:')) {
      const match = rawImg.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        const mimeType = match[1] || 'image/jpeg';
        const buffer = Buffer.from(match[2], 'base64');
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            'Content-Type': mimeType,
            'Content-Length': String(buffer.length),
            'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
          },
        });
      }
    }

    if (rawImg.startsWith('http://') || rawImg.startsWith('https://')) {
      return NextResponse.redirect(rawImg, 302);
    }

    return NextResponse.redirect(new URL(rawImg.startsWith('/') ? rawImg : `/${rawImg}`, req.url));
  } catch (err) {
    console.warn('Product image serve error:', err);
    return NextResponse.redirect(new URL('/images/perfumes/princess-reef.jpg', req.url));
  }
}
