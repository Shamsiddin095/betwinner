let leagues = [];
let matches = [];
let selectedHomeTeam = null;
let selectedAwayTeam = null;
let leagueData = { teams: [], topScorers: [] };

// ================= FETCH LEAGUES =================
async function loadLeagues() {
  try {
    const res = await fetch("/api/leagues", { cache: "no-store" });
    if (!res.ok) throw new Error("API not working");

    const data = await res.json();
    console.log("Leagues loaded from API");
    return data;

  } catch (err) {
    console.warn("API not working, using static JSON", err);

    const res = await fetch("./leagues.json");
    const data = await res.json();
    return data;
  }
}

loadLeagues()
  .then(data => {
    leagues = data;
    leagueData.teams = data[0]?.teams || [];
    leagueData.topScorers = data[0]?.topScorers || [];

    renderDropdown("homeSelect", "homeDropdown");
    renderDropdown("awaySelect", "awayDropdown");
  })
  .catch(err => {
    console.error("Failed to load leagues", err);
    alert("Failed to load league data");
  });

// ================= RENDER DROPDOWN =================
function renderDropdown(selectId, dropdownId) {
  const box = document.getElementById(selectId);
  const list = document.getElementById(dropdownId);
  list.innerHTML = "";

  box.addEventListener("click", e => {
    document.querySelectorAll('.dropdown').forEach(d => { if(d !== list) d.classList.add('hidden'); });
    list.classList.toggle("hidden");
    e.stopPropagation();
  });

  document.addEventListener('click', () => { list.classList.add('hidden'); });

  leagues.forEach(l => {
    const li = document.createElement("li");
    li.className = "league-title";
    li.innerHTML = `<img src="${l.logo}" class="league-logo"> ${l.name}`;
    list.appendChild(li);

    l.teams.forEach(t => {
      const item = document.createElement("li");
      item.className = "team-item";
      item.innerHTML = `<img src="${t.logo}" class="team-logo"> ${t.name}`;

      item.addEventListener("click", ev => {
        box.innerHTML = `<img src="${t.logo}" class="team-logo"> ${t.name}`;
        box.dataset.logo = t.logo;
        box.dataset.value = t.name;

        if (selectId === "homeSelect") selectedHomeTeam = { ...t };
        if (selectId === "awaySelect") selectedAwayTeam = { ...t };

        list.classList.add("hidden");
        updateDropdownOptions();

        // Avtomatik match qo'shish
        if (selectedHomeTeam && selectedAwayTeam) {
          addMatchToList();
        }

        ev.stopPropagation();
      });

      list.appendChild(item);
    });
  });
}

// ================= UPDATE DROPDOWN OPTIONS =================
function updateDropdownOptions() {
  const homeName = selectedHomeTeam?.name;
  const awayName = selectedAwayTeam?.name;

  document.querySelectorAll('#homeDropdown .team-item').forEach(li => {
    li.style.opacity = li.textContent.trim() === awayName ? 0.4 : 1;
    li.style.pointerEvents = li.textContent.trim() === awayName ? 'none' : 'auto';
  });
  document.querySelectorAll('#awayDropdown .team-item').forEach(li => {
    li.style.opacity = li.textContent.trim() === homeName ? 0.4 : 1;
    li.style.pointerEvents = li.textContent.trim() === homeName ? 'none' : 'auto';
  });
}

// ================= ADD MATCH =================
function addMatchToList() {
  if (!selectedHomeTeam || !selectedAwayTeam) {
    alert("Jamolarni tanlang!");
    return;
  }
  if (selectedHomeTeam.name === selectedAwayTeam.name) {
    console.log("Ikki jamoa ham bir xil bo'lishi mumkin emas.");
    return;
  }

  let strong = "";
  document.getElementsByName('strongTeam').forEach(r => {
    if (r.checked) strong = r.value;
  });

  const match = {
    home: selectedHomeTeam.name,
    away: selectedAwayTeam.name,
    homeLogo: selectedHomeTeam.logo,
    awayLogo: selectedAwayTeam.logo,
    strong,
    homeGoalsRange: [0, 1, 2, 3, 4, 5, 6, 7],
    awayGoalsRange: [0, 1, 2, 3, 4, 5, 6, 7]
  };

  matches.push(match);
  const list = document.getElementById('matchList');
  const div = document.createElement('div');
  div.className = 'match-item';

  const removeBtn = document.createElement('button');
  removeBtn.className = 'removeMatchBtn';
  removeBtn.innerHTML = '🗑️';

  const statsBtn = document.createElement('button');
  statsBtn.className = 'toggleStatsBtn';
  statsBtn.textContent = '👁️';

  const statsContainer = document.createElement('div');
  statsContainer.className = 'mini-stats-container hidden';

  div.innerHTML = `
    <div class="match-teams">
      <img src="${match.homeLogo}" class="team-logo"> <b>${match.home}</b>
      <span class="vs-text">vs</span>
      <b>${match.away}</b><img src="${match.awayLogo}" class="team-logo">
    </div>
    <div class="match-goals"></div>
  `;

  div.appendChild(removeBtn);
  div.appendChild(statsBtn);
  div.appendChild(statsContainer);
  list.appendChild(div);

  removeBtn.addEventListener('click', () => {
    removeMatchFromList(div, match);
  });

  statsBtn.addEventListener('click', () => {
    statsContainer.classList.toggle('hidden');
    if (!statsContainer.classList.contains('hidden')) {
      statsContainer.innerHTML = '';
      renderMiniStats(match, statsContainer);
    }
  });

// O'yin qo'shilgandan so'ng, ikkita selectni bo'shatish
document.getElementById("homeSelect").innerHTML = '<span class="team-emoji" style="font-size: 50px;">🏠</span>'; // Uy jamoa uchun
document.getElementById("awaySelect").innerHTML = '<span class="team-emoji" style="font-size: 50px;">✈️</span>'; // Mehmon jamoa uchun

  
  // Tanlangan jamoalarni bo'shatish
  selectedHomeTeam = null;
  selectedAwayTeam = null;
}




// ================= GENERATE COUPONS =================
// "Kupon yaratish" tugmasi bosilganda kupon yaratish
// Kupon yaratish tugmasi bosilganda
document.getElementById('generateCouponBtn').addEventListener('click', () => {
  generateCoupons();
});

// Kuponlar yaratish
function generateCoupons() {
  if (matches.length === 0) {
    console.log("matchlar tozalandi");
    return;
  }

  const container = document.getElementById('couponsContainer');
  container.innerHTML = '';
  const total = parseInt(document.getElementById('couponCountSelect').value);

  // Har bir match uchun isxodlarni olish
  const allBets = matches.map(m => generateBetOptions(m));

  // Barcha kombinatsiyalarni yaratish
  let allCoupons = cartesian(allBets);

  // G'azabni tasodifiylashtirish
  allCoupons.sort(() => Math.random() - 0.5);
  allCoupons = allCoupons.slice(0, total);

  // Renderingni animatsiya bilan qo‘llab-quvvatlash
  allCoupons.forEach((coupon, i) => {
    container.innerHTML += renderCoupon(coupon, i + 1);
  });

  // DOMni yangilashdan keyin qayta render qilish
  setTimeout(() => {
    container.style.transition = "opacity 0.5s ease-in-out";
    container.style.opacity = 1;
  }, 100);
}



function generateBetOptions(match) {
  let bets = [];

  // G'alaba (Home), G'alaba (Away), Durang
  bets.push({ 
    outcome: 'ikkala jamoa gol uradi:Ha', 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,  // Logo qo'shildi
    awayLogo: match.awayLogo   // Logo qo'shildi
  });
  bets.push({ 
    outcome: "Qo'shaloq imkoniyat:1X", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
  bets.push({ 
    outcome: "Qo'shaloq imkoniyat:2X", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });

  // Total 0.5 (Home+Away Goals)
  bets.push({ 
    outcome: "Total:(1.5)dan ko'p", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
  bets.push({ 
    outcome: "1-jamoa taymlarni birida yutadi:Ha", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });

  // Total 1.5 (Home+Away Goals)
  bets.push({ 
    outcome: "2-jamoa taymlarni birida yutadi:Ha", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
  bets.push({ 
    outcome: "1-ning Individual totali:(0.5) dan Ko'p", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });

  // Total 2.5 (Home+Away Goals)
  bets.push({ 
    outcome: "2-ning Individual totali:(0.5) dan Ko'p", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
  bets.push({ 
    outcome: "1X2 G'1", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
 bets.push({ 
      outcome: "1X2 G'2", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
   bets.push({ 
    outcome: "1-jamoa taymlarni birida yutadi: Ha", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
   bets.push({ 
    outcome: "1-jamoa taymlarni birida yutadi: Yo'q",
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
   bets.push({ 
    outcome: "Qo'shaloq imkoniyat: 12", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
   bets.push({ 
    outcome: "Total 3.5 Oz", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
   bets.push({ 
    outcome: "Hech bo'lmaganda bitta jamoa uradi: Total (1.5) dan Ko'p:Ha", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
  bets.push({ 
    outcome: "Penalti bo'lmaydi va O'yindan chetlatish bo'lmaydi:Ha", 
    home: match.home, 
    away: match.away, 
    homeLogo: match.homeLogo,
    awayLogo: match.awayLogo
  });
  return bets;
}









function cartesian(arr) {
  return arr.reduce((a, b) => {
    let r = [];
    a.forEach(x => { b.forEach(y => r.push(x.concat([y]))); });
    return r;
  }, [[]]);
}

function renderCoupon(coupon, num) {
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
  return html;
}




// ================= REMOVE MATCH =================
function removeMatchFromList(div, match) {
  // 1️⃣ Statlarni olib tashlash: O‘yin olib tashlangandan so‘ng birinchi bo‘lib mini statsni olib tashlash
  removeMiniStats(match);

  // 2️⃣ O'yinni DOM'dan olib tashlash
  div.remove();

  // 3️⃣ `matches` ro'yxatidan o'yinni olib tashlash
  matches = matches.filter(m => m !== match);

  // 4️⃣ Statlarni yangilash
  updateDropdownOptions();

  // 5️⃣ Kuponlarni yangilash
  regenerateCoupons();

  console.log('O\'yin olib tashlandi:', match.home, 'vs', match.away);
  
  // Agar o'yinlar ro'yxati bo'sh bo'lsa, kuponlar bo'sh bo'lishi kerak
  if (matches.length === 0) {
    const container = document.getElementById('couponsContainer');
    container.innerHTML = ''; // Kuponlarni tozalash
    console.log('Kuponlar bo\'shatildi');
  }
}


function regenerateCoupons() {
  // Kuponlar qayta yaratiladi
  generateCoupons();
}
// ================= REMOVE MINI STATS =================
function removeMiniStats(match) {
  const matchStatsContainer = document.getElementById("matchStatsContainer");

  // Statlarni o'chirish
  const statsDivs = matchStatsContainer.querySelectorAll('.mini-match-stats');
  
  statsDivs.forEach(div => {
    const teams = div.querySelectorAll('.team-mini-stats strong'); 
    const homeTeamName = teams[0]?.textContent.trim(); // Home team name
    const awayTeamName = teams[1]?.textContent.trim(); // Away team name

    // O‘yin bilan mos bo‘lgan mini statsni olib tashlash
    if ((homeTeamName === match.home && awayTeamName === match.away) || 
        (homeTeamName === match.away && awayTeamName === match.home)) {
      div.remove(); // Mini statistika bloklarini olib tashlash
    }
  });
}
// ================= RENDER MINI STATS =================
function renderMiniStats(match, statsContainer) {
  const homeTeam = leagues[0]?.teams.find(t => t.name === match.home);
  const awayTeam = leagues[0]?.teams.find(t => t.name === match.away);

  if (!homeTeam || !awayTeam) return;

  const matchDiv = document.createElement("div");
  matchDiv.classList.add("mini-match-stats");

  // Top scorerlarni topish va jamoaga bog'lash
  homeTeam.topScorer = leagues[0]?.topScorers?.find(p => p.club === homeTeam.name) || null;
  awayTeam.topScorer = leagues[0]?.topScorers?.find(p => p.club === awayTeam.name) || null;

  // Foizlarni hisoblash
  const calcPercents = (team) => {
    const totalGoals = team.goalsFor + team.goalsAgainst;
    const attackPercent = totalGoals ? (team.goalsFor / totalGoals * 100) : 0;
    const defensePercent = totalGoals ? (team.goalsAgainst / totalGoals * 100) : 0;
    let attackColor = "green";
    let defenseColor = "red";
    if (team.goalsFor === team.goalsAgainst) { attackColor = defenseColor = "orange"; }
    else if (team.goalsFor < team.goalsAgainst) { attackColor = "red"; defenseColor = "green"; }
    return { attackPercent, defensePercent, attackColor, defenseColor };
  };

  const homePerc = calcPercents(homeTeam);
  const awayPerc = calcPercents(awayTeam);

  // Gollar farqi to'g'ri hisoblanayotganiga ishonch hosil qilish
  const homeGoalDifference = homeTeam.goalsFor - homeTeam.goalsAgainst;
  const awayGoalDifference = awayTeam.goalsFor - awayTeam.goalsAgainst;

  // Home jamoa
  const homeDiv = document.createElement("div");
  homeDiv.classList.add("team-mini-stats");
  homeDiv.innerHTML = `
    <strong>${homeTeam.name}</strong> (Turnir jadvali: ${homeTeam.position || '-'})<br>
     ochko: ${homeTeam.points || 0} <br>  <!-- Jami ochkolarni qo'shish -->
    gol: ${homeTeam.goalsFor || 0} <br>
    o'tkazilgan gollar: ${homeTeam.goalsAgainst || 0} <br>
    Gol farqi: ${homeGoalDifference} <br> <!-- Gollar farqini to'g'ri ko'rsatish -->
    o'yin: ${homeTeam.played || 0} <br>
    g'alaba: ${homeTeam.wins || 0} <br>
    Durrang: ${homeTeam.draws || 0} <br>
    Mag'lubiyat: ${homeTeam.losses || 0} <br>
    Top fudbolchi: ${homeTeam.topScorer
      ? `<img src="${homeTeam.topScorer.photo || ''}" width="30"> ${homeTeam.topScorer.name} (${homeTeam.topScorer.goals})${homeTeam.topScorer.rank ? ` — #${homeTeam.topScorer.rank}` : ''}`
      : 'N/A'} <br>
    <div class="progress-container">
      <div class="progress-bar" style="width:${homePerc.attackPercent}%; background-color:${homePerc.attackColor}">Gol urish: ${homePerc.attackPercent.toFixed(0)}%</div>
      <div class="progress-bar" style="width:${homePerc.defensePercent}%; background-color:${homePerc.defenseColor}">Gol o'tkazish: ${homePerc.defensePercent.toFixed(0)}%</div>
    </div>
  `;

  // Away jamoa
  const awayDiv = document.createElement("div");
  awayDiv.classList.add("team-mini-stats");
  awayDiv.innerHTML = `
    <strong>${awayTeam.name}</strong> (Turnir jadvali: ${awayTeam.position || '-'})<br>
    Ochkolar: ${awayTeam.points || 0} <br>  
    Urilgan gollar: ${awayTeam.goalsFor || 0} <br>
    O‘tkazilgan gollar: ${awayTeam.goalsAgainst || 0} <br>
    Gol farqi: ${awayGoalDifference} <br> <!-- Gollar farqini to'g'ri ko'rsatish -->
    o'yin: ${awayTeam.played || 0} <br>
    g'alaba: ${awayTeam.wins || 0} <br>
    Durrang: ${awayTeam.draws || 0} <br>
    Mag'lubiyat: ${awayTeam.losses || 0} <br>
    Top fudbolchi: ${awayTeam.topScorer
      ? `<img src="${awayTeam.topScorer.photo || ''}" width="30"> ${awayTeam.topScorer.name} (${awayTeam.topScorer.goals})${awayTeam.topScorer.rank ? ` — #${awayTeam.topScorer.rank}` : ''}`
      : 'N/A'} <br>
    <div class="progress-container">
      <div class="progress-bar" style="width:${awayPerc.attackPercent}%; background-color:${awayPerc.attackColor}">Gol urish: ${awayPerc.attackPercent.toFixed(0)}%</div>
      <div class="progress-bar" style="width:${awayPerc.defensePercent}%; background-color:${awayPerc.defenseColor}">Gol o'tkazish: ${awayPerc.defensePercent.toFixed(0)}%</div>
    </div>
  `;

  matchDiv.appendChild(homeDiv);
  matchDiv.appendChild(awayDiv);
  statsContainer.appendChild(matchDiv);
}


// Modalni ochish
// Modalni ochish
// Modalni ochish
// ================= OPEN MODAL =================
document.getElementById('updateScoreForm').addEventListener('submit', async (event) => {
  event.preventDefault(); // Formani yuborishni to'xtatish

  const updatedMatches = matches.map(match => {
    // Goals inputlarini tekshirish
    const homeGoals = parseInt(document.getElementById(`homeGoals-${match.home}-${match.away}`).value);
    const awayGoals = parseInt(document.getElementById(`awayGoals-${match.home}-${match.away}`).value);

    // Agar gol qiymatlari noto'g'ri bo'lsa, foydalanuvchini ogohlantirish
    if (isNaN(homeGoals) || isNaN(awayGoals)) {
      alert("Iltimos, gol qiymatlarini to'g'ri kiriting.");
      return null; // O'yin noto'g'ri qiymatlar bilan yuborilmasin
    }

    return {
      homeTeam: match.home,
      awayTeam: match.away,
      homeGoals,
      awayGoals
    };
  }).filter(match => match !== null); // Null bo'lgan matchlarni olib tashlash

  if (updatedMatches.length === 0) {
    alert("Barcha o'yinlar yangilandi!");
    return;
  }

  try {
    // Bir nechta o'yinni yangilash uchun POST so'rovi yuborish
    const res = await fetch('/api/updateAll', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ matches: updatedMatches }),
    });

    if (!res.ok) {
      throw new Error('Serverda xatolik yuz berdi');
    }

    const data = await res.json();
    console.log(data.message);

    // Modalni yopish
    document.getElementById('updateScoreModal').style.display = 'none';

    // Statlarni yangilash
    updatedMatches.forEach(match => {
      updateTeamStats(match.homeTeam, match.awayTeam, match.homeGoals, match.awayGoals);
    });

    alert("Barcha o'yinlar yangilandi!");
  } catch (error) {
    console.error('Error:', error);
    alert("Serverda xatolik yuz berdi.");
  }
});

// Modalni ochish va saqlash tugmasi bilan bog'lanishni tekshirish
document.getElementById('OpenModalUpdate').addEventListener('click', () => {
  const updateScoreModal = document.getElementById('updateScoreModal');
  updateScoreModal.style.display = 'block'; // Modalni ko'rsatish

  const updateForm = document.getElementById('updateScoreForm');
  updateForm.innerHTML = ''; // Modalni tozalash

  matches.forEach(match => {
    const matchDiv = document.createElement('div');
    matchDiv.className = 'match-update-item';
    matchDiv.innerHTML = `
      <div class="team-container">
        <div class="team-info">
          <img src="${match.homeLogo}" alt="${match.home} logo" class="team-logo">
          <strong>${match.home}</strong>
        </div>

        <div class="score-input">
          <select id="homeGoals-${match.home}-${match.away}" name="homeGoals" required>
            ${[...Array(13).keys()].map(i => `<option value="${i}">${i}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="team-container">
        <div class="score-input">
          <select id="awayGoals-${match.home}-${match.away}" name="awayGoals" required>
            ${[...Array(13).keys()].map(i => `<option value="${i}">${i}</option>`).join('')}
          </select>
        </div>
        <div class="team-info">
          <img src="${match.awayLogo}" alt="${match.away} logo" class="team-logo">
          <strong>${match.away}</strong>
        </div>
      </div>
    `;
    updateForm.appendChild(matchDiv);
  });
});


// Modalni yopish
document.getElementById('closeModal').addEventListener('click', () => {
  document.getElementById('updateScoreModal').style.display = 'none'; // Modalni yopish
});

// Saqlash tugmasini tekshirish
document.getElementById('updateScoreSubmitBtn').addEventListener('click', (event) => {
  event.preventDefault(); // Formani yuborishni to'xtatish
  document.getElementById('updateScoreForm').dispatchEvent(new Event('submit'));
});



// Statlarni yangilash
// Statlarni yangilash funksiyasi
// Statlarni yangilash funksiyasi
function updateTeamStats(homeTeam, awayTeam, homeGoals, awayGoals) {
  // Iterate through all the leagues
  leagues.forEach(league => {
    league.teams.forEach(team => {
      // Home team stats update
      if (team.name === homeTeam) {
        // Update played matches
        team.played += 1;
        // Update goals for and goals against
        team.goalsFor += homeGoals;
        team.goalsAgainst += awayGoals;
        // Update goal difference
        team.goalDifference = team.goalsFor - team.goalsAgainst;

        // Update wins, draws, losses
        if (homeGoals > awayGoals) {
          team.wins += 1;
          team.points += 3; // 3 points for a win
        } else if (homeGoals === awayGoals) {
          team.draws += 1;
          team.points += 1; // 1 point for a draw
        } else {
          team.losses += 1;
        }
      }

      // Away team stats update
      if (team.name === awayTeam) {
        // Update played matches
        team.played += 1;
        // Update goals for and goals against
        team.goalsFor += awayGoals;
        team.goalsAgainst += homeGoals;
        // Update goal difference
        team.goalDifference = team.goalsFor - team.goalsAgainst;

        // Update wins, draws, losses
        if (awayGoals > homeGoals) {
          team.wins += 1;
          team.points += 3; // 3 points for a win
        } else if (homeGoals === awayGoals) {
          team.draws += 1;
          team.points += 1; // 1 point for a draw
        } else {
          team.losses += 1;
        }
      }
    });
  });

  // Re-render the dropdown lists to reflect the updated stats
  renderDropdown("homeSelect", "homeDropdown");
  renderDropdown("awaySelect", "awayDropdown");
}





