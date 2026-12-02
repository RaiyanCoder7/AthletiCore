import HeroSection from "./components/HeroSection";
import StatsGrid from "./components/StatsGrid";
import DashboardGrid from "./components/DashboardGrid";
import AthleteGettingStarted from "./components/AthleteGettingStarted";
import PageContainer from "@/components/layout/PageContainer";

export default function DashboardPage() {
  return (
    <PageContainer>
      {/* Shows only until the basics are done, or until the athlete hides it */}
      <AthleteGettingStarted />

      {/* Hero banner and scoreboard read as one block, so no gap between them */}
      <div>
        <HeroSection />
        <StatsGrid />
      </div>

      <DashboardGrid />
    </PageContainer>
  );
}