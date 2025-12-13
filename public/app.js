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
  `;
  list.appendChild(div);

  div.querySelector('.homeGoalsSelect').addEventListener('change', e => {
    const v = parseInt(e.target.value);
    match.homeGoalsRange = Array.from({length:v+1},(_,i)=>i);
  });
  div.querySelector('.awayGoalsSelect').addEventListener('change', e => {
    const v = parseInt(e.target.value);
    match.awayGoalsRange = Array.from({length:v+1},(_,i)=>i);
  });
}

// ================= RENDER MINI STATS =================
function renderMiniStats(homeTeam, awayTeam) {
    const matchDiv = document.createElement("div");
    matchDiv.classList.add("mini-match-stats");

    // Top scorerlarni topish va jamoaga bog'lash
    const leagueDataObj = leagues[0];
    homeTeam.topScorer = leagueDataObj?.topScorers?.find(p => p.club === homeTeam.name) || null;
    awayTeam.topScorer = leagueDataObj?.topScorers?.find(p => p.club === awayTeam.name) || null;

    // Foizlarni hisoblash
    const calcPercents = (team) => {
        const totalGoals = team.goalsFor + team.goalsAgainst;
        const attackPercent = totalGoals ? (team.goalsFor / totalGoals * 100) : 0;
        const defensePercent = totalGoals ? (team.goalsAgainst / totalGoals * 100) : 0;
        let attackColor = "green";
        let defenseColor = "red";
        if(team.goalsFor === team.goalsAgainst){ attackColor = defenseColor = "orange"; }
        else if(team.goalsFor < team.goalsAgainst){ attackColor = "red"; defenseColor = "green"; }
        return {attackPercent, defensePercent, attackColor, defenseColor};
    };

    const homePerc = calcPercents(homeTeam);
    const awayPerc = calcPercents(awayTeam);

    // Home jamoa
    const homeDiv = document.createElement("div");
    homeDiv.classList.add("team-mini-stats");
    homeDiv.innerHTML = `
      <strong>${homeTeam.name}</strong> (Turnir jadvali: ${homeTeam.position || '-'})<br>
      Urilgan gollar: ${homeTeam.goalsFor || 0} <br>
      O‘tkazilgan gollar: ${homeTeam.goalsAgainst || 0} <br>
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
    matchStatsContainer.appendChild(matchDiv);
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
