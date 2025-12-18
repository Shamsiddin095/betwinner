let teams = []; // MongoDB'dan olinadigan jamoalar ro'yxati
let selectedHomeTeam = null;
let selectedAwayTeam = null;
let matches = [];

async function loadTeams() {
  try {
    const res = await fetch("http://localhost:5100/api/teams");
    if (!res.ok) throw new Error("API ishlamayapti");

    const data = await res.json();
    console.log("Teams API dan yuklandi", data);

    // data[0].teams orqali to'g'ri jamoalarni olish
    teams = data[0].teams; // `teams` massivini olish

    // Har bir jamoaga teamID qo'shish
    teams = teams.map((team) => ({
      ...team,
      teamID: team._id || team.teamID, // MongoDB-dan teamID olish
    }));

    console.log("Yuklangan teams:", teams); // Teams massivini tekshiring
    renderDropdown("teamSelect", "teamDropdown");
  } catch (err) {
    console.warn("API ishlamayapti, statik JSON ishlatilmoqda", err);
  }
}

loadTeams();

function renderDropdown(selectId, dropdownId) {
  const box = document.getElementById(selectId);
  const list = document.getElementById(dropdownId);
  list.innerHTML = ""; // Avvalgi elementlarni tozalash

  // Jamoalarni render qilish
  teams.forEach((team) => {
    // Uy va chet jamoalarini ajratib ko'rsatish
    const li = document.createElement("li");
    li.className = "team-item";
    li.innerHTML = `<img src="${team.logo}" class="team-logo"> ${team.teamName}`;

    li.addEventListener("click", () => {
      // Home team tanlansa
      if (!selectedHomeTeam) {
        selectedHomeTeam = team;
        box.innerHTML = `<img src="${team.logo}" class="team-logo"> ${team.teamName} (Home)`;
        console.log("Home Team:", selectedHomeTeam); // Home jamoa obyektini tekshiring
        console.log("Home Team ID:", selectedHomeTeam.teamID); // Home teamID ni consolega chiqarish
      }
      // Away team tanlansa
      else if (!selectedAwayTeam) {
        selectedAwayTeam = team;
        box.innerHTML = `<img src="${team.logo}" class="team-logo"> ${team.teamName} (Away)`;
        console.log("Away Team:", selectedAwayTeam); // Away jamoa obyektini tekshiring
        console.log("Away Team ID:", selectedAwayTeam.teamID); // Away teamID ni consolega chiqarish
        addMatchToList(); // O'yin qo'shish
      }
      updateDropdownOptions();
    });

    list.appendChild(li);
  });

  // Dropdownni ochish va yopish
  box.addEventListener("click", (e) => {
    document.querySelectorAll(".dropdown").forEach((d) => {
      if (d !== list) {
        d.classList.add("hidden"); // Boshqa dropdownlarni yashirish
      }
    });
    list.classList.toggle("hidden");
    e.stopPropagation();
  });
}

// ================= UPDATE DROPDOWN OPTIONS =================
function updateDropdownOptions() {
  const homeID = selectedHomeTeam?.teamID;
  const awayID = selectedAwayTeam?.teamID;

  document.querySelectorAll("#homeDropdown .team-item").forEach((li) => {
    li.style.opacity = li.textContent.trim() === awayID ? 0.4 : 1;
    li.style.pointerEvents = li.textContent.trim() === awayID ? "none" : "auto";
  });
  document.querySelectorAll("#awayDropdown .team-item").forEach((li) => {
    li.style.opacity = li.textContent.trim() === homeID ? 0.4 : 1;
    li.style.pointerEvents = li.textContent.trim() === homeID ? "none" : "auto";
  });
}

function addMatchToList() {
  if (!selectedHomeTeam || !selectedAwayTeam) {
    alert("Jamolarni tanlang!");
    return;
  }
  if (selectedHomeTeam.teamID === selectedAwayTeam.teamID) {
    console.log("Ikki jamoa ham bir xil bo'lishi mumkin emas.");
    return;
  }

  const match = {
    home: selectedHomeTeam.teamID,
    away: selectedAwayTeam.teamID,
    homeLogo: selectedHomeTeam.logo,
    awayLogo: selectedAwayTeam.logo,
    homeID: selectedHomeTeam.teamID, // Home team ID
    awayID: selectedAwayTeam.teamID, // Away team ID
    homePlayers: selectedHomeTeam.playersTop, // Home jamoa o'yinchilari
    awayPlayers: selectedAwayTeam.playersTop, // Away jamoa o'yinchilari
    golHomePlayerTop: [], // Home jamoasidan gol urgan o'yinchilar (bo'sh)
    golAwayPlayerTop: [], // Away jamoasidan gol urgan o'yinchilar (bo'sh)
    golAsestHomePlayerTop: [], // Home jamoasidan assist qilgan o'yinchilar (bo'sh)
    golAsestAwayPlayerTop: [], // Away jamoasidan assist qilgan o'yinchilar (bo'sh)
    yellowCardHomePlayerTop: [], // Home jamoasidan sariq kartochkalarni olgan o'yinchilar (bo'sh)
    yellowCardAwayPlayerTop: [], // Away jamoasidan sariq kartochkalarni olgan o'yinchilar (bo'sh)
    redCardHomePlayerTop: [], // Home jamoasidan qizil kartochkalarni olgan o'yinchilar (bo'sh)
    redCardAwayPlayerTop: [], // Away jamoasidan qizil kartochkalarni olgan o'yinchilar (bo'sh)
    InjuryHomePlayerTop: [], // Home jamoasidan jarohat olgan o'yinchilar (bo'sh)
    InjuryAwayPlayerTop: [], // Away jamoasidan jarohat olgan o'yinchilar (bo'sh)
    matchDate: "", // O'yin sanasi
  };

  matches.push(match);

  const list = document.getElementById("matchList");
  const div = document.createElement("div");
  div.className = "match-item";

  const statsBtn = document.createElement("button");
  statsBtn.className = "toggleStatsBtn";
  statsBtn.textContent = "👁️ stats";

  const removeBtn = document.createElement("button");
  removeBtn.className = "removeMatchBtn";
  removeBtn.innerHTML = "🗑️";

  const statsContainer = document.createElement("div");
  statsContainer.className = "mini-stats-container hidden";

  div.innerHTML = `
    <div class="match-teams">
      <img src="${match.homeLogo}" class="team-logo"> <b>${selectedHomeTeam.teamName}</b>
      <span class="vs-text">vs</span>
      <b>${selectedAwayTeam.teamName}</b><img src="${match.awayLogo}" class="team-logo">
    </div>
    <div class="match-goals"></div>
  `;

  div.appendChild(removeBtn);
  div.appendChild(statsBtn);
  div.appendChild(statsContainer);
  list.appendChild(div);

  removeBtn.addEventListener("click", () => {
    removeMatchFromList(div, match);
  });

  statsBtn.addEventListener("click", () => {
    statsContainer.classList.toggle("hidden");
    if (!statsContainer.classList.contains("hidden")) {
      statsContainer.innerHTML = "";
      renderMiniStats(match, statsContainer); // Mini statslarni ko'rsatish
    }
  });

  // Tanlangan jamoalarni bo'shatish
  selectedHomeTeam = null;
  selectedAwayTeam = null;
}

function removeMiniStats(match) {
  const matchStatsContainer = document.getElementById("matchStatsContainer");

  // Statlarni o'chirish
  const statsDivs = matchStatsContainer.querySelectorAll(".mini-match-stats");

  statsDivs.forEach((div) => {
    const teams = div.querySelectorAll(".team-mini-stats strong");
    const homeTeamID = teams[0]?.textContent.trim(); // Home team ID
    const awayTeamID = teams[1]?.textContent.trim(); // Away team ID

    // O‘yin bilan mos bo‘lgan mini statsni olib tashlash
    if (
      (homeTeamID === match.home && awayTeamID === match.away) ||
      (homeTeamID === match.away && awayTeamID === match.home)
    ) {
      div.remove(); // Mini statistika bloklarini olib tashlash
    }
  });
}

function renderMiniStats(match, statsContainer) {
  // Jamoalarni topish
  const homeTeam = teams.find((t) => t.teamID === match.home);
  const awayTeam = teams.find((t) => t.teamID === match.away);

  if (!homeTeam || !awayTeam) return; // Agar jamoalar topilmasa, chiqish

  const matchDiv = document.createElement("div");
  matchDiv.classList.add("mini-match-stats");

  // Statsni hisoblash uchun faqat kerakli parametrlarni olish
  const calcStats = (team) => {
    const stats = {
      goalsFor: 0,
      goalsAgainst: 0,
    };

    // Oxirgi 5 o'yindagi statistikalarni olish
    team.lastMatchesFive.forEach((match) => {
      if (match.home === team.teamName) {
        stats.goalsFor += match.homeGoals;
        stats.goalsAgainst += match.awayGoals;
      } else if (match.away === team.teamName) {
        stats.goalsFor += match.awayGoals;
        stats.goalsAgainst += match.homeGoals;
      }
    });

    return stats;
  };

  // Home va away jamoalari uchun statistikalarni hisoblash
  const homeStats = calcStats(homeTeam);
  const awayStats = calcStats(awayTeam);

  // Gol urish va o'tkazilgan gollarni foizda hisoblash
  const calcPercents = (stats) => {
    const totalGoals = stats.goalsFor + stats.goalsAgainst;
    const attackPercent = totalGoals ? (stats.goalsFor / totalGoals) * 100 : 0;
    const defensePercent = totalGoals
      ? (stats.goalsAgainst / totalGoals) * 100
      : 0;
    return { attackPercent, defensePercent };
  };

  const homePerc = calcPercents(homeStats);
  const awayPerc = calcPercents(awayStats);

  // Taxminiy hisobni hisoblash
  const predictedScore = `${Math.round(homeStats.goalsFor / 5)}-${Math.round(
    awayStats.goalsFor / 5
  )}`;

  // Home jamoasi uchun statistikalar
  const homeDiv = document.createElement("div");
  homeDiv.classList.add("team-mini-stats");
  homeDiv.innerHTML = `
    <strong>${homeTeam.teamName}</strong><br>
    Gol urish: ${
      homeStats.goalsFor
    } (o'rtacha: ${homePerc.attackPercent.toFixed(0)}%)<br>
    O'tkazilgan gollar: ${
      homeStats.goalsAgainst
    } (o'rtacha: ${homePerc.defensePercent.toFixed(0)}%)<br>
    <div class="progress-container">
      <div class="progress-bar" style="width:${
        homePerc.attackPercent
      }%; background-color:green">Gol urish: ${homePerc.attackPercent.toFixed(
    0
  )}%</div>
      <div class="progress-bar" style="width:${
        homePerc.defensePercent
      }%; background-color:red">Gol o'tkazish: ${homePerc.defensePercent.toFixed(
    0
  )}%</div>
    </div>
  `;

  // Away jamoasi uchun statistikalar
  const awayDiv = document.createElement("div");
  awayDiv.classList.add("team-mini-stats");
  awayDiv.innerHTML = `
    <strong>${awayTeam.teamName}</strong><br>
    Gol urish: ${
      awayStats.goalsFor
    } (o'rtacha: ${awayPerc.attackPercent.toFixed(0)}%)<br>
    O'tkazilgan gollar: ${
      awayStats.goalsAgainst
    } (o'rtacha: ${awayPerc.defensePercent.toFixed(0)}%)<br>
    <div class="progress-container">
      <div class="progress-bar" style="width:${
        awayPerc.attackPercent
      }%; background-color:green">Gol urish: ${awayPerc.attackPercent.toFixed(
    0
  )}%</div>
      <div class="progress-bar" style="width:${
        awayPerc.defensePercent
      }%; background-color:red">Gol o'tkazish: ${awayPerc.defensePercent.toFixed(
    0
  )}%</div>
    </div>
  `;

  // Prediction ko'rsatish
  const predictionDiv = document.createElement("div");
  predictionDiv.classList.add("match-prediction");
  predictionDiv.innerHTML = `<strong>Predicted Score: </strong>${predictedScore}`;

  // Divni statsContainer-ga qo'shish
  matchDiv.appendChild(homeDiv);
  matchDiv.appendChild(awayDiv);
  matchDiv.appendChild(predictionDiv);
  statsContainer.appendChild(matchDiv);
}

// Modalni ochish uchun event listener
document.getElementById("OpenModalUpdate").addEventListener("click", () => {
  const updateScoreModal = document.getElementById("updateScoreModal");
  updateScoreModal.style.display = "block"; // Modalni ko'rsatish

  const updateForm = document.getElementById("updateScoreForm");
  updateForm.innerHTML = ""; // Modalni tozalash

  // O'yinlarni render qilish
  matches.forEach((match) => {
    const matchDiv = document.createElement("div");
    matchDiv.className = "match-update-item";
    matchDiv.setAttribute("data-home", match.home);
    matchDiv.setAttribute("data-away", match.away);

    // Home va Away jamoalari uchun o'yinchilarni select qilish
    const homePlayersOptions = match.homePlayers
      .map(
        (player) => `
      <option value="${player.playerID}">${player.name} (${player.position})</option>
    `
      )
      .join("");

    const awayPlayersOptions = match.awayPlayers
      .map(
        (player) => `
      <option value="${player.playerID}">${player.name} (${player.position})</option>
    `
      )
      .join("");

    matchDiv.innerHTML = `
      <div class="team-container">
        <div class="team-info">
          <img src="${match.homeLogo}" alt="${match.home} logo" class="team-logo">
          <strong>${match.home}</strong>
        </div>
        <div>
          <label for="homeGoals-${match.home}">Home Team Goals:</label>
          <select id="homeGoals-${match.home}">
            <option value="0">0</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
            <option value="5">5</option>
          </select>

          <!-- Home Gol Urgan o'yinchilar -->
          <div class="homeGoalsSelects"></div>

          <label for="homeYellowCard-${match.home}">Yellow Card:</label>
          <input type="number" id="homeYellowCard-${match.home}" value="0" />

          <div class="homeYellowCardSelects"></div>

          <label for="homePlayerInjury-${match.home}">Injury:</label>
          <input type="number" id="homePlayerInjury-${match.home}" value="0" />

          <div class="homeInjurySelects"></div>

          <label for="homePlayerAssists-${match.home}">Assists:</label>
          <input type="number" id="homePlayerAssists-${match.home}" value="0" />

          <div class="homeAssistsSelects"></div>
        </div>
      </div>

      <div class="team-container">
        <div class="team-info">
          <img src="${match.awayLogo}" alt="${match.away} logo" class="team-logo">
          <strong>${match.away}</strong>
        </div>
        <div>
          <label for="awayGoals-${match.away}">Away Team Goals:</label>
          <select id="awayGoals-${match.away}">
            <option value="0">0</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
            <option value="5">5</option>
          </select>

          <!-- Away Gol Urgan o'yinchilar -->
          <div class="awayGoalsSelects"></div>

          <label for="awayYellowCard-${match.away}">Yellow Card:</label>
          <input type="number" id="awayYellowCard-${match.away}" value="0" />

          <div class="awayYellowCardSelects"></div>

          <label for="awayPlayerInjury-${match.away}">Injury:</label>
          <input type="number" id="awayPlayerInjury-${match.away}" value="0" />

          <div class="awayInjurySelects"></div>

          <label for="awayPlayerAssists-${match.away}">Assists:</label>
          <input type="number" id="awayPlayerAssists-${match.away}" value="0" />

          <div class="awayAssistsSelects"></div>
        </div>
      </div>

      <!-- Match Date input -->
      <div class="team-container">
        <label for="matchDate-${match.home}-${match.away}">Match Date:</label>
        <input type="date" id="matchDate-${match.home}-${match.away}" name="matchDate" required>
      </div>
    `;
    updateForm.appendChild(matchDiv);

    // Event listenerlar - gol, kartochka va jarohatlarni kiritish
    handleSelects(match, matchDiv);
  });
});

// Gol sonini va kerakli selectlarni yangilash
function handleSelects(match, container) {
  console.log("Home Players:", match.homePlayers);
  console.log("Away Players:", match.awayPlayers);

  // Home gol soni
  container
    .querySelector(`#homeGoals-${match.home}`)
    .addEventListener("change", function () {
      const homeGoals = this.value;
      updatePlayerSelects("home", homeGoals, match.homePlayers, container);
    });

  // Away gol soni
  container
    .querySelector(`#awayGoals-${match.away}`)
    .addEventListener("change", function () {
      const awayGoals = this.value;
      updatePlayerSelects("away", awayGoals, match.awayPlayers, container);
    });

  // Yellow Card
  container
    .querySelector(`#homeYellowCard-${match.home}`)
    .addEventListener("input", function () {
      const yellowCardCount = this.value;
      updateCardSelects(
        "home",
        yellowCardCount,
        match.homePlayers,
        "yellow",
        container
      );
    });

  container
    .querySelector(`#awayYellowCard-${match.away}`)
    .addEventListener("input", function () {
      const yellowCardCount = this.value;
      updateCardSelects(
        "away",
        yellowCardCount,
        match.awayPlayers,
        "yellow",
        container
      );
    });

  // Injury
  container
    .querySelector(`#homePlayerInjury-${match.home}`)
    .addEventListener("input", function () {
      const injuryCount = this.value;
      updateInjurySelects("home", injuryCount, match.homePlayers, container);
    });

  container
    .querySelector(`#awayPlayerInjury-${match.away}`)
    .addEventListener("input", function () {
      const injuryCount = this.value;
      updateInjurySelects("away", injuryCount, match.awayPlayers, container);
    });

  // Assists
  container
    .querySelector(`#homePlayerAssists-${match.home}`)
    .addEventListener("input", function () {
      const assistCount = this.value;
      updateAssistSelects("home", assistCount, match.homePlayers, container);
    });

  container
    .querySelector(`#awayPlayerAssists-${match.away}`)
    .addEventListener("input", function () {
      const assistCount = this.value;
      updateAssistSelects("away", assistCount, match.awayPlayers, container);
    });
}

// Golga qarab o'yinchilarni tanlash
function updatePlayerSelects(team, goalCount, players, container) {
  const goalSelectDiv = container.querySelector(`.${team}GoalsSelects`);
  goalSelectDiv.innerHTML = ""; // Eski selectlarni tozalash

  for (let i = 0; i < goalCount; i++) {
    const select = document.createElement("select");
    select.innerHTML = `
      <option value="">Tanlang</option>
      ${players
        .map(
          (player) =>
            `<option value="${player.playerID}">${player.name}</option>`
        )
        .join("")}
    `;
    goalSelectDiv.appendChild(select);
  }
}

// Kartochka soniga qarab o'yinchilarni tanlash
function updateCardSelects(team, cardCount, players, cardType, container) {
  const cardSelectDiv = container.querySelector(
    `.${team}${cardType.charAt(0).toUpperCase() + cardType.slice(1)}CardSelects`
  );
  cardSelectDiv.innerHTML = ""; // Eski selectlarni tozalash

  for (let i = 0; i < cardCount; i++) {
    const select = document.createElement("select");
    select.innerHTML = `
      <option value="">Tanlang</option>
      ${players
        .map(
          (player) =>
            `<option value="${player.playerID}">${player.name}</option>`
        )
        .join("")}
    `;
    cardSelectDiv.appendChild(select);
  }
}

// Injury soniga qarab o'yinchilarni tanlash
function updateInjurySelects(team, injuryCount, players, container) {
  const injurySelectDiv = container.querySelector(`.${team}InjurySelects`);
  injurySelectDiv.innerHTML = ""; // Eski selectlarni tozalash

  for (let i = 0; i < injuryCount; i++) {
    const select = document.createElement("select");
    select.innerHTML = `
      <option value="">Tanlang</option>
      ${players
        .map(
          (player) =>
            `<option value="${player.playerID}">${player.name}</option>`
        )
        .join("")}
    `;
    injurySelectDiv.appendChild(select);
  }
}

// Assists soniga qarab o'yinchilarni tanlash
function updateAssistSelects(team, assistCount, players, container) {
  const assistSelectDiv = container.querySelector(`.${team}AssistsSelects`);
  assistSelectDiv.innerHTML = ""; // Eski selectlarni tozalash

  for (let i = 0; i < assistCount; i++) {
    const select = document.createElement("select");
    select.innerHTML = `
      <option value="">Tanlang</option>
      ${players
        .map(
          (player) =>
            `<option value="${player.playerID}">${player.name}</option>`
        )
        .join("")}
    `;
    assistSelectDiv.appendChild(select);
  }
}

// Ma'lumotlarni yuborish
document
  .getElementById("updateScoreSubmitBtn")
  .addEventListener("click", async (event) => {
    event.preventDefault(); // Formani yuborishni to'xtatish
    console.log("Form yuborilmoqda...");

    const updatedMatches = matches
      .map((match) => {
        const matchDiv = document.querySelector(
          `.match-update-item[data-home="${match.home}"][data-away="${match.away}"]`
        );
        if (!matchDiv) {
          return null;
        }

        const homeGoals = parseInt(
          matchDiv.querySelector(`#homeGoals-${match.home}`).value,
          10
        );
        const awayGoals = parseInt(
          matchDiv.querySelector(`#awayGoals-${match.away}`).value,
          10
        );

        const homeGoalsSelectsDiv = matchDiv.querySelector(".homeGoalsSelects");
        const awayGoalsSelectsDiv = matchDiv.querySelector(".awayGoalsSelects");

        const homeGoalIDs = homeGoalsSelectsDiv
          ? Array.from(homeGoalsSelectsDiv.querySelectorAll("select")).map(
              (select) => select.value
            )
          : [];
        const awayGoalIDs = awayGoalsSelectsDiv
          ? Array.from(awayGoalsSelectsDiv.querySelectorAll("select")).map(
              (select) => select.value
            )
          : [];

        const homeYellowCardSelectsDiv = matchDiv.querySelector(
          ".homeYellowCardSelects"
        );
        const awayYellowCardSelectsDiv = matchDiv.querySelector(
          ".awayYellowCardSelects"
        );

        const homeYellowCardIDs = homeYellowCardSelectsDiv
          ? Array.from(homeYellowCardSelectsDiv.querySelectorAll("select")).map(
              (select) => select.value
            )
          : [];
        const awayYellowCardIDs = awayYellowCardSelectsDiv
          ? Array.from(awayYellowCardSelectsDiv.querySelectorAll("select")).map(
              (select) => select.value
            )
          : [];

        const homeInjurySelectsDiv =
          matchDiv.querySelector(".homeInjurySelects");
        const awayInjurySelectsDiv =
          matchDiv.querySelector(".awayInjurySelects");

        const homeInjuryIDs = homeInjurySelectsDiv
          ? Array.from(homeInjurySelectsDiv.querySelectorAll("select")).map(
              (select) => select.value
            )
          : [];
        const awayInjuryIDs = awayInjurySelectsDiv
          ? Array.from(awayInjurySelectsDiv.querySelectorAll("select")).map(
              (select) => select.value
            )
          : [];

        const homeAssistSelectsDiv = matchDiv.querySelector(
          ".homeAssistsSelects"
        );
        const awayAssistSelectsDiv = matchDiv.querySelector(
          ".awayAssistsSelects"
        );

        const homeAssistIDs = homeAssistSelectsDiv
          ? Array.from(homeAssistSelectsDiv.querySelectorAll("select")).map(
              (select) => select.value
            )
          : [];
        const awayAssistIDs = awayAssistSelectsDiv
          ? Array.from(awayAssistSelectsDiv.querySelectorAll("select")).map(
              (select) => select.value
            )
          : [];

        const matchDate = matchDiv.querySelector(
          `#matchDate-${match.home}-${match.away}`
        ).value;

        const mapIdsToNames = (ids, players) =>
          ids
            .map((id) => {
              const player = players.find(
                (p) => String(p.playerID) === String(id)
              );
              return player ? player.name : null;
            })
            .filter(Boolean);

        const golHomePlayerTop = mapIdsToNames(homeGoalIDs, match.homePlayers);
        const golawayPlayerTop = mapIdsToNames(awayGoalIDs, match.awayPlayers);
        const yellowCardHomePlayerTop = mapIdsToNames(
          homeYellowCardIDs,
          match.homePlayers
        );
        const yellowCardAwayPlayerTop = mapIdsToNames(
          awayYellowCardIDs,
          match.awayPlayers
        );
        const InjuryHomePlayerTop = mapIdsToNames(
          homeInjuryIDs,
          match.homePlayers
        );
        const InjuryAwayPlayerTop = mapIdsToNames(
          awayInjuryIDs,
          match.awayPlayers
        );
        const golAsestHomePlayerTop = mapIdsToNames(
          homeAssistIDs,
          match.homePlayers
        );
        const golAsestAwayPlayerTop = mapIdsToNames(
          awayAssistIDs,
          match.awayPlayers
        );

        // Yuborilayotgan ma'lumotlar
        console.log({
          home: match.home,
          away: match.away,
          homeGoals,
          awayGoals,
          golHomePlayerTop,
          golawayPlayerTop,
          yellowCardHomePlayerTop,
          yellowCardAwayPlayerTop,
          InjuryHomePlayerTop,
          InjuryAwayPlayerTop,
          golAsestHomePlayerTop,
          golAsestAwayPlayerTop,
          matchDate,
        });

        return {
          home: match.home,
          away: match.away,
          homeGoals,
          awayGoals,
          golHomePlayerTop,
          golawayPlayerTop,
          yellowCardHomePlayerTop,
          yellowCardAwayPlayerTop,
          InjuryHomePlayerTop,
          InjuryAwayPlayerTop,
          golAsestHomePlayerTop,
          golAsestAwayPlayerTop,
          matchDate,
        };
      })
      .filter(Boolean);

    if (updatedMatches.length === 0) {
      alert("Yangilash uchun o‘yinlar topilmadi");
      return;
    }

    // Birinchi o'yinning home jamoa ID sini ishlatamiz
    const firstMatch = matches[0];
    const teamID = firstMatch?.homeID || firstMatch?.home;

    // Backendga yuborish
    try {
      const res = await fetch(`/api/updateTeam/${teamID}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lastMatchesFive: updatedMatches }),
      });

      if (!res.ok) throw new Error("Xatolik yuz berdi");
      showSuccessModal();
      resetModal();
    } catch (error) {
      console.error(error);
      alert("Serverda xatolik yuz berdi");
    }
  });

// Modalni ochish va saqlash tugmasi bilan bog'lanishni tekshirish

// ================= REMOVE MINI STATS =================

// Modalni ochish va saqlash tugmasi bilan bog'lanishni tekshirish

// Success modalni ko'rsatish
function showSuccessModal() {
  const successModal = document.getElementById("successModal");
  successModal.classList.remove("hidden"); // Success modalni ko'rsatish

  // Modalni 3 soniyadan so'ng avtomatik yopish
  setTimeout(() => {
    successModal.classList.add("hidden"); // Success modalni yopish
  }, 3000);
}

// Modalni tozalash
function resetModal() {
  const modal = document.getElementById("updateScoreModal");
  modal.style.display = "none"; // Modalni yopish

  // Modal ichidagi formani tozalash (input va select elementlarini tozalash)
  const inputs = document.querySelectorAll(
    "#updateScoreForm input, #updateScoreForm select"
  );
  inputs.forEach((input) => {
    if (input.type === "date") {
      input.value = ""; // Sana inputini tozalash
    } else {
      input.selectedIndex = 0; // Select elementini boshlang'ich holatga qaytarish
    }
  });
}

// Modalni yopish
document.getElementById("closeModal").addEventListener("click", () => {
  document.getElementById("updateScoreModal").style.display = "none"; // Modalni yopish
});

// Success modalni yopish
document.getElementById("closeSuccessModal").addEventListener("click", () => {
  document.getElementById("successModal").classList.add("hidden"); // Success modalni yopish
});

// ================= GENERATE COUPONS =================
// "Kupon yaratish" tugmasi bosilganda kupon yaratish
// Kupon yaratish tugmasi bosilganda
document.getElementById("generateCouponBtn").addEventListener("click", () => {
  generateCoupons();
});

// Kuponlarni yangilashda eski kuponlarni olib tashlash
function generateCoupons() {
  if (matches.length === 0) {
    console.log("matchlar yo'q");
    return;
  }

  const container = document.getElementById("couponsContainer");
  container.innerHTML = ""; // Avvalgi kuponlarni tozalash

  const total = 5; // Faqat 5 ta kupon yaratish

  // Web Workerni ishga tushirish
  const worker = new Worker("./worker.js");

  // Web Workerga ma'lumot yuborish
  worker.postMessage({ matches: matches, totalCoupons: total });

  // Web Worker orqali natijalarni olish
  worker.onmessage = function (e) {
    const allCoupons = e.data; // Kuponlar ro'yxati

    if (allCoupons.length === 0) {
      console.log("Kuponlar yaratilmadi");
      return;
    }

    // Kuponlarni DOMga qo'shish
    const fragment = document.createDocumentFragment();

    // Kuponlarni fragmentga qo'shish
    allCoupons.forEach((coupon, i) => {
      fragment.appendChild(renderCouponElement(coupon, i + 1));
    });

    // Fragmentni DOMga qo'shish
    container.appendChild(fragment);

    // DOM yangilanishi uchun animatsiya qo‘shish
    setTimeout(() => {
      container.style.transition = "opacity 0.5s ease-in-out";
      container.style.opacity = 1;
    }, 100);
  };

  // Web Workerda xato bo'lsa
  worker.onerror = function (err) {
    console.error("Worker xato berdi:", err);
  };
}

function renderCouponElement(coupon, num) {
  let html = `<div class="coupon"><h3>Express ${num}</h3>`;

  coupon.forEach((bet) => {
    html += `
      <div class="bet-row">
        <div class="div-logo-name">
          <img src="${bet.homeLogo}" class="team-logo"> <strong>${bet.home}</strong>
          <span class="vs-team">vs</span>
          <strong>${bet.away}</strong> <img src="${bet.awayLogo}" class="team-logo">
        </div>
        <div class="div-outcome">
          <span class="bet-description">${bet.outcome}</span>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  const div = document.createElement("div");
  div.innerHTML = html;
  return div;
}

// ================= REMOVE MATCH =================
function removeMatchFromList(div, match) {
  // 1️⃣ Statlarni olib tashlash: O‘yin olib tashlangandan so‘ng birinchi bo‘lib mini statsni olib tashlash
  removeMiniStats(match);

  // 2️⃣ O'yinni DOM'dan olib tashlash
  div.remove();

  // 3️⃣ `matches` ro'yxatidan o'yinni olib tashlash
  matches = matches.filter((m) => m !== match);

  // 4️⃣ Statlarni yangilash
  updateDropdownOptions();

  // 5️⃣ Kuponlarni yangilash
  regenerateCoupons();

  console.log("O'yin olib tashlandi:", match.home, "vs", match.away);

  // Agar o'yinlar ro'yxati bo'sh bo'lsa, kuponlar bo'sh bo'lishi kerak
  if (matches.length === 0) {
    const container = document.getElementById("couponsContainer");
    container.innerHTML = ""; // Kuponlarni tozalash
    console.log("Kuponlar bo'shatildi");
  }
}

function regenerateCoupons() {
  // Kuponlar qayta yaratiladi
  generateCoupons();
}
