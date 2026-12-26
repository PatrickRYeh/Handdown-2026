import type { NextConfig } from 'next';

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

// picsum supplies the seed script's placeholder photos. It is allowed in
// development only: in production an open remote pattern lets anyone route
// arbitrary images through the Vercel image optimizer on your bill
// (plan finding S4).
const seedImageHosts =
  process.env.NODE_ENV === 'production'
    ? []
    : ([
        { protocol: 'https' as const, hostname: 'picsum.photos' },
        { protocol: 'https' as const, hostname: 'fastly.picsum.photos' },
      ]);

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Supabase Storage public URLs (listing photos, avatars).
      ...(supabaseHost
        ? [{ protocol: 'https' as const, hostname: supabaseHost }]
        : []),
      ...seedImageHosts,
    ],
  },
};

export default nextConfig;
