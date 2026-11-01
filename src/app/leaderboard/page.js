import LeaderboardContent from "./LeaderboardContent";

export const metadata = {
  title: "Leaderboard",
  description: "See the An1Mate community rankings by watch experience and level.",
};

export default function LeaderboardPage() {
  return (
    <main className="site-shell leaderboard-shell">
      <LeaderboardContent />
    </main>
  );
}
