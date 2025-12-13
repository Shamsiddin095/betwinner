let leagues = [];
let matches = [];
let selectedHomeTeam = null;
let selectedAwayTeam = null;
let leagueData = { teams: [], topScorers: [] };

// ================= FETCH LEAGUES =================
async function loadLeagues() {
  try {
    // 1️⃣ Avval serverdan urinib ko‘ramiz
    const res = await fetch("/api/leagues", { cache: "no-store" });
    if (!res.ok) throw new Error("API ishlamadi");

    const data = await res.json();
    console.log("Leagues API dan yuklandi");
    return data;

  } catch (err) {
    console.warn("API ishlamadi, static JSON ishlatilmoqda", err);

    // 2️⃣ Agar server yiqilsa — static JSON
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
    console.error("Hech qayerdan liga yuklanmadi", err);
    alert("Liga ma’lumotlari yuklanmadi");
  });

// ================= RENDER DROPDOWN =================
function renderDropdown(selectId, dropdownId) {
  const box = document.getElementById(selectId);
  const list = document.getElementById(dropdownId);
list.innerHTML = "";
  box.addEventListener("click", e => {
    document.querySelectorAll('.dropdown').forEach(d => { if(d!==list) d.classList.add('hidden'); });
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
        box.dataset.value = t.name;
        box.dataset.logo = t.logo;

        if(selectId === "homeSelect") selectedHomeTeam = {...t};
        if(selectId === "awaySelect") selectedAwayTeam = {...t};

        list.classList.add("hidden");
        updateDropdownOptions();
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
document.getElementById('addMatchBtn').addEventListener('click', () => {
  if(!selectedHomeTeam || !selectedAwayTeam) { alert("Select both home & away team"); return; }
  if(selectedHomeTeam.name === selectedAwayTeam.name) { alert("Home and Away cannot be same"); return; }

  let strong = "";
  document.getElementsByName('strongTeam').forEach(r => { if(r.checked) strong = r.value; });

  const match = {
    home: selectedHomeTeam.name,
    away: selectedAwayTeam.name,
    homeLogo: selectedHomeTeam.logo,
    awayLogo: selectedAwayTeam.logo,
    strong,
    homeGoalsRange: [0,1,2,3,4],
    awayGoalsRange: [0,1,2,3,4]
  };

  matches.push(match);
  addMatchToList(match);
  renderMiniStats(selectedHomeTeam, selectedAwayTeam);
});

// ================= ADD MATCH TO LIST =================
// ================= O'YINNI RO'YXATDAN OLIB TASHLASH =================
// ================= ADD MATCH TO LIST =================
// ================= ADD MATCH TO LIST =================
// ================= ADD MATCH TO LIST =================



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

function regenerateCoupons() {
  const container = document.getElementById('couponsContainer');
  container.innerHTML = ''; // Kuponlarni tozalash

  if (matches.length === 0) return; // Agar o'yinlar bo'lmasa, kupon yaratmaydi

  const total = parseInt(document.getElementById('couponCountSelect').value); // Tanlangan kupon soni

  const allScores = matches.map(m => generateAllPossibleScores(m)); // Barcha o'yinlar uchun mumkin bo'lgan natijalar
  let allCoupons = cartesian(allScores); // Barcha kombinatsiyalarni olish
  allCoupons.sort(() => Math.random() - 0.5); // Tasodifiy tartiblash
  allCoupons = allCoupons.slice(0, total); // Tanlangan kupon soniga mos ravishda qisqartirish

  // Kuponlarni ekranga chiqarish
  allCoupons.forEach((coupon, i) => {
    container.innerHTML += renderCoupon(coupon, i + 1);
  });
}

// ================= ADD MATCH TO LIST =================
// ================= ADD MATCH TO LIST =================
function addMatchToList(match) {
  const list = document.getElementById('matchList');
  const div = document.createElement('div');
  div.className = 'match-item';

  div.innerHTML = `
    <div class="match-teams">
      <img src="${match.homeLogo}" class="team-logo"> <b>${match.home}</b>
      <span class="vs-text">vs</span>
      <img src="${match.awayLogo}" class="team-logo"> <b>${match.away}</b>
    </div>

    <div class="match-goals">
      <div class="goal-select">
        <label>${match.home} Goals:</label>
        <select class="homeGoalsSelect">${[0,1,2,3,4].map(n=>`<option value="${n}">0-${n}</option>`).join('')}</select>
      </div>
      <div class="goal-select">
        <label>${match.away} Goals:</label>
        <select class="awayGoalsSelect">${[0,1,2,3,4].map(n=>`<option value="${n}">0-${n}</option>`).join('')}</select>
      </div>
    </div>
    
    <button class="removeMatchBtn">O'yinni olib tashlash</button>
    <button class="toggleStatsBtn">Statsni ko'rsatish</button> <!-- Statsni ko'rsatish tugmasi -->
    
    <div class="mini-stats-container hidden"> <!-- Mini statsni yashirish uchun container -->
      <div id="matchStatsContainer"></div>
    </div>
  `;
  
  list.appendChild(div);

  // O'yinni olib tashlash uchun tugma qo'shish va unga hodisa berish
  const removeBtn = div.querySelector('.removeMatchBtn');
  removeBtn.addEventListener('click', () => {
    removeMatchFromList(div, match);
  });

  // Stats tugmasini bosganda mini statsni ko'rsatish yoki yashirish
  const statsBtn = div.querySelector('.toggleStatsBtn');
  const statsContainer = div.querySelector('.mini-stats-container');

  statsBtn.addEventListener('click', () => {
  statsContainer.classList.toggle('hidden'); // Mini statsni ko'rsatish yoki yashirish
  
  if (!statsContainer.classList.contains('hidden')) {
    // Mavjud bo'lsa, eski mini statsni olib tashlash
    statsContainer.innerHTML = ''; // Avvalgi mini statsni tozalash

    // Statsni render qilish
    renderMiniStats(match, statsContainer); // Jamoalar ma'lumotlarini yuborish
  }
});

}



// ================= RENDER MINI STATS =================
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
    Urilgan gollar: ${homeTeam.goalsFor || 0} <br>
    O‘tkazilgan gollar: ${homeTeam.goalsAgainst || 0} <br>
    Gollar farqi: ${homeGoalDifference} <br> <!-- Gollar farqini to'g'ri ko'rsatish -->
    O‘yinlar soni: ${homeTeam.played || 0} <br>
    Yutishlar soni: ${homeTeam.wins || 0} <br>
    Duranglar soni: ${homeTeam.draws || 0} <br>
    Mag'lubiyatlar soni: ${homeTeam.losses || 0} <br>
    Eng ko‘p gol urgan o‘yinchi: ${homeTeam.topScorer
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
    Urilgan gollar: ${awayTeam.goalsFor || 0} <br>
    O‘tkazilgan gollar: ${awayTeam.goalsAgainst || 0} <br>
    Gollar farqi: ${awayGoalDifference} <br> <!-- Gollar farqini to'g'ri ko'rsatish -->
    O‘yinlar soni: ${awayTeam.played || 0} <br>
    Yutishlar soni: ${awayTeam.wins || 0} <br>
    Duranglar soni: ${awayTeam.draws || 0} <br>
    Mag'lubiyatlar soni: ${awayTeam.losses || 0} <br>
    Eng ko‘p gol urgan o‘yinchi: ${awayTeam.topScorer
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




// ================= COUPONS GENERATION =================
function generateAllPossibleScores(match) {
  let scores = [];
  match.homeGoalsRange.forEach(h => {
    match.awayGoalsRange.forEach(a => { if(h+a <=6) scores.push({home:h, away:a}); });
  });
  return scores;
}

function cartesian(arr) {
  return arr.reduce((a,b) => {
    let r=[]; a.forEach(x => { b.forEach(y => r.push(x.concat([y]))); }); return r;
  }, [[]]);
}

document.getElementById('generateBtn').addEventListener('click', () => {
  if(matches.length===0){ alert("Add at least one match"); return; }
  const container = document.getElementById('couponsContainer');
  container.innerHTML = '';
  const total = parseInt(document.getElementById('couponCountSelect').value);

  const allScores = matches.map(m => generateAllPossibleScores(m));
  let allCoupons = cartesian(allScores);
  allCoupons.sort(()=>Math.random()-0.5);
  allCoupons = allCoupons.slice(0,total);

  allCoupons.forEach((coupon,i)=>{ container.innerHTML += renderCoupon(coupon,i+1); });
});

function renderCoupon(coupon,num){
  let html = `<div class="coupon"><h3>Kupon ${num}</h3>`;
  coupon.forEach((m,matchIndex)=>{
    const matchData = matches[matchIndex];
    let homeClass="", awayClass="", scoreClass="";
    if(m.home > m.away){ homeClass="team-win"; awayClass="team-lose"; scoreClass="score-win"; }
    else if(m.home < m.away){ homeClass="team-lose"; awayClass="team-win"; scoreClass="score-lose"; }
    else{ homeClass="team-draw"; awayClass="team-draw"; scoreClass="score-draw"; }

    html += `<div class="team-row">
               <img src="${matchData.homeLogo}" class="team-logo"/>
               <span class="${homeClass}">${matchData.home}</span>
               <strong class="${scoreClass}">${m.home}:${m.away}</strong>
               <img src="${matchData.awayLogo}" class="team-logo"/>
               <span class="${awayClass}">${matchData.away}</span>
             </div>`;
  });
  html += `</div>`;
  return html;
}
