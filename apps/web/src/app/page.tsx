import { DisclaimerModalProvider } from "@rehab-grid/ui/components/layout/DisclaimerModalProvider";
import { FAQ } from "@rehab-grid/ui/components/layout/FAQ";
import { Footer } from "@rehab-grid/ui/components/layout/Footer";
import { Header } from "@rehab-grid/ui/components/layout/Header";
import { RecentUpdates } from "@rehab-grid/ui/components/layout/RecentUpdates";

import { ClosingCta } from "@/components/top/ClosingCta";
import { HeroSection } from "@/components/top/HeroSection";
import { LocalDataSection } from "@/components/top/LocalDataSection";
import { StepsSection } from "@/components/top/StepsSection";
import { TemplateShelf } from "@/components/top/TemplateShelf";
import { WindowsDownload } from "@/components/top/WindowsDownload";

/**
 * トップページ（ホームページ）
 *
 * アプリの紹介と自主トレーニング指導箋エディタへの導線を提供
 */
export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white font-sans text-foreground [word-break:auto-phrase] selection:bg-primary/30">
      <Header />
      <main>
        <HeroSection />
        <TemplateShelf />
        <StepsSection />
        <LocalDataSection />
        <div className="grid grid-cols-1 gap-x-[6vw] gap-y-12 px-[max(5vw,20px)] py-[clamp(64px,7.5vw,108px)] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <FAQ />
          <div>
            <RecentUpdates />
            <WindowsDownload />
          </div>
        </div>
        <ClosingCta />
      </main>
      <Footer />
      <DisclaimerModalProvider />
    </div>
  );
}
