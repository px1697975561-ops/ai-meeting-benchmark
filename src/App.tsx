import { useState } from 'react';
import masterData from './data/master_data.json';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { HandsOnLab } from './components/HandsOnLab';
import { ScoringAndCostLab } from './components/ScoringAndCostLab';
import { MarketAndLandscape } from './components/MarketAndLandscape';
import { DecisionPrototype } from './components/DecisionPrototype';
import { SourceIndexAndDrawer } from './components/SourceIndexAndDrawer';
import type { MatrixRow, ScenarioItem, FeedbackRecord, SourceRecord } from './types';

export function App() {
  const [activeSourceId, setActiveSourceId] = useState<string | null>(null);
  const [jumpedScenario, setJumpedScenario] = useState<string | null>(null);

  const handleJumpScenario = (name: string) => {
    setJumpedScenario(name);
    const el = document.getElementById('lab');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#191817]">
      <Navbar />
      <main>
        <HeroSection
          metrics={masterData.summary_metrics}
          points={masterData.positioning_and_swot.points as any}
          swot={masterData.positioning_and_swot.swot as any}
          scenarios={masterData.scenarios as ScenarioItem[]}
          onOpenSource={(id) => setActiveSourceId(id)}
          onJumpScenario={handleJumpScenario}
        />

        <HandsOnLab data={masterData.hands_on_benchmark as any} />

        <ScoringAndCostLab
          dimensions={masterData.dimensions}
          matrix={masterData.matrix_32 as MatrixRow[]}
          scenarios={masterData.scenarios as ScenarioItem[]}
          b2b={masterData.b2b_enterprise_comparison as any}
          reconciliationNote={masterData.scoring_method.r4_vs_r6_reconciliation}
          externalSelectedScenario={jumpedScenario}
          onOpenSource={(id) => setActiveSourceId(id)}
        />

        <MarketAndLandscape
          market={masterData.market_and_trends as any}
          feedback={masterData.user_feedback as unknown as {
            meta: typeof masterData.user_feedback.meta;
            theme_stats: typeof masterData.user_feedback.theme_stats;
            records: FeedbackRecord[];
          }}
          overseas={masterData.overseas_benchmarks}
          hardware={masterData.hardware_ecosystem_trend}
          onOpenSource={(id) => setActiveSourceId(id)}
        />

        <DecisionPrototype data={masterData.product_opportunity_and_prototype} />

        <SourceIndexAndDrawer
          sources={masterData.sources as SourceRecord[]}
          activeSourceId={activeSourceId}
          onCloseSource={() => setActiveSourceId(null)}
          changelog={masterData.consolidation_changelog}
          authorProfile={masterData.author_profile}
        />
      </main>
    </div>
  );
}

export default App;
