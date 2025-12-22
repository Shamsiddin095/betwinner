import fs from "fs";

// League total rounds mapping
const LEAGUE_ROUNDS = {
  "premier-liga": 38,
  "la-liga": 38,
  "serie-a": 38,
  bundesliga: 34,
  "ligue-1": 34,
};

// Helper function to get league from team
function getLeagueFromTeam(team) {
  if (team.league) return team.league;
  if (team.logo) {
    const match = team.logo.match(/\.\/([^\/]+)\//);
    if (match) return match[1];
  }
  return "unknown";
}

// Transform a single team object
function transformTeam(team) {
  const league = getLeagueFromTeam(team);
  const totalRounds = LEAGUE_ROUNDS[league] || 38; // Default to 38

  // Set round = 0 initially for all teams (as per requirements)
  const round = 0;

  // Calculate roundsLeft = totalRounds - round
  const roundsLeft = totalRounds - round;

  return {
    id: team.teamID || team.id,
    name: team.name,
    league: team.league,
    logo: team.logo,
    position: team.position,
    points: team.points,
    round: round,
    roundsLeft: roundsLeft,
    h: team.homeStats
      ? {
          played: team.homeStats.played,
          wins: team.homeStats.wins,
          draws: team.homeStats.draws,
          losses: team.homeStats.losses,
          gf: team.homeStats.goalsFor,
          ga: team.homeStats.goalsAgainst,
          gd: team.homeStats.goalDifference,
        }
      : team.h || {
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          gf: 0,
          ga: 0,
          gd: 0,
        },
    a: team.awayStats
      ? {
          played: team.awayStats.played,
          wins: team.awayStats.wins,
          draws: team.awayStats.draws,
          losses: team.awayStats.losses,
          gf: team.awayStats.goalsFor,
          ga: team.awayStats.goalsAgainst,
          gd: team.awayStats.goalDifference,
        }
      : team.a || {
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          gf: 0,
          ga: 0,
          gd: 0,
        },
    tp: team.TopPlayers
      ? team.TopPlayers.map((player) => ({
          PlayerID: player.PlayerID || player.PlayerID,
          name: player.name,
          photo: player.photo,
          position: player.position,
          goals: player.goals,
          assists: player.assists,
          injury: player.injury,
          winrate: player.winrate,
          nextMatch: player.nextMatch,
        }))
      : team.tp || [],
    l5m: team.lastFiveMatch || team.l5m || [],
  };
}

// Main transformation function
function transformTeamsJSON(inputFile, outputFile) {
  console.log(`Reading ${inputFile}...`);
  const data = JSON.parse(fs.readFileSync(inputFile, "utf8"));

  console.log(`Transforming ${data.teams.length} teams...`);
  const transformedTeams = data.teams.map(transformTeam);

  const output = {
    teams: transformedTeams,
  };

  console.log(`Writing to ${outputFile}...`);
  fs.writeFileSync(outputFile, JSON.stringify(output, null, 2), "utf8");

  // Calculate size reduction
  const originalSize = fs.statSync(inputFile).size;
  const newSize = fs.statSync(outputFile).size;
  const reduction = (((originalSize - newSize) / originalSize) * 100).toFixed(
    2
  );

  console.log(`\n✅ Transformation complete!`);
  console.log(`Original size: ${(originalSize / 1024).toFixed(2)} KB`);
  console.log(`New size: ${(newSize / 1024).toFixed(2)} KB`);
  console.log(`Size reduction: ${reduction}%`);
}

// Run transformation
const inputFile = "public/teams.json";
const outputFile = "public/teams.json.transformed";

try {
  transformTeamsJSON(inputFile, outputFile);
  console.log("\n✅ Backup saved to teams.json.transformed");
  console.log("⚠️  Please review before replacing original file!");
} catch (error) {
  console.error("Error transforming JSON:", error);
  process.exit(1);
}
