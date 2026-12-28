import { View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import Animated, { CurvedTransition } from "react-native-reanimated";
import PaceStatus from "@/components/PaceStatus";
import PaceSummary from "@/components/PaceSummary";
import GoalQuestion from "@/components/onboarding/GoalQuestion";
import ErrorBoundary from "@/components/ErrorBoundary";
import WaterInputSection from "@/components/WaterInputSection";
import WaterCircularProgress from "@/components/WaterCircularProgress";
import { AdCountdownBanner } from "@/components/ads/AdCountdownBanner";
import { useWaterInterstitial } from "@/hooks/useWaterInterstitial";

export default function Index() {
  const { trackWaterAdd, countdown } = useWaterInterstitial();

  return (
    <ErrorBoundary componentName="Home Screen">
      <View style={{ flex: 1 }} className="bg-white dark:bg-gray-950">
        <ScrollView
          className="dark:bg-gray-950"
          contentContainerStyle={{ padding: 20, flexGrow: 1 }}
        >
          <View className="grow justify-between gap-4">
            <Animated.View layout={CurvedTransition}>
              <PaceStatus />
            </Animated.View>
            <Animated.View layout={CurvedTransition}>
              <WaterCircularProgress />
              <PaceSummary />
            </Animated.View>
            <Animated.View layout={CurvedTransition}>
              <WaterInputSection trackWaterAdd={trackWaterAdd} />
            </Animated.View>
          </View>
        </ScrollView>
        <AdCountdownBanner countdown={countdown} />
        <GoalQuestion />
      </View>
    </ErrorBoundary>
  );
}
