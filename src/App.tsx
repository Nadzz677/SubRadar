import { useEffect, useState } from "react";
import { BottomNav } from "./components/BottomNav";
import { AddPlan } from "./screens/AddPlan";
import { Alerts } from "./screens/Alerts";
import { Home } from "./screens/Home";
import { MyPlans } from "./screens/MyPlans";
import { PlanDetails } from "./screens/PlanDetails";
import { Settings } from "./screens/Settings";
import { WelcomeTour } from "./screens/WelcomeTour";
import type { AppRoute, ThemeMode } from "./types/subscription";

export function App() {
  const [route, setRoute] = useState<AppRoute>("home");
  const [theme, setTheme] = useState<ThemeMode>("light");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  if (route === "welcome") {
    return (
      <main className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
        <WelcomeTour onFinish={() => setRoute("home")} />
      </main>
    );
  }

  return (
    <div
      className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]"
      style={{
        paddingTop: "var(--safe-top)",
        paddingBottom: "calc(var(--nav-height) + 40px + var(--safe-bottom))",
      }}
    >
      <main>
        {route === "home" && <Home />}
        {route === "plans" && <MyPlans />}
        {route === "add" && <AddPlan />}
        {route === "details" && <PlanDetails />}
        {route === "alerts" && <Alerts />}
        {route === "settings" && (
          <Settings
            theme={theme}
            onToggleTheme={toggleTheme}
            onReplayTour={() => setRoute("welcome")}
          />
        )}
      </main>

      <BottomNav activeRoute={route} onNavigate={setRoute} />
    </div>
  );
}

export default App;
