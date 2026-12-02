export const SITE = {
  name: "MyApp",
  tagline: "The fastest way to do the one thing.",
  description: "MyApp is a small Windows tool that does the one thing in seconds.",
  author: "Your Name",
  twitter: "@yourhandle",
  locale: "en_GB",
  ogImage: "/og-default.png",
} as const;

export const NAV = [
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/docs", label: "Docs" },
  { href: "/blog", label: "Blog" },
] as const;
