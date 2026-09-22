import HeroSection from "./components/HeroSection";
import StatsGrid from "./components/StatsGrid";
import DashboardGrid from "./components/DashboardGrid";
import PageContainer from "@/components/layout/PageContainer";

export default function DashboardPage() {
  return (
    <PageContainer>
      {/* Hero banner and scoreboard read as one block, so no gap between them */}
      <div>
        <HeroSection />
        <StatsGrid />
      </div>

      <DashboardGrid />
    </PageContainer>
  );
}