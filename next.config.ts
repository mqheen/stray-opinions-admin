import type { NextConfig } from "next";

// Cache Components is off on purpose: every admin route reads the session and
// should always show live data, so there is no static shell worth prerendering.
const nextConfig: NextConfig = {};

export default nextConfig;
