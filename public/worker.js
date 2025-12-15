onmessage = function(e) {
  const matches = e.data.matches; // O'yinlar ro'yxati
  const totalCoupons = e.data.totalCoupons; // Kuponlar soni

  // Barcha betlarni yaratish
  const allBets = matches.map(m => generateBetOptions(m));

  // Kombinatsiyalarni yaratish
  let allCoupons = cartesian(allBets);

  // Tasodifiylashtirish
  allCoupons.sort(() => Math.random() - 0.5);
  allCoupons = allCoupons.slice(0, totalCoupons);

  // Natijalarni asosiy ipga yuborish
  postMessage(allCoupons);
};

function generateBetOptions(match) {
  return [
    { outcome: 'ikkala jamoa gol uradi:Ha', home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Qo'shaloq imkoniyat:1X", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Qo'shaloq imkoniyat:2X", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Qo'shaloq imkoniyat:12", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },       { outcome: "Birinchi taym Total: 0,5 dan ko'p", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "1-taym Total: 0,5 dan ko'p", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Durrang", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "G'1 ga'labasi", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "G2 g'alabasi", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Total:3.5 dan Kam:Ha", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Total:1.5 dan ko'p:Ha", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "1-jamoa taymlardan birida yutadi:Ha", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "2-jamoa taymlardan birida yutadi:Ha", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Hech bo'lmaganda bir taym durrang:Ha", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Jamolardan biri ketma-ket 2 gol:Ha", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Jamolardan biri ketma-ket 2 gol:Yo'q", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "2-taym Total:0.5 dan ko'p:Ha", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "2-taym Total:2.5 dan kam:Ha", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Penalti:Yo'q", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Dubl:Yo'q", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "Total:2.5 dan ko'p:Ha", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "1-jamoa: 1.5 Fora yutadi", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    { outcome: "2-jamoa: 1.5 Fora yutadi ", home: match.home, away: match.away, homeLogo: match.homeLogo, awayLogo: match.awayLogo },
    
  ];
}


function cartesian(arr) {
  return arr.reduce((a, b) => {
    let r = [];
    a.forEach(x => { b.forEach(y => r.push(x.concat([y]))); });
    return r;
  }, [[]]);
}
