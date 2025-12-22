import fs from "fs";

// Har bir jamoa uchun asosiy tarkibdagi o'yinchilar (2025/2026 mavsum)
const mainSquadPlayers = {
  "premier-liga": {
    Arsenal: [
      { name: "Bukayo Saka", position: "forward" },
      { name: "Gabriel Jesus", position: "forward" },
      { name: "Leandro Trossard", position: "forward" },
      { name: "Martin Ødegaard", position: "midfielder" },
      { name: "Declan Rice", position: "midfielder" },
      { name: "Kai Havertz", position: "midfielder" },
      { name: "Gabriel Magalhães", position: "defender" },
      { name: "William Saliba", position: "defender" },
      { name: "Ben White", position: "defender" },
      { name: "Oleksandr Zinchenko", position: "defender" },
      { name: "David Raya", position: "goalkeeper" },
    ],
    "Manchester City": [
      { name: "Erling Haaland", position: "forward" },
      { name: "Julian Álvarez", position: "forward" },
      { name: "Phil Foden", position: "midfielder" },
      { name: "Kevin De Bruyne", position: "midfielder" },
      { name: "Rodri", position: "midfielder" },
      { name: "Bernardo Silva", position: "midfielder" },
      { name: "Rúben Dias", position: "defender" },
      { name: "John Stones", position: "defender" },
      { name: "Kyle Walker", position: "defender" },
      { name: "Josko Gvardiol", position: "defender" },
      { name: "Ederson", position: "goalkeeper" },
    ],
    Liverpool: [
      { name: "Mohamed Salah", position: "forward" },
      { name: "Darwin Núñez", position: "forward" },
      { name: "Diogo Jota", position: "forward" },
      { name: "Alexis Mac Allister", position: "midfielder" },
      { name: "Dominik Szoboszlai", position: "midfielder" },
      { name: "Curtis Jones", position: "midfielder" },
      { name: "Virgil van Dijk", position: "defender" },
      { name: "Ibrahima Konaté", position: "defender" },
      { name: "Trent Alexander-Arnold", position: "defender" },
      { name: "Andrew Robertson", position: "defender" },
      { name: "Alisson", position: "goalkeeper" },
    ],
    Chelsea: [
      { name: "Nicolas Jackson", position: "forward" },
      { name: "Raheem Sterling", position: "forward" },
      { name: "Cole Palmer", position: "midfielder" },
      { name: "Enzo Fernández", position: "midfielder" },
      { name: "Moisés Caicedo", position: "midfielder" },
      { name: "Conor Gallagher", position: "midfielder" },
      { name: "Thiago Silva", position: "defender" },
      { name: "Levi Colwill", position: "defender" },
      { name: "Malo Gusto", position: "defender" },
      { name: "Ben Chilwell", position: "defender" },
      { name: "Robert Sánchez", position: "goalkeeper" },
    ],
    "Aston Villa": [
      { name: "Ollie Watkins", position: "forward" },
      { name: "Leon Bailey", position: "forward" },
      { name: "Douglas Luiz", position: "midfielder" },
      { name: "John McGinn", position: "midfielder" },
      { name: "Boubacar Kamara", position: "midfielder" },
      { name: "Youri Tielemans", position: "midfielder" },
      { name: "Tyrone Mings", position: "defender" },
      { name: "Ezri Konsa", position: "defender" },
      { name: "Matty Cash", position: "defender" },
      { name: "Lucas Digne", position: "defender" },
      { name: "Emiliano Martínez", position: "goalkeeper" },
    ],
    "Tottenham Hotspur": [
      { name: "Heung-Min Son", position: "forward" },
      { name: "Richarlison", position: "forward" },
      { name: "Dejan Kulusevski", position: "midfielder" },
      { name: "James Maddison", position: "midfielder" },
      { name: "Yves Bissouma", position: "midfielder" },
      { name: "Pierre-Emile Højbjerg", position: "midfielder" },
      { name: "Cristian Romero", position: "defender" },
      { name: "Micky van de Ven", position: "defender" },
      { name: "Pedro Porro", position: "defender" },
      { name: "Destiny Udogie", position: "defender" },
      { name: "Guglielmo Vicario", position: "goalkeeper" },
    ],
    "Manchester United": [
      { name: "Marcus Rashford", position: "forward" },
      { name: "Rasmus Højlund", position: "forward" },
      { name: "Bruno Fernandes", position: "midfielder" },
      { name: "Casemiro", position: "midfielder" },
      { name: "Christian Eriksen", position: "midfielder" },
      { name: "Mason Mount", position: "midfielder" },
      { name: "Raphaël Varane", position: "defender" },
      { name: "Lisandro Martínez", position: "defender" },
      { name: "Diogo Dalot", position: "defender" },
      { name: "Luke Shaw", position: "defender" },
      { name: "André Onana", position: "goalkeeper" },
    ],
    "Newcastle United": [
      { name: "Callum Wilson", position: "forward" },
      { name: "Alexander Isak", position: "forward" },
      { name: "Bruno Guimarães", position: "midfielder" },
      { name: "Joelinton", position: "midfielder" },
      { name: "Sandro Tonali", position: "midfielder" },
      { name: "Sean Longstaff", position: "midfielder" },
      { name: "Sven Botman", position: "defender" },
      { name: "Fabian Schär", position: "defender" },
      { name: "Kieran Trippier", position: "defender" },
      { name: "Dan Burn", position: "defender" },
      { name: "Nick Pope", position: "goalkeeper" },
    ],
    "Brighton & Hove Albion": [
      { name: "Evan Ferguson", position: "forward" },
      { name: "Kaoru Mitoma", position: "forward" },
      { name: "Pascal Groß", position: "midfielder" },
      { name: "Alexis Mac Allister", position: "midfielder" },
      { name: "Moisés Caicedo", position: "midfielder" },
      { name: "Solly March", position: "midfielder" },
      { name: "Lewis Dunk", position: "defender" },
      { name: "Joël Veltman", position: "defender" },
      { name: "Pervis Estupiñán", position: "defender" },
      { name: "Igor Julio", position: "defender" },
      { name: "Jason Steele", position: "goalkeeper" },
    ],
    "West Ham United": [
      { name: "Michail Antonio", position: "forward" },
      { name: "Jarrod Bowen", position: "forward" },
      { name: "Lucas Paquetá", position: "midfielder" },
      { name: "Tomáš Souček", position: "midfielder" },
      { name: "James Ward-Prowse", position: "midfielder" },
      { name: "Mohammed Kudus", position: "midfielder" },
      { name: "Kurt Zouma", position: "defender" },
      { name: "Nayef Aguerd", position: "defender" },
      { name: "Vladimír Coufal", position: "defender" },
      { name: "Emerson Palmieri", position: "defender" },
      { name: "Łukasz Fabiański", position: "goalkeeper" },
    ],
    "Crystal Palace": [
      { name: "Jean-Philippe Mateta", position: "forward" },
      { name: "Odsonne Édouard", position: "forward" },
      { name: "Eberechi Eze", position: "midfielder" },
      { name: "Michael Olise", position: "midfielder" },
      { name: "Cheick Doucouré", position: "midfielder" },
      { name: "Jefferson Lerma", position: "midfielder" },
      { name: "Marc Guéhi", position: "defender" },
      { name: "Joachim Andersen", position: "defender" },
      { name: "Nathaniel Clyne", position: "defender" },
      { name: "Tyrick Mitchell", position: "defender" },
      { name: "Sam Johnstone", position: "goalkeeper" },
    ],
    Fulham: [
      { name: "Aleksandar Mitrović", position: "forward" },
      { name: "Raúl Jiménez", position: "forward" },
      { name: "Andreas Pereira", position: "midfielder" },
      { name: "João Palhinha", position: "midfielder" },
      { name: "Tom Cairney", position: "midfielder" },
      { name: "Willian", position: "midfielder" },
      { name: "Tosin Adarabioyo", position: "defender" },
      { name: "Tim Ream", position: "defender" },
      { name: "Kenny Tete", position: "defender" },
      { name: "Antonee Robinson", position: "defender" },
      { name: "Bernd Leno", position: "goalkeeper" },
    ],
    Everton: [
      { name: "Dominic Calvert-Lewin", position: "forward" },
      { name: "Dwight McNeil", position: "forward" },
      { name: "Abdoulaye Doucouré", position: "midfielder" },
      { name: "Idrissa Gueye", position: "midfielder" },
      { name: "Amadou Onana", position: "midfielder" },
      { name: "James Garner", position: "midfielder" },
      { name: "James Tarkowski", position: "defender" },
      { name: "Jarrad Branthwaite", position: "defender" },
      { name: "Nathan Patterson", position: "defender" },
      { name: "Vitalii Mykolenko", position: "defender" },
      { name: "Jordan Pickford", position: "goalkeeper" },
    ],
    Brentford: [
      { name: "Ivan Toney", position: "forward" },
      { name: "Bryan Mbeumo", position: "forward" },
      { name: "Mathias Jensen", position: "midfielder" },
      { name: "Christian Nørgaard", position: "midfielder" },
      { name: "Vitaly Janelt", position: "midfielder" },
      { name: "Frank Onyeka", position: "midfielder" },
      { name: "Ethan Pinnock", position: "defender" },
      { name: "Ben Mee", position: "defender" },
      { name: "Aaron Hickey", position: "defender" },
      { name: "Rico Henry", position: "defender" },
      { name: "Mark Flekken", position: "goalkeeper" },
    ],
    Bournemouth: [
      { name: "Dominic Solanke", position: "forward" },
      { name: "Antoine Semenyo", position: "forward" },
      { name: "Philip Billing", position: "midfielder" },
      { name: "Marcus Tavernier", position: "midfielder" },
      { name: "Ryan Christie", position: "midfielder" },
      { name: "Lewis Cook", position: "midfielder" },
      { name: "Lloyd Kelly", position: "defender" },
      { name: "Marcos Senesi", position: "defender" },
      { name: "Adam Smith", position: "defender" },
      { name: "Milos Kerkez", position: "defender" },
      { name: "Neto", position: "goalkeeper" },
    ],
    "Wolverhampton Wanderers": [
      { name: "Hwang Hee-chan", position: "forward" },
      { name: "Matheus Cunha", position: "forward" },
      { name: "Pablo Sarabia", position: "midfielder" },
      { name: "Mario Lemina", position: "midfielder" },
      { name: "João Gomes", position: "midfielder" },
      { name: "Tommy Doyle", position: "midfielder" },
      { name: "Max Kilman", position: "defender" },
      { name: "Craig Dawson", position: "defender" },
      { name: "Nelson Semedo", position: "defender" },
      { name: "Rayan Aït-Nouri", position: "defender" },
      { name: "José Sá", position: "goalkeeper" },
    ],
    "Nottingham Forest": [
      { name: "Taiwo Awoniyi", position: "forward" },
      { name: "Morgan Gibbs-White", position: "forward" },
      { name: "Brennan Johnson", position: "midfielder" },
      { name: "Ryan Yates", position: "midfielder" },
      { name: "Orel Mangala", position: "midfielder" },
      { name: "Nicolás Domínguez", position: "midfielder" },
      { name: "Willy Boly", position: "defender" },
      { name: "Moussa Niakhaté", position: "defender" },
      { name: "Neco Williams", position: "defender" },
      { name: "Harry Toffolo", position: "defender" },
      { name: "Matt Turner", position: "goalkeeper" },
    ],
    Burnley: [
      { name: "Lyle Foster", position: "forward" },
      { name: "Zeki Amdouni", position: "forward" },
      { name: "Josh Brownhill", position: "midfielder" },
      { name: "Sander Berge", position: "midfielder" },
      { name: "Aaron Ramsey", position: "midfielder" },
      { name: "Jóhann Berg Guðmundsson", position: "midfielder" },
      { name: "Dara O'Shea", position: "defender" },
      { name: "Jordan Beyer", position: "defender" },
      { name: "Connor Roberts", position: "defender" },
      { name: "Charlie Taylor", position: "defender" },
      { name: "James Trafford", position: "goalkeeper" },
    ],
    "Leeds United": [
      { name: "Patrick Bamford", position: "forward" },
      { name: "Crysencio Summerville", position: "forward" },
      { name: "Tyler Adams", position: "midfielder" },
      { name: "Marc Roca", position: "midfielder" },
      { name: "Brenden Aaronson", position: "midfielder" },
      { name: "Jack Harrison", position: "midfielder" },
      { name: "Liam Cooper", position: "defender" },
      { name: "Pascal Struijk", position: "defender" },
      { name: "Rasmus Kristensen", position: "defender" },
      { name: "Junior Firpo", position: "defender" },
      { name: "Illan Meslier", position: "goalkeeper" },
    ],
    Sunderland: [
      { name: "Ross Stewart", position: "forward" },
      { name: "Jack Clarke", position: "forward" },
      { name: "Alex Pritchard", position: "midfielder" },
      { name: "Dan Neil", position: "midfielder" },
      { name: "Corry Evans", position: "midfielder" },
      { name: "Patrick Roberts", position: "midfielder" },
      { name: "Luke O'Nien", position: "defender" },
      { name: "Danny Batth", position: "defender" },
      { name: "Trai Hume", position: "defender" },
      { name: "Dennis Cirkin", position: "defender" },
      { name: "Anthony Patterson", position: "goalkeeper" },
    ],
  },
};

// Faylni o'qish
const data = JSON.parse(fs.readFileSync("public/teams.json", "utf8"));

// Har bir jamoa uchun asosiy tarkibdagi o'yinchilarni qo'shish
data.teams.forEach((team) => {
  const leaguePlayers = mainSquadPlayers[team.league];
  if (leaguePlayers && leaguePlayers[team.name]) {
    const players = leaguePlayers[team.name];

    // Mavjud tp ni saqlash
    const existingPlayers = team.tp || [];
    const existingNames = new Set(
      existingPlayers.map((p) => p.name.toLowerCase())
    );

    // Yangi o'yinchilarni qo'shish
    players.forEach((player, idx) => {
      if (!existingNames.has(player.name.toLowerCase())) {
        const playerNameSlug = player.name
          .toLowerCase()
          .replace(/\s+/g, "-")
          .replace(/[^a-z0-9-]/g, "")
          .replace(/ø/g, "o")
          .replace(/é/g, "e")
          .replace(/á/g, "a")
          .replace(/í/g, "i")
          .replace(/ó/g, "o")
          .replace(/ú/g, "u")
          .replace(/ñ/g, "n")
          .replace(/ç/g, "c")
          .replace(/'/g, "");

        existingPlayers.push({
          PlayerID: team.id * 10000 + (existingPlayers.length + 1),
          name: player.name,
          photo: `./${
            team.league === "premier-liga" ? "premier-liga" : team.league
          }/players/${playerNameSlug}.jfif`,
          position: player.position,
          goals: 0,
          assists: 0,
          injury: false,
          winrate: 0,
          nextMatch: true,
        });
      }
    });

    team.tp = existingPlayers;
  }
});

// Faylni saqlash
fs.writeFileSync("public/teams.json", JSON.stringify(data, null, 2), "utf8");
console.log("✅ Barcha jamoalarning asosiy tarkibdagi o'yinchilari qo'shildi!");

// Statistikani ko'rsatish
const stats = {};
data.teams.forEach((team) => {
  if (!stats[team.league]) stats[team.league] = { total: 0, with11: 0 };
  stats[team.league].total++;
  if (team.tp && team.tp.length >= 11) stats[team.league].with11++;
});

console.log("\n📊 Statistika:");
Object.keys(stats).forEach((league) => {
  console.log(
    `${league}: ${stats[league].with11}/${stats[league].total} jamoa 11+ o'yinchi bilan`
  );
});
