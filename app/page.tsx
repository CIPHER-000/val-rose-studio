import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import About from "@/components/About";
import Work from "@/components/Work";
import Concepts from "@/components/Concepts";
import Categories from "@/components/Categories";
import Process from "@/components/Process";
import Collaborate from "@/components/Collaborate";
import Social from "@/components/Social";
import Contact from "@/components/Contact";
import { getTikTokDisplay } from "@/lib/tiktok";

// Re-render periodically so the live TikTok counts stay fresh without a deploy.
// Must be a literal: Next parses this export statically.
export const revalidate = 21600;

export default async function Home() {
  const stats = await getTikTokDisplay();

  return (
    <>
      <Nav />
      <main>
        <Hero stats={stats} />
        <Marquee />
        <About />
        <Work />
        <Concepts />
        <Categories />
        <Process />
        <Collaborate />
        <Social stats={stats} />
        <Contact />
      </main>
    </>
  );
}
