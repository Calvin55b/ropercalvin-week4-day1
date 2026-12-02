
import { getLeaderboard } from "./leaderboard.js";

async function displayLeaderboard() {
  const players = await getLeaderboard();

  const leaderboardElement =
    document.getElementById("leaderboard");

  leaderboardElement.innerHTML = "";

  players.forEach((player) => {
    const li = document.createElement("li");

    li.textContent =
      `${player.username} - ${player.score} points`;

    leaderboardElement.appendChild(li);
  });
}

displayLeaderboard();
