let teams = []; // Bu jamoalar ma'lumotlarini saqlash uchun massiv
let matches = [];
let selectedHomeTeam = null;
let selectedAwayTeam = null;
let currentUser = null; // Hozirgi foydalanuvchi ma'lumotlari
let starterSubstitutions = {}; // Modalda zamena qilingan o'yinchilar: { "homeTeam-awayTeam": { home: { added: [playerIDs], removed: [playerIDs] }, away: { added: [playerIDs], removed: [playerIDs] } } }
let selectedOutcomes = {}; // Tanlangan outcomes: { "homeTeam-awayTeam": { homePool: [...], awayPool: [...] } }
let selectedExactScores = {}; // Tanlangan exact scores: { "homeTeam-awayTeam": ["1:0", "2:1", ...] }
let teamFormations = {}; // Jamoalar sxemalari: { "homeTeam-awayTeam": { home: "1-4-4-2", away: "1-4-4-2" } }
let refereesList = []; // Referelar ro'yxati

// Jamoalar shaharlari xaritasi (ob-havo ma'lumotlari uchun)
const teamCities = {
  // Premier League
  Arsenal: "London",
  "Aston Villa": "Birmingham",
  Bournemouth: "Bournemouth",
  Brentford: "London",
  Brighton: "Brighton",
  Burnley: "Burnley",
  Chelsea: "London",
  "Crystal Palace": "London",
  Everton: "Liverpool",
  Fulham: "London",
  Liverpool: "Liverpool",
  "Luton Town": "Luton",
  "Manchester City": "Manchester",
  "Manchester United": "Manchester",
  "Newcastle United": "Newcastle",
  "Nottingham Forest": "Nottingham",
  "Sheffield United": "Sheffield",
  Tottenham: "London",
  "Tottenham Hotspur": "London", // Variant nomi
  "West Ham": "London",
  Wolves: "Wolverhampton",

  // La Liga
  "Real Madrid": "Madrid",
  Barcelona: "Barcelona",
  "Atletico Madrid": "Madrid",
  Sevilla: "Seville",
  Valencia: "Valencia",
  "Real Sociedad": "San Sebastian",
  Villarreal: "Villarreal",
  "Athletic Bilbao": "Bilbao",
  "Real Betis": "Seville",
  Osasuna: "Pamplona",
  Getafe: "Madrid",
  Girona: "Girona",
  "Las Palmas": "Las Palmas",
  Mallorca: "Palma",
  "Rayo Vallecano": "Madrid",
  "Celta Vigo": "Vigo",
  Cadiz: "Cadiz",
  Alaves: "Vitoria-Gasteiz",
  Granada: "Granada",
  Almeria: "Almeria",

  // Serie A
  Inter: "Milan",
  "AC Milan": "Milan",
  Juventus: "Turin",
  Napoli: "Naples",
  Roma: "Rome",
  Lazio: "Rome",
  Atalanta: "Bergamo",
  Fiorentina: "Florence",
  Bologna: "Bologna",
  Torino: "Turin",
  Monza: "Monza",
  Genoa: "Genoa",
  Lecce: "Lecce",
  Sassuolo: "Sassuolo",
  Frosinone: "Frosinone",
  Udinese: "Udine",
  Cagliari: "Cagliari",
  Verona: "Verona",
  Empoli: "Empoli",
  Salernitana: "Salerno",

  // Bundesliga
  "Bayern Munich": "Munich",
  "Borussia Dortmund": "Dortmund",
  "RB Leipzig": "Leipzig",
  "Bayer Leverkusen": "Leverkusen",
  "Eintracht Frankfurt": "Frankfurt",
  Wolfsburg: "Wolfsburg",
  "Union Berlin": "Berlin",
  Freiburg: "Freiburg",
  Mainz: "Mainz",
  "Borussia Monchengladbach": "Monchengladbach",
  Hoffenheim: "Sinsheim",
  "Werder Bremen": "Bremen",
  Bochum: "Bochum",
  Augsburg: "Augsburg",
  Stuttgart: "Stuttgart",
  Heidenheim: "Heidenheim",
  Darmstadt: "Darmstadt",
  Cologne: "Cologne",

  // Ligue 1
  PSG: "Paris",
  Monaco: "Monaco",
  Marseille: "Marseille",
  Lyon: "Lyon",
  Lille: "Lille",
  Nice: "Nice",
  Rennes: "Rennes",
  Lens: "Lens",
  Reims: "Reims",
  Montpellier: "Montpellier",
  Toulouse: "Toulouse",
  Brest: "Brest",
  Strasbourg: "Strasbourg",
  Nantes: "Nantes",
  "Le Havre": "Le Havre",
  Metz: "Metz",
  Lorient: "Lorient",
  Clermont: "Clermont",
  Troyes: "Troyes",
  Angers: "Angers",
};

// Bepul weather API (API key talab qilmaydi)
async function getWeatherDataFree(cityName) {
  try {
    console.log(`🌤️ API so'rov: wttr.in/${encodeURIComponent(cityName)}`);

    // wttr.in - bepul weather API (API key talab qilmaydi)
    // CORS muammosini hal qilish uchun proxy yoki boshqa usul ishlatish mumkin
    const url = `https://wttr.in/${encodeURIComponent(cityName)}?format=j1`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "application/json",
      },
      mode: "cors", // CORS ni aniq belgilash
    });

    console.log(`🌤️ API javob status:`, response.status, response.statusText);

    if (!response.ok) {
      console.warn(
        `⚠️ ${cityName} uchun ob-havo ma'lumotlari olinmadi. Status: ${response.status}`
      );

      // Agar CORS muammosi bo'lsa, alternativ yondashuv
      if (response.status === 0 || response.type === "opaque") {
        console.warn(
          `⚠️ CORS muammosi aniqlandi. Alternativ usulga o'tilmoqda...`
        );
        // Fallback: Proxy orqali yoki boshqa API
        return await getWeatherDataFallback(cityName);
      }

      return null;
    }

    const data = await response.json();
    console.log(`🌤️ API ma'lumotlari:`, data);

    if (!data || !data.current_condition || !data.current_condition[0]) {
      console.warn(
        `⚠️ ${cityName} uchun ob-havo ma'lumotlari strukturasi noto'g'ri`
      );
      return null;
    }

    const current = data.current_condition[0];

    const temp = parseInt(current.temp_C);
    if (isNaN(temp)) {
      console.warn(`⚠️ ${cityName} uchun harorat noto'g'ri: ${current.temp_C}`);
      return null;
    }

    return {
      temp: temp,
      description: current.weatherDesc?.[0]?.value || "Unknown",
      icon: getWeatherIcon(current.weatherCode),
      city: cityName,
    };
  } catch (error) {
    console.error(
      `❌ ${cityName} uchun ob-havo ma'lumotlarini olishda xatolik:`,
      error
    );

    // Fallback yondashuv
    console.log(`🔄 Fallback usulga o'tilmoqda...`);
    return await getWeatherDataFallback(cityName);
  }
}

// Fallback: Boshqa bepul weather API (yoki mock data)
async function getWeatherDataFallback(cityName) {
  try {
    // Open-Meteo API (bepul, CORS qo'llab-quvvatlaydi)
    // Avval geocoding qilish kerak
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      cityName
    )}&count=1&language=en&format=json`;

    const geoResponse = await fetch(geoUrl);
    if (!geoResponse.ok) {
      console.warn(`⚠️ Geocoding xatolik`);
      return null;
    }

    const geoData = await geoResponse.json();
    if (!geoData.results || geoData.results.length === 0) {
      console.warn(`⚠️ ${cityName} uchun koordinatalar topilmadi`);
      return null;
    }

    const { latitude, longitude } = geoData.results[0];

    // Ob-havo ma'lumotlarini olish
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`;

    const weatherResponse = await fetch(weatherUrl);
    if (!weatherResponse.ok) {
      console.warn(`⚠️ Ob-havo API xatolik`);
      return null;
    }

    const weatherData = await weatherResponse.json();
    const current = weatherData.current;

    // Open-Meteo WMO weather code ni wttr.in formatiga o'tkazish
    const wmoCode = current.weather_code?.toString() || "119";
    const convertedCode = convertWMOCodeToWttrCode(wmoCode);

    return {
      temp: Math.round(current.temperature_2m),
      description: "Current weather",
      icon: getWeatherIcon(convertedCode),
      city: cityName,
    };
  } catch (error) {
    console.error(`❌ Fallback API xatolik:`, error);
    return null;
  }
}

// Weather code dan icon olish
function getWeatherIcon(weatherCode) {
  // wttr.in weather codes
  const iconMap = {
    113: "☀️", // Sunny
    116: "⛅", // Partly cloudy
    119: "☁️", // Cloudy
    122: "☁️", // Overcast
    143: "🌫️", // Mist
    176: "🌦️", // Patchy rain
    179: "🌨️", // Patchy snow
    182: "🌨️", // Patchy sleet
    185: "🌨️", // Patchy freezing drizzle
    200: "⛈️", // Thundery outbreaks
    227: "🌨️", // Blowing snow
    230: "🌨️", // Blizzard
    248: "🌫️", // Fog
    260: "🌫️", // Freezing fog
    263: "🌦️", // Patchy light drizzle
    266: "🌦️", // Light drizzle
    281: "🌨️", // Freezing drizzle
    284: "🌨️", // Heavy freezing drizzle
    293: "🌦️", // Patchy light rain
    296: "🌦️", // Light rain
    299: "🌧️", // Moderate rain
    302: "🌧️", // Heavy rain
    305: "🌧️", // Heavy rain
    308: "🌧️", // Heavy rain
    311: "🌨️", // Light freezing rain
    314: "🌨️", // Moderate or heavy freezing rain
    317: "🌨️", // Light sleet
    320: "🌨️", // Moderate or heavy sleet
    323: "🌨️", // Patchy light snow
    326: "🌨️", // Light snow
    329: "🌨️", // Patchy moderate snow
    332: "🌨️", // Moderate snow
    335: "🌨️", // Patchy heavy snow
    338: "🌨️", // Heavy snow
    350: "🌨️", // Ice pellets
    353: "🌦️", // Light rain shower
    356: "🌧️", // Moderate or heavy rain shower
    359: "🌧️", // Torrential rain shower
    362: "🌨️", // Light sleet showers
    365: "🌨️", // Moderate or heavy sleet showers
    368: "🌨️", // Light snow showers
    371: "🌨️", // Moderate or heavy snow showers
    374: "🌨️", // Light showers of ice pellets
    377: "🌨️", // Moderate or heavy showers of ice pellets
    386: "⛈️", // Patchy light rain with thunder
    389: "⛈️", // Moderate or heavy rain with thunder
    392: "⛈️", // Patchy light snow with thunder
    395: "🌨️", // Moderate or heavy snow with thunder
  };

  return iconMap[weatherCode] || "☁️";
}

// WMO weather code ni wttr.in formatiga o'tkazish
function convertWMOCodeToWttrCode(wmoCode) {
  // WMO Weather codes -> wttr.in codes mapping
  const codeMap = {
    0: "113", // Clear sky
    1: "116", // Mainly clear
    2: "116", // Partly cloudy
    3: "119", // Overcast
    45: "143", // Fog
    48: "143", // Depositing rime fog
    51: "266", // Light drizzle
    53: "266", // Moderate drizzle
    55: "296", // Dense drizzle
    56: "281", // Light freezing drizzle
    57: "284", // Dense freezing drizzle
    61: "296", // Slight rain
    63: "296", // Moderate rain
    65: "302", // Heavy rain
    66: "311", // Light freezing rain
    67: "314", // Heavy freezing rain
    71: "326", // Slight snow fall
    73: "326", // Moderate snow fall
    75: "338", // Heavy snow fall
    77: "338", // Snow grains
    80: "353", // Slight rain showers
    81: "356", // Moderate rain showers
    82: "359", // Violent rain showers
    85: "368", // Slight snow showers
    86: "371", // Heavy snow showers
    95: "389", // Thunderstorm
    96: "389", // Thunderstorm with slight hail
    99: "389", // Thunderstorm with heavy hail
  };

  return codeMap[wmoCode] || "119"; // Default: Overcast
}

// Ob-havo faktori (Weather Impact Factor)
// Ob-havo haroratiga qarab gol urish ehtimolini tuzatish
function calculateWeatherImpact(weather) {
  // Agar ob-havo ma'lumotlari yo'q bo'lsa, ta'sir qilmaydi
  if (!weather || weather.temp === undefined || weather.temp === null) {
    return { homeAdjustment: 0, awayAdjustment: 0 };
  }

  const temp = weather.temp;

  // 5 gradus yoki undan past bo'lsa: -1 golgacha kamaytiradi
  if (temp <= 5) {
    // Sovuq ob-havo - juda katta ta'sir, golni -1 gacha kamaytiradi
    // Temperatura qanchalik past bo'lsa, ta'sir shunchalik katta
    // 0° dan 5° gacha: -1.0 dan -0.2 gacha
    const adjustment = -1.0 + (temp / 5) * 0.8; // 0° = -1.0, 5° = -0.2
    return { homeAdjustment: adjustment, awayAdjustment: adjustment };
  }

  // 5-10 gradus: kam miqdorda ta'sir qiladi
  if (temp > 5 && temp < 10) {
    // 5° = -0.2, 10° = 0 (chiziqli interpolyatsiya)
    const adjustment = -0.2 + ((temp - 5) / 5) * 0.2; // 5° = -0.2, 10° = 0
    return { homeAdjustment: adjustment, awayAdjustment: adjustment };
  }

  // 10 gradus va undan yuqori: umuman ta'sir qilmaydi
  if (temp >= 10) {
    return { homeAdjustment: 0, awayAdjustment: 0 };
  }

  // Default: ta'sir qilmaydi
  return { homeAdjustment: 0, awayAdjustment: 0 };
}

// ID ni tozalash funksiyasi (bo'sh joylarni almashtirish)
function sanitizeId(str) {
  return str.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9-]/g, "");
}

// Jamoalar nomini teamCities da topish (qisman moslik bilan)
function findCityForTeam(teamName) {
  // 1. Avval to'g'ridan-to'g'ri qidirish
  if (teamCities[teamName]) {
    return teamCities[teamName];
  }

  // 2. Keyin qisman moslik qidirish
  // Masalan: "Tottenham Hotspur" -> "Tottenham" ni topish
  const teamNameLower = teamName.toLowerCase().trim();

  for (const [key, city] of Object.entries(teamCities)) {
    const keyLower = key.toLowerCase().trim();

    // To'liq moslik (case-insensitive)
    if (keyLower === teamNameLower) {
      return city;
    }

    // Birinchi so'z mos keladi (masalan: "Tottenham Hotspur" -> "Tottenham")
    const teamFirstWord = teamNameLower.split(/\s+/)[0];
    const keyFirstWord = keyLower.split(/\s+/)[0];

    // Eng muhim: birinchi so'z mos keladi va uzoqroq bo'lsa (min 3 ta harf)
    if (teamFirstWord === keyFirstWord && teamFirstWord.length >= 3) {
      console.log(
        `✅ Qisman moslik topildi: "${teamName}" -> "${key}" -> ${city}`
      );
      return city;
    }

    // Key birinchi so'zni o'z ichiga oladi (masalan: key="Tottenham", team="Tottenham Hotspur")
    if (
      keyFirstWord &&
      teamNameLower.includes(keyFirstWord) &&
      keyFirstWord.length >= 3
    ) {
      console.log(
        `✅ Key ichida topildi: "${teamName}" -> "${key}" -> ${city}`
      );
      return city;
    }

    // Team birinchi so'zni key ichida topiladi (masalan: team="Tottenham", key="Tottenham Hotspur")
    if (
      teamFirstWord &&
      keyLower.includes(teamFirstWord) &&
      teamFirstWord.length >= 3
    ) {
      console.log(
        `✅ Team ichida topildi: "${teamName}" -> "${key}" -> ${city}`
      );
      return city;
    }
  }

  // 3. Agar hali topilmagan bo'lsa, null qaytarish
  console.warn(`⚠️ "${teamName}" uchun shahar topilmadi teamCities da`);
  console.log(`📋 Mavjud jamoalar:`, Object.keys(teamCities).slice(0, 10));
  return null;
}

// Match uchun ob-havo ma'lumotlarini yuklash va ko'rsatish (faqat home jamoa uchun)
async function loadWeatherForMatch(match, matchDiv) {
  // Avval teams array dan jamoa nomi orqali topib, city property ni olish
  let homeCity = null;
  const homeTeam = teams.find((t) => t.name === match.home);

  if (homeTeam && homeTeam.city) {
    // teams.json dan city property bor
    homeCity = homeTeam.city;
    console.log(
      `🌤️ Shahar teams.json dan topildi: ${match.home} -> ${homeCity}`
    );
  } else {
    // Fallback: teamCities mapping dan qidirish
    homeCity = findCityForTeam(match.home);
    if (homeCity) {
      console.log(
        `🌤️ Shahar teamCities dan topildi: ${match.home} -> ${homeCity}`
      );
    }
  }

  console.log(
    `🌤️ Ob-havo yuklash: ${match.home} -> ${homeCity || "NOT FOUND"}`
  );

  // ID ni tozalash (bo'sh joylarni "-" bilan almashtirish)
  const weatherId = `weather-home-${sanitizeId(match.home)}-${sanitizeId(
    match.away
  )}`;
  console.log(`🌤️ Weather ID: ${weatherId}`);

  const homeWeatherIndicator =
    matchDiv.querySelector(`#${weatherId}`) ||
    matchDiv.querySelector(`[id*="weather-home"]`);

  console.log(`🌤️ Weather indicator topildimi:`, !!homeWeatherIndicator);

  // Agar hali topilmasa, barcha weather-indicator elementlarini ko'rish
  if (!homeWeatherIndicator) {
    const allWeatherIndicators =
      matchDiv.querySelectorAll(".weather-indicator");
    console.log(`🌤️ Barcha weather indicatorlar:`, allWeatherIndicators.length);
    if (allWeatherIndicators.length > 0) {
      console.log(
        `🌤️ Birinchi weather indicator ID:`,
        allWeatherIndicators[0].id
      );
    }
  }

  // Faqat home team ob-havosi ko'rsatiladi
  if (!homeCity) {
    console.warn(`⚠️ ${match.home} uchun shahar topilmadi teamCities da`);
    if (homeWeatherIndicator) {
      const tempEl = homeWeatherIndicator.querySelector(".weather-temp");
      if (tempEl) tempEl.textContent = "N/A";
    }
    match.weather = null;
    return;
  }

  if (!homeWeatherIndicator) {
    console.warn(
      `⚠️ Weather indicator element topilmadi: #weather-home-${match.home}-${match.away}`
    );
    match.weather = null;
    return;
  }

  try {
    console.log(`🌤️ ${homeCity} uchun ob-havo ma'lumotlarini yuklash...`);
    const weatherData = await getWeatherDataFree(homeCity);
    console.log(`🌤️ Ob-havo ma'lumotlari:`, weatherData);

    if (
      weatherData &&
      weatherData.temp !== undefined &&
      weatherData.temp !== null
    ) {
      // Ob-havo ma'lumotlarini match obyektiga saqlash
      match.weather = {
        temp: weatherData.temp,
        description: weatherData.description,
        icon: weatherData.icon,
        city: homeCity,
      };

      const iconEl = homeWeatherIndicator.querySelector(".weather-icon");
      const tempEl = homeWeatherIndicator.querySelector(".weather-temp");
      if (iconEl) iconEl.textContent = weatherData.icon || "☁️";
      if (tempEl) tempEl.textContent = `${weatherData.temp}°`;
      homeWeatherIndicator.title = `${homeCity}: ${weatherData.description}, ${weatherData.temp}°C`;

      console.log(`✅ Ob-havo ko'rsatgichi yangilandi: ${weatherData.temp}°C`);

      // Ob-havo ma'lumotlari yuklangandan keyin, eng ehtimoliy gollarni qayta hisoblash
      if (match.weather) {
        const mostLikelyGoals = calculateMostLikelyGoals(
          match,
          match.refereeData
        );
        // Goal selectlarni yangilash (agar mavjud bo'lsa)
        const homeGoalsSelect = matchDiv.querySelector(".homeGoalsSelect");
        const awayGoalsSelect = matchDiv.querySelector(".awayGoalsSelect");
        if (homeGoalsSelect && mostLikelyGoals) {
          homeGoalsSelect.value = mostLikelyGoals.home || 0;
        }
        if (awayGoalsSelect && mostLikelyGoals) {
          awayGoalsSelect.value = mostLikelyGoals.away || 0;
        }
      }
    } else {
      console.warn(
        `⚠️ ${homeCity} uchun ob-havo ma'lumotlari olinmadi yoki noto'g'ri`
      );
      // Agar ma'lumot olinmagan bo'lsa, default ko'rsatish
      const tempEl = homeWeatherIndicator.querySelector(".weather-temp");
      if (tempEl) tempEl.textContent = "--°";
      match.weather = null;
    }
  } catch (error) {
    console.error(`❌ ${homeCity} uchun ob-havo yuklashda xatolik:`, error);
    const tempEl = homeWeatherIndicator.querySelector(".weather-temp");
    if (tempEl) tempEl.textContent = "Err";
    match.weather = null;
  }
}

// Futbol sxemalari (real futbol ma'lumotlaridan)
const formations = [
  // Classic formations
  { name: "1-4-4-2", structure: { GK: 1, DEF: 4, MID: 4, CAM: 0, FWD: 2 } },
  { name: "1-4-3-3", structure: { GK: 1, DEF: 4, MID: 3, CAM: 0, FWD: 3 } },
  { name: "1-4-2-3-1", structure: { GK: 1, DEF: 4, MID: 2, CAM: 3, FWD: 1 } },
  { name: "1-4-5-1", structure: { GK: 1, DEF: 4, MID: 5, CAM: 0, FWD: 1 } },

  // Three-man defense
  { name: "1-3-5-2", structure: { GK: 1, DEF: 3, MID: 5, CAM: 0, FWD: 2 } },
  { name: "1-3-4-3", structure: { GK: 1, DEF: 3, MID: 4, CAM: 0, FWD: 3 } },
  { name: "1-3-4-2-1", structure: { GK: 1, DEF: 3, MID: 4, CAM: 2, FWD: 1 } },
  { name: "1-3-4-1-2", structure: { GK: 1, DEF: 3, MID: 4, CAM: 1, FWD: 2 } },
  { name: "1-3-6-1", structure: { GK: 1, DEF: 3, MID: 6, CAM: 0, FWD: 1 } },

  // Five-man defense
  { name: "1-5-4-1", structure: { GK: 1, DEF: 5, MID: 4, CAM: 0, FWD: 1 } },
  { name: "1-5-3-2", structure: { GK: 1, DEF: 5, MID: 3, CAM: 0, FWD: 2 } },
  { name: "1-5-2-2-1", structure: { GK: 1, DEF: 5, MID: 2, CAM: 2, FWD: 1 } },

  // Two-man defense (attacking)
  { name: "1-2-4-3-1", structure: { GK: 1, DEF: 2, MID: 4, CAM: 3, FWD: 1 } },
  { name: "1-2-3-4-1", structure: { GK: 1, DEF: 2, MID: 3, CAM: 4, FWD: 1 } },

  // Four-man defense with CAM variations
  { name: "1-4-1-4-1", structure: { GK: 1, DEF: 4, MID: 1, CAM: 4, FWD: 1 } },
  { name: "1-4-2-2-2", structure: { GK: 1, DEF: 4, MID: 2, CAM: 2, FWD: 2 } },
  { name: "1-4-3-2-1", structure: { GK: 1, DEF: 4, MID: 3, CAM: 2, FWD: 1 } },
  { name: "1-4-3-1-2", structure: { GK: 1, DEF: 4, MID: 3, CAM: 1, FWD: 2 } },
  { name: "1-4-2-1-3", structure: { GK: 1, DEF: 4, MID: 2, CAM: 1, FWD: 3 } },
  { name: "1-4-4-1-1", structure: { GK: 1, DEF: 4, MID: 4, CAM: 1, FWD: 1 } },
  { name: "1-4-1-3-2", structure: { GK: 1, DEF: 4, MID: 1, CAM: 3, FWD: 2 } },
  { name: "1-4-1-2-3", structure: { GK: 1, DEF: 4, MID: 1, CAM: 2, FWD: 3 } },

  // Diamond formations
  { name: "1-4-1-2-1-2", structure: { GK: 1, DEF: 4, MID: 1, CAM: 2, FWD: 2 } },

  // Modern formations with CAM
  { name: "1-3-3-1-3", structure: { GK: 1, DEF: 3, MID: 3, CAM: 1, FWD: 3 } },
  {
    name: "1-4-3-3 False 9",
    structure: { GK: 1, DEF: 4, MID: 3, CAM: 3, FWD: 0 },
  },
  {
    name: "1-4-4-2 False 9",
    structure: { GK: 1, DEF: 4, MID: 4, CAM: 2, FWD: 0 },
  },

  // Ultra defensive (valid 11 players)
  { name: "1-6-3-1", structure: { GK: 1, DEF: 6, MID: 3, CAM: 0, FWD: 1 } },
  { name: "1-5-5-0", structure: { GK: 1, DEF: 5, MID: 5, CAM: 0, FWD: 0 } }, // Ultra defensive

  // Ultra attacking (valid 11 players)
  { name: "1-3-2-4-1", structure: { GK: 1, DEF: 3, MID: 2, CAM: 4, FWD: 1 } },
  { name: "1-2-5-2", structure: { GK: 1, DEF: 2, MID: 5, CAM: 0, FWD: 2 } },
  { name: "1-2-4-4", structure: { GK: 1, DEF: 2, MID: 4, CAM: 0, FWD: 4 } },

  // Special formations
  { name: "1-4-4-1-1", structure: { GK: 1, DEF: 4, MID: 4, CAM: 1, FWD: 1 } }, // 4-4-1-1 variant
  { name: "1-4-1-2-3", structure: { GK: 1, DEF: 4, MID: 1, CAM: 2, FWD: 3 } },
];

// localStorage'dan foydalanuvchi ma'lumotlarini yuklash
function loadUserFromStorage() {
  try {
    const savedUser = localStorage.getItem("currentUser");
    if (savedUser) {
      currentUser = JSON.parse(savedUser);
      displayUserInfo(currentUser);
      console.log("Foydalanuvchi localStorage'dan yuklandi:", currentUser);
      return true;
    }
  } catch (error) {
    console.error("localStorage'dan foydalanuvchi yuklashda xatolik:", error);
  }
  return false;
}

// Foydalanuvchi ma'lumotlarini localStorage'ga saqlash
function saveUserToStorage(user) {
  try {
    localStorage.setItem("currentUser", JSON.stringify(user));
    console.log("Foydalanuvchi localStorage'ga saqlandi:", user);
  } catch (error) {
    console.error("localStorage'ga foydalanuvchi saqlashda xatolik:", error);
  }
}

// localStorage'dan foydalanuvchi ma'lumotlarini o'chirish
function clearUserFromStorage() {
  try {
    localStorage.removeItem("currentUser");
    console.log("Foydalanuvchi localStorage'dan o'chirildi");
  } catch (error) {
    console.error("localStorage'dan foydalanuvchi o'chirishda xatolik:", error);
  }
}

// ================= SCROLL POSITION SAVE & RESTORE =================
// Scroll position ni saqlash
function saveScrollPosition() {
  try {
    const scrollPosition =
      window.scrollY ||
      window.pageYOffset ||
      document.documentElement.scrollTop;
    sessionStorage.setItem("scrollPosition", scrollPosition.toString());
  } catch (error) {
    console.error("Scroll position saqlashda xatolik:", error);
  }
}

// Scroll position ni restore qilish
function restoreScrollPosition() {
  try {
    const savedScrollPosition = sessionStorage.getItem("scrollPosition");
    if (savedScrollPosition !== null) {
      const scrollPosition = parseInt(savedScrollPosition, 10);

      // Content yuklanguncha bir necha marta urinish
      let attempts = 0;
      const maxAttempts = 10; // 10 marta urinish (1 soniya)

      const tryRestore = () => {
        attempts++;
        const documentHeight = Math.max(
          document.body.scrollHeight,
          document.body.offsetHeight,
          document.documentElement.clientHeight,
          document.documentElement.scrollHeight,
          document.documentElement.offsetHeight
        );

        // Agar document yaxshi yuklangan bo'lsa yoki maxAttempts ga yetgan bo'lsa
        if (documentHeight > 500 || attempts >= maxAttempts) {
          window.scrollTo({
            top: scrollPosition,
            behavior: "auto", // Instant scroll, smooth emas
          });

          // Scroll position ni o'chirish (bir marta restore qilingandan keyin)
          sessionStorage.removeItem("scrollPosition");
        } else {
          // 100ms dan keyin yana urinish
          setTimeout(tryRestore, 100);
        }
      };

      // Birinchi urinish - DOM yuklangandan keyin
      setTimeout(tryRestore, 100);
    }
  } catch (error) {
    console.error("Scroll position restore qilishda xatolik:", error);
  }
}

// Telegram Web App orqali foydalanuvchi ma'lumotlarini olish
async function initializeTelegramUser() {
  try {
    // Telegram Web App mavjudligini tekshirish
    if (window.Telegram && window.Telegram.WebApp) {
      const tg = window.Telegram.WebApp;
      tg.ready();
      tg.expand();

      const initData = tg.initDataUnsafe;

      if (initData && initData.user) {
        // Telegram orqali ro'yxatdan o'tish
        const response = await fetch("/api/telegram", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            telegramAuthData: initData.user,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          currentUser = data.user;

          // Foydalanuvchi ma'lumotlarini localStorage'ga saqlash
          saveUserToStorage(currentUser);

          // Foydalanuvchi ma'lumotlarini sahifada ko'rsatish
          displayUserInfo(currentUser);

          console.log("Foydalanuvchi ro'yxatdan o'tdi:", currentUser);
        }
      }
    } else {
      // Telegram Web App mavjud emas - test rejim
      console.log("Telegram Web App mavjud emas - test rejim");
    }
  } catch (error) {
    console.error("Telegram foydalanuvchi init qilishda xatolik:", error);
  }
}

// Foydalanuvchi ma'lumotlarini sahifada ko'rsatish
function displayUserInfo(user) {
  // Agar allaqachon mavjud bo'lsa, olib tashlash
  const existingInfo = document.getElementById("userInfo");
  if (existingInfo) {
    existingInfo.remove();
  }

  const userInfoDiv = document.createElement("div");
  userInfoDiv.id = "userInfo";
  userInfoDiv.className = "user-info";
  userInfoDiv.innerHTML = `
    <div class="user-info-content">
      <span class="user-icon">👤</span>
      <span class="user-name">${
        user.username || user.firstName || "Foydalanuvchi"
      }</span>
      <span class="user-chat-id">ID: ${user.chatId}</span>
    </div>
  `;

  const container = document.querySelector(".container");
  if (container) {
    container.insertBefore(userInfoDiv, container.firstChild.nextSibling);
  }
}

// Sahifa yuklanganda foydalanuvchini yuklash
function initializeUser() {
  // Avval localStorage'dan yuklash
  if (loadUserFromStorage()) {
    console.log("Foydalanuvchi localStorage'dan yuklandi");
  } else {
    // Agar localStorage'da yo'q bo'lsa, Telegram orqali init qilish
    initializeTelegramUser();
  }
}

// Sahifa yuklanganda foydalanuvchini init qilish
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeUser);
} else {
  initializeUser();
}

// ================= SCROLL POSITION SAVE & RESTORE =================
// Scroll position ni saqlash (sahifa yopilishidan oldin yoki reload qilinganda)
window.addEventListener("beforeunload", saveScrollPosition);
window.addEventListener("unload", saveScrollPosition);

// Scroll position ni restore qilish (sahifa yuklangandan keyin)
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    // Kichik kechikish bilan restore qilish (barcha content yuklangandan keyin)
    setTimeout(restoreScrollPosition, 200);
  });
} else {
  // Agar DOM allaqachon yuklangan bo'lsa
  setTimeout(restoreScrollPosition, 200);
}

// Scroll event listener - scroll position ni doimiy ravishda yangilash
let scrollTimeout;
window.addEventListener(
  "scroll",
  () => {
    // Throttle - har 100ms da bir marta saqlash
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(saveScrollPosition, 100);
  },
  { passive: true }
);

// ================= FETCH LEAGUES =================
// ================= FETCH LEAGUES =================
async function loadTeams(forceFromServer = false) {
  // TEST: Local JSON yuklashni comment qildik, faqat serverdan yuklaymiz
  // Har doim serverdan yuklashga harakat qilamiz
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 soniya timeout

  try {
    // API URL - nisbiy URL ishlatamiz (localhost va production uchun ishlaydi)
    const apiUrl = "/api/teams";

    const res = await fetch(apiUrl, {
      cache: "no-store",
      signal: controller.signal,
      headers: {
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
      },
    });

    // Agar muvaffaqiyatli bo'lsa, timeout ni bekor qilish
    clearTimeout(timeoutId);

    if (!res.ok) throw new Error("API ishlamayapti");

    const data = await res.json();
    console.log("✅ teamlar API dan yuklandi:", data);
    console.log("✅ API dan kelgan teams soni:", data.length);
    if (data.length > 0) {
      console.log("✅ Birinchi jamoa l5m soni:", data[0].l5m?.length || 0);
      console.log("✅ Birinchi jamoa l5m:", data[0].l5m);
      if (data.length > 1) {
        console.log("✅ Ikkinchi jamoa l5m soni:", data[1].l5m?.length || 0);
        console.log("✅ Ikkinchi jamoa l5m:", data[1].l5m);
      }
    }

    // Data ni tekshirib ko'ring, agar jamoalar array bo'lsa, uni qaytaring
    if (Array.isArray(data)) {
      return data;
    } else {
      throw new Error("API dan kelgan ma'lumotlar noto'g'ri formatda");
    }
  } catch (serverErr) {
    // Timeout abort bo'lganda ham clearTimeout chaqirish
    clearTimeout(timeoutId);

    // Timeout yoki abort xatoliklarini aniqlash
    if (serverErr.name === "AbortError") {
      // Timeout - bu normal holat, server ishlamayotganda
      // Xatolikni ko'rsatmaymiz, chunki bu kutilgan holat
      console.info(
        "ℹ️ Serverdan javob kutmagan (timeout). Local fayldan yuklaymiz..."
      );
    } else {
      // Boshqa xatoliklar (network, CORS, va h.k.) - faqat ularni ko'rsatamiz
      console.error(
        "❌ Serverdan yuklashda xatolik:",
        serverErr.message || serverErr.name || serverErr
      );
    }

    // Local JSON dan yuklash (fallback)
    try {
      const response = await fetch("./teams.json", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Local JSON fayl topilmadi");
      }
      const data = await response.json();
      console.log(
        "✅ Local teams.json faylidan jamoalar yuklandi:",
        data.length,
        "ta jamoa"
      );

      // Data formatini tekshirish
      if (Array.isArray(data)) {
        return data;
      } else if (data && Array.isArray(data.teams)) {
        return data.teams; // teams massivini qaytarish
      } else {
        throw new Error("Local JSON noto'g'ri formatda");
      }
    } catch (localErr) {
      console.error("❌ Local JSON yuklanmadi:", localErr.message || localErr);
    }

    // Agar server ham, local fayl ham ishlamasa, bo'sh array qaytarish
    console.error("❌ Server va local JSON ishlamayapti!");
    return [];
  }
}

// ================= SUCCESS MESSAGE =================
function showSuccessMessage(message) {
  // Eski success xabarlarni olib tashlash
  const existingMessage = document.getElementById("successMessage");
  if (existingMessage) {
    existingMessage.remove();
  }

  // Yangi success xabar yaratish
  const successDiv = document.createElement("div");
  successDiv.id = "successMessage";
  successDiv.className = "success-message";
  // Ko'p qatorli xabarlarni qo'llab-quvvatlash
  successDiv.innerHTML = message
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line)
    .join("<br>");

  // Container ni topish va xabarni qo'shish
  const container = document.querySelector(".container");
  if (container) {
    container.insertBefore(successDiv, container.firstChild);

    // 3 soniyadan so'ng xabarni yashirish
    setTimeout(() => {
      successDiv.style.opacity = "0";
      successDiv.style.transform = "translateY(-20px)";
      setTimeout(() => {
        if (successDiv.parentNode) {
          successDiv.parentNode.removeChild(successDiv);
        }
      }, 300);
    }, 3000);
  }
}

// ================= ERROR MESSAGE =================
function showErrorMessage(message, inModal = false) {
  // Eski error xabarlarni olib tashlash
  const existingMessage = document.getElementById("errorMessage");
  if (existingMessage) {
    existingMessage.remove();
  }

  // Yangi error xabar yaratish
  const errorDiv = document.createElement("div");
  errorDiv.id = "errorMessage";
  errorDiv.className = "error-message";
  errorDiv.textContent = message;

  // Agar modal ichida bo'lsa, modal ichiga qo'shish
  if (inModal) {
    const updatePlayersModal = document.getElementById("updatePlayersModal");
    if (updatePlayersModal) {
      const modalContent = updatePlayersModal.querySelector(".modal-content");
      if (modalContent) {
        // Modal content boshiga qo'shish
        modalContent.insertBefore(errorDiv, modalContent.firstChild);

        // 5 soniyadan so'ng xabarni yashirish
        setTimeout(() => {
          if (errorDiv.parentNode) {
            errorDiv.style.opacity = "0";
            errorDiv.style.transition = "opacity 0.3s ease";
            setTimeout(() => {
              if (errorDiv.parentNode) {
                errorDiv.remove();
              }
            }, 300);
          }
        }, 5000);
        return;
      }
    }
  }

  // Container ni topish va xabarni qo'shish
  const container = document.querySelector(".container");
  if (container) {
    container.insertBefore(errorDiv, container.firstChild);

    // 4 soniyadan so'ng xabarni yashirish
    setTimeout(() => {
      errorDiv.style.opacity = "0";
      errorDiv.style.transform = "translateX(-50%) translateY(-100px)";
      errorDiv.style.transition = "all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)";
      setTimeout(() => {
        if (errorDiv.parentNode) {
          errorDiv.parentNode.removeChild(errorDiv);
        }
      }, 400);
    }, 4000);
  }
}

// ================= LOAD LEAGUES =================
// Loading spinner ni ko'rsatish
const loadingSpinner = document.getElementById("loadingSpinner");
const customSelectContainer = document.querySelector(
  ".custom-select-container"
);

if (loadingSpinner) {
  loadingSpinner.classList.remove("hidden");
}
if (customSelectContainer) {
  customSelectContainer.style.display = "none";
}

// Refereelarni yuklash funksiyasi
async function loadReferees() {
  try {
    const refereesResponse = await fetch("/api/referees");
    if (refereesResponse.ok) {
      refereesList = await refereesResponse.json();
      console.log("Referees yuklandi:", refereesList);
      return refereesList;
    } else {
      console.error("Referees API javob bermadi:", refereesResponse.status);
      return [];
    }
  } catch (error) {
    console.error("Referees yuklashda xatolik:", error);
    return [];
  }
}

loadTeams()
  .then((data) => {
    teams = data; // Jamoalarni yuklash
    console.log("Jamoalar to'liq yuklandi:", teams); // Yuklangan jamoalarni tekshirish

    // Refereelarni yuklash
    loadReferees();

    // Loading spinner ni yashirish
    if (loadingSpinner) {
      loadingSpinner.classList.add("hidden");
    }

    // Select container ni ko'rsatish
    if (customSelectContainer) {
      customSelectContainer.style.display = "flex";
    }

    renderDropdown("teamSelect", "teamDropdown");
  })
  .catch((err) => {
    console.error("Failed to load leagues", err);

    // Refereelarni yuklash (xatolik bo'lsa ham)
    loadReferees();

    // Loading spinner ni yashirish xatolik bo'lsa ham
    if (loadingSpinner) {
      loadingSpinner.classList.add("hidden");
    }

    // Select container ni ko'rsatish
    if (customSelectContainer) {
      customSelectContainer.style.display = "flex";
    }

    showErrorMessage("❌ Liga ma'lumotlarini yuklashda xatolik yuz berdi!");
  });

// ================= CALCULATE TEAM TABLE STATS =================
// Home va away statistikalarini birlashtirib, turnir jadvali statistikalarini hisoblash
function calculateTeamTableStats(team) {
  const h = team.h || {};
  const a = team.a || {};

  // Home va away statistikalarini qo'shib hisoblash
  const totalWins = (h.wins || 0) + (a.wins || 0);
  const totalDraws = (h.draws || 0) + (a.draws || 0);
  const totalLosses = (h.losses || 0) + (a.losses || 0);
  const totalGoalsFor = (h.gf || 0) + (a.gf || 0);
  const totalGoalsAgainst = (h.ga || 0) + (a.ga || 0);
  const totalGoalDiff = totalGoalsFor - totalGoalsAgainst;
  const totalPlayed = totalWins + totalDraws + totalLosses;

  // Ochkolar hisoblash (win * 3 + draw * 1)
  const calculatedPoints = totalWins * 3 + totalDraws * 1;

  return {
    wins: totalWins,
    draws: totalDraws,
    losses: totalLosses,
    goalsFor: totalGoalsFor,
    goalsAgainst: totalGoalsAgainst,
    goalDiff: totalGoalDiff,
    played: totalPlayed,
    points: calculatedPoints,
  };
}

// ================= RENDER DROPDOWN =================
function renderDropdown(selectId, dropdownId) {
  const box = document.getElementById(selectId);
  const list = document.getElementById(dropdownId);
  list.innerHTML = "";

  // Custom select doim ochiq bo'lishi uchun
  list.classList.add("visible");

  // Liga bo'yicha guruhlash
  const getLeagueFromTeam = (team) => {
    if (team.league) return team.league;
    if (team.logo) {
      const match = team.logo.match(/\.\/([^\/]+)\//);
      if (match) return match[1];
    }
    return "unknown";
  };

  // Jamoalarni liga bo'yicha guruhlash
  const teamsByLeague = {};
  teams.forEach((team) => {
    const league = getLeagueFromTeam(team);
    if (!teamsByLeague[league]) {
      teamsByLeague[league] = [];
    }
    teamsByLeague[league].push(team);
  });

  // Har bir liga uchun turnir jadvalini tashkil qilish (position bo'yicha tartiblash)
  Object.keys(teamsByLeague).forEach((league) => {
    const leagueTeams = teamsByLeague[league].sort((a, b) => {
      const posA = a.position || 999;
      const posB = b.position || 999;
      return posA - posB;
    });

    // Liga sarlavhasi - chiroyli formatlash
    const formatLeagueName = (league) => {
      const leagueNames = {
        "premier-liga": "Premier Liga",
        "la-liga": "La Liga",
        "serie-a": "Serie A",
        bundesliga: "Bundesliga",
        "ligue-1": "Ligue 1",
        "champions-league": "Champions League",
        "europa-league": "Europa League",
        "primer-liga": "Premier Liga",
      };

      if (leagueNames[league]) {
        return leagueNames[league];
      }

      // Agar ro'yxatda yo'q bo'lsa, formatlash
      return league
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
    };

    const leagueTitle = document.createElement("li");
    leagueTitle.className = "league-title";
    leagueTitle.innerHTML = `<span class="league-title-text">${formatLeagueName(
      league
    )}</span>`;
    list.appendChild(leagueTitle);

    // Liga jamoalarini ko'rsatish - Jadval formatida
    // Jadval sarlavhasi
    const tableHeader = document.createElement("li");
    tableHeader.className = "table-header";
    tableHeader.innerHTML = `
      <div class="table-header-row">
        <div class="table-col-pos">#</div>
        <div class="table-col-team">Jamoa</div>
        <div class="table-col-stat">O</div>
        <div class="table-col-stat">G'</div>
        <div class="table-col-stat">D</div>
        <div class="table-col-stat">M</div>
        <div class="table-col-goals">G</div>
        <div class="table-col-goals">O'</div>
        <div class="table-col-diff">F</div>
        <div class="table-col-points">Och</div>
      </div>
    `;
    list.appendChild(tableHeader);

    leagueTeams.forEach((t, index) => {
      // Turnir jadvali statistikalarini hisoblash (home + away)
      const tableStats = calculateTeamTableStats(t);
      const position = t.position || index + 1;
      const round = t.tur || t.round || "-";

      // Iterating directly over teams
      const item = document.createElement("li");
      item.className = "team-item table-row";
      item.innerHTML = `
      <div class="team-select-item table-row-content">
        <div class="table-col-pos">
          <span class="position-badge">${position}</span>
        </div>
        <div class="table-col-team">
          <img src="${t.logo}" class="team-logo-table">
          <span class="team-name-table">${t.name}</span>
        </div>
        <div class="table-col-stat">${tableStats.played}</div>
        <div class="table-col-stat win-stat">${tableStats.wins}</div>
        <div class="table-col-stat draw-stat">${tableStats.draws}</div>
        <div class="table-col-stat loss-stat">${tableStats.losses}</div>
        <div class="table-col-goals">${tableStats.goalsFor}</div>
        <div class="table-col-goals">${tableStats.goalsAgainst}</div>
        <div class="table-col-diff ${
          tableStats.goalDiff >= 0 ? "positive" : "negative"
        }">
          ${tableStats.goalDiff >= 0 ? "+" : ""}${tableStats.goalDiff}
        </div>
        <div class="table-col-points">${tableStats.points}</div>
      </div>
    `;

      item.addEventListener("click", async (ev) => {
        // Birinchi jamoani tanlash
        if (!selectedHomeTeam) {
          // Team obyektini to'liq ko'chirish
          selectedHomeTeam = { ...t };
          // Debug: team ma'lumotlarini tekshirish
          console.log("Home team tanlandi:", selectedHomeTeam);
          if (!selectedHomeTeam.name) {
            console.error("❌ Team obyektida name property yo'q:", t);
            showErrorMessage(
              "⚠️ Jamoa ma'lumotlari noto'g'ri. Iltimos, qayta urinib ko'ring."
            );
            return;
          }
          box.innerHTML = `<img src="${t.logo || ""}" class="team-logo"> ${
            t.name
          } (Uy)`;
        }
        // Ikkinchi jamoani tanlash
        else if (!selectedAwayTeam && selectedHomeTeam.name !== t.name) {
          // Team obyektini to'liq ko'chirish
          selectedAwayTeam = { ...t };
          // Debug: team ma'lumotlarini tekshirish
          console.log("Away team tanlandi:", selectedAwayTeam);
          if (!selectedAwayTeam.name) {
            console.error("❌ Team obyektida name property yo'q:", t);
            showErrorMessage(
              "⚠️ Jamoa ma'lumotlari noto'g'ri. Iltimos, qayta urinib ko'ring."
            );
            selectedAwayTeam = null;
            return;
          }
          box.innerHTML += ` / <img src="${t.logo || ""}" class="team-logo"> ${
            t.name
          } (Mehmon)`;

          // O'yinni qo'shish - async funksiyani kutib olish
          try {
            await addMatchToList();
          } catch (error) {
            console.error("❌ Match qo'shishda xatolik:", error);
            showErrorMessage(
              "⚠️ Match qo'shishda xatolik yuz berdi. Iltimos, qayta urinib ko'ring."
            );
            // Xatolik bo'lsa, selectni tozalash
            clearSelection();
            updateDropdownOptions();
            return;
          }

          // Selectni tozalash (faqat muvaffaqiyatli qo'shilgandan keyin)
          clearSelection();

          // Opasityni normal holatga qaytarish
          updateDropdownOptions();
        }

        // Opasity va pointer-eventsni yangilash
        updateDropdownOptions();
        ev.stopPropagation();
      });

      item.addEventListener("mouseenter", () => {
        const selectItem = item.querySelector(".team-select-item");
        if (selectItem) {
          selectItem.style.background = "#f0f0f0";
        }
      });

      item.addEventListener("mouseleave", () => {
        const selectItem = item.querySelector(".team-select-item");
        if (selectItem) {
          selectItem.style.background = "transparent";
        }
      });

      list.appendChild(item);
    });
  });
}

function updateDropdownOptions() {
  const list = document.getElementById("teamDropdown");
  const items = list.querySelectorAll(".team-item");

  // Tanlangan jamoalarni hisobga olib, dropdown elementlarini yangilash
  items.forEach((item) => {
    const teamName = item.textContent.trim();

    // Agar jamoa tanlangan bo'lsa, uni ko'rsatmaymiz
    if (
      (selectedHomeTeam && teamName === selectedHomeTeam.name) ||
      (selectedAwayTeam && teamName === selectedAwayTeam.name)
    ) {
      item.style.display = "none";
    } else {
      item.style.display = "block";
    }
  });
}
// ================= RENDER DROPDOWN =================
// ================= ADD MATCH =================
async function addMatchToList() {
  console.log("addMatchToList chaqirildi");
  console.log("selectedHomeTeam:", selectedHomeTeam);
  console.log("selectedAwayTeam:", selectedAwayTeam);

  // Xatolikni to'g'ri boshqarish: Jamolarni tanlashni tekshirish
  if (!selectedHomeTeam || !selectedAwayTeam) {
    console.error(
      "⚠️ selectedHomeTeam yoki selectedAwayTeam null yoki undefined"
    );
    showErrorMessage("⚠️ Iltimos, uy va mehmon jamoalarini tanlang!");
    return;
  }

  // Xatolikni to'g'ri boshqarish: Team obyektlarining to'liq ekanligini tekshirish
  if (!selectedHomeTeam.name || !selectedAwayTeam.name) {
    console.error("⚠️ Team obyektida name property yo'q:", {
      selectedHomeTeam,
      selectedAwayTeam,
    });
    showErrorMessage(
      "⚠️ Jamoa ma'lumotlari to'liq emas. Iltimos, qayta tanlang!"
    );
    clearSelection();
    return;
  }

  // Xatolikni to'g'ri boshqarish: Bir xil jamoa tanlashni tekshirish
  if (selectedHomeTeam.name === selectedAwayTeam.name) {
    showErrorMessage("⚠️ Uy va mehmon jamoasi bir xil bo'lishi mumkin emas!");
    return;
  }

  // Xatolikni to'g'ri boshqarish: Takrorlanishni tekshirish
  const matchKey = `${selectedHomeTeam.name}-${selectedAwayTeam.name}`;
  const reverseMatchKey = `${selectedAwayTeam.name}-${selectedHomeTeam.name}`;

  const isDuplicate = matches.some((existingMatch) => {
    const existingKey = `${existingMatch.home}-${existingMatch.away}`;
    const existingReverseKey = `${existingMatch.away}-${existingMatch.home}`;
    return (
      existingKey === matchKey ||
      existingKey === reverseMatchKey ||
      existingReverseKey === matchKey ||
      existingReverseKey === reverseMatchKey
    );
  });

  if (isDuplicate) {
    showErrorMessage(
      `⚠️ Bu match allaqachon qo'shilgan! (${selectedHomeTeam.name} vs ${selectedAwayTeam.name})`
    );
    return;
  }

  // Refereelarni yuklash (agar hali yuklanmagan bo'lsa)
  if (refereesList.length === 0) {
    await loadReferees();
  }

  // Match yaratish - barcha propertylarni xavfsiz olish
  const match = {
    home: selectedHomeTeam.name || "",
    away: selectedAwayTeam.name || "",
    homeLogo: selectedHomeTeam.logo || "",
    awayLogo: selectedAwayTeam.logo || "",
    homeStats: selectedHomeTeam.h || null,
    awayStats: selectedAwayTeam.a || null,
    homePoints: selectedHomeTeam.points || 0,
    awayPoints: selectedAwayTeam.points || 0,
    homePosition: selectedHomeTeam.position || null,
    awayPosition: selectedAwayTeam.position || null,
    homeTemp: selectedHomeTeam.temp || null,
    awayTemp: selectedAwayTeam.temp || null,
    qolganTurhome: selectedHomeTeam.qolganTur || null,
    qolganTurAway: selectedAwayTeam.qolganTur || null,
    homeTur: selectedHomeTeam.tur || null,
    awayTur: selectedHomeTeam.tur || null,
  };

  console.log("Match ma'lumotlari:", match); // Match ma'lumotlarini konsolga chiqarish

  // Match qo'shish
  try {
    matches.push(match);
    renderMatchItem(match);
    // Tester modalga ham yuklash
    // Muvaffaqiyatli xabar ko'rsatish
    showSuccessMessage(
      `✅ Match qo'shildi: ${selectedHomeTeam.name} vs ${selectedAwayTeam.name}`
    );
  } catch (error) {
    console.error("Match qo'shishda xatolik:", error);
    showErrorMessage(
      "❌ Match qo'shishda xatolik yuz berdi. Iltimos, qayta urinib ko'ring."
    );
  }
}

// ================= CALCULATE MOST LIKELY GOALS =================
// Bu funksiya calculateMatchStatistics dan foydalanadi, shunda barcha yangi funksiyalar ishlatiladi
// (Forma, Trend, H2H, Turnir jadvali motivatsiyasi va boshqalar)
// Referee ma'lumotlari (goalModifier) ham hisobga olinadi
function calculateMostLikelyGoals(match, refereeData = null) {
  // calculateMatchStatistics funksiyasidan foydalanish
  // Bu barcha yangi funksiyalarni (forma, trend, h2h, turnir jadvali va boshqalar) ishlatadi
  // Referee ma'lumotlarini calculateMatchStatistics ga o'tkazish - referee tasiri lambda hisoblashda qo'llanadi
  const stats = calculateMatchStatistics(match, refereeData);

  if (!stats) {
    return { home: 0, away: 0 };
  }

  // Eng ehtimoliy gollarni topish (statistikadan)
  // Referee tasiri allaqachon lambda (o'rtacha gol) hisoblashda qo'llangan
  const homeMostLikely = stats.homeGoalProbabilities.reduce((max, current) =>
    current.probability > max.probability ? current : max
  );
  const awayMostLikely = stats.awayGoalProbabilities.reduce((max, current) =>
    current.probability > max.probability ? current : max
  );

  // Debug: Poisson ehtimollarini ko'rsatish
  console.log(
    "🔍 HOME Poisson ehtimollari:",
    stats.homeGoalProbabilities
      .map((p) => `${p.goals}: ${p.probability.toFixed(4)}`)
      .join(", ")
  );
  console.log(
    "🔍 AWAY Poisson ehtimollari:",
    stats.awayGoalProbabilities
      .map((p) => `${p.goals}: ${p.probability.toFixed(4)}`)
      .join(", ")
  );
  console.log(
    "🔍 Eng ehtimoliy HOME gol:",
    homeMostLikely.goals,
    `(ehtimollik: ${homeMostLikely.probability.toFixed(4)})`
  );
  console.log(
    "🔍 Eng ehtimoliy AWAY gol:",
    awayMostLikely.goals,
    `(ehtimollik: ${awayMostLikely.probability.toFixed(4)})`
  );
  console.log(
    "🔍 Lambda (o'rtacha gol):",
    `home=${stats.homeAvgGoals.toFixed(2)}, away=${stats.awayAvgGoals.toFixed(
      2
    )}`
  );

  return {
    home: homeMostLikely.goals,
    away: awayMostLikely.goals,
  };
}

function renderMatchItem(match) {
  console.log("Matches massivi:", match);
  const list = document.getElementById("matchList");
  const div = document.createElement("div");

  // Cross-league tekshiruvi
  const getLeagueFromTeam = (team) => {
    if (team?.league) return team.league;
    if (team?.logo) {
      const logoMatch = team.logo.match(/\.\/([^\/]+)\//);
      if (logoMatch) return logoMatch[1];
    }
    return "unknown";
  };

  const homeTeam = teams.find((t) => t.name === match.home);
  const awayTeam = teams.find((t) => t.name === match.away);
  const homeLeague = homeTeam ? getLeagueFromTeam(homeTeam) : null;
  const awayLeague = awayTeam ? getLeagueFromTeam(awayTeam) : null;
  const isCrossLeague = homeLeague && awayLeague && homeLeague !== awayLeague;

  div.className = "match-item";
  if (isCrossLeague) {
    div.classList.add("cross-league-match");
  }

  div.innerHTML = `
    ${
      isCrossLeague
        ? '<div class="cross-league-badge"><span class="fire-icon">🔥</span> Cross-League Match</div>'
        : ""
    }
    <div class="match-teams">
      <div class="team-wrapper">
        <div class="weather-indicator" id="weather-home-${match.home
          .replace(/\s+/g, "-")
          .replace(/[^a-zA-Z0-9-]/g, "")}-${match.away
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9-]/g, "")}">
          <span class="weather-icon">☁️</span>
          <span class="weather-temp">--°</span>
        </div>
        <img src="${match.homeLogo}" class="team-logo" alt="${match.home}">
        <b>${match.home}</b>
      </div>
      <div class="match-goals">
        <div class="goal-select">
          <select class="homeGoalsSelect">${[0, 1, 2, 3, 4, 5, 6, 7]
            .map((n) => `<option value="${n}">${n}</option>`)
            .join("")}</select>
        </div>
        <span class="score-separator">-</span>
        <div class="goal-select">
          <select class="awayGoalsSelect">${[0, 1, 2, 3, 4, 5, 6, 7]
            .map((n) => `<option value="${n}">${n}</option>`)
            .join("")}</select>
        </div>
      </div>
      <div class="team-wrapper">
        <img src="${match.awayLogo}" class="team-logo" alt="${match.away}">
        <b>${match.away}</b>
      </div>
    </div>

    <div class="match-actions">
      <button class="removeMatchBtn" title="O'yinni o'chirish">
        <span class="btn-icon">🗑️</span>
        <span class="btn-text">O'chirish</span>
      </button>
      <button class="toggleStatsBtn" title="Statistikani ko'rsatish/yashirish">
        <span class="btn-icon">📊</span>
        <span class="btn-text">Stats</span>
      </button>
    </div>

    <div class="mini-stats-container hidden"> 
    </div>
  `;

  list.appendChild(div);

  // Ob-havo ma'lumotlarini yuklash va ko'rsatish
  // DOM elementlar yaratilgandan keyin chaqirish (setTimeout orqali)
  setTimeout(() => {
    loadWeatherForMatch(match, div);
  }, 100);

  // Goal selects for home and away teams
  const homeGoalsSelect = div.querySelector(".homeGoalsSelect");
  const awayGoalsSelect = div.querySelector(".awayGoalsSelect");

  homeGoalsSelect.addEventListener("change", (e) => {
    const v = parseInt(e.target.value);
    match.homeGoalsRange = Array.from({ length: v + 1 }, (_, i) => i);
  });

  awayGoalsSelect.addEventListener("change", (e) => {
    const v = parseInt(e.target.value);
    match.awayGoalsRange = Array.from({ length: v + 1 }, (_, i) => i);
  });

  // Referee select elementini topish va qo'shish
  const matchGoalsDiv = div.querySelector(".match-goals");
  if (matchGoalsDiv) {
    const refereeContainer = document.createElement("div");
    refereeContainer.className = "match-referee-container";

    // Refereelar ro'yxatini tekshirish va yuklash
    const currentRefereesList = refereesList.length > 0 ? refereesList : [];

    refereeContainer.innerHTML = `
      <label>Referi:</label>
      <select class="matchRefereeSelect" id="refereeSelect-${match.home}-${
      match.away
    }">
        <option value="">Referi tanlang</option>
        ${currentRefereesList
          .map(
            (referee) =>
              `<option value="${referee.name}" data-character="${referee.character}" data-goal-modifier="${referee.goalModifier}">${referee.name}</option>`
          )
          .join("")}
      </select>
    `;

    // Select hover va focus effektlari uchun style qo'shish (agar hali qo'shilmagan bo'lsa)
    if (!document.getElementById("refereeSelectStyles")) {
      const styleEl = document.createElement("style");
      styleEl.id = "refereeSelectStyles";
      styleEl.textContent = `
        .matchRefereeSelect:hover {
          border-color: #4CAF50 !important;
          box-shadow: 0 2px 4px rgba(76, 175, 80, 0.2);
        }
        .matchRefereeSelect:focus {
          border-color: #4CAF50 !important;
          box-shadow: 0 0 0 3px rgba(76, 175, 80, 0.1);
        }
      `;
      document.head.appendChild(styleEl);
    }

    // Referee selectni ikki jamoaning pastiga joylashtirish
    div.appendChild(refereeContainer); // Bu yerda refereeni ikki jamoaning pastida qo'yamiz

    // Agar refereelar bo'sh bo'lsa, yuklash va selectni yangilash
    if (currentRefereesList.length === 0) {
      loadReferees().then(() => {
        const refereeSelect = refereeContainer.querySelector(
          ".matchRefereeSelect"
        );
        if (refereeSelect && refereesList.length > 0) {
          // Select ichidagi optionlarni yangilash
          const optionsHTML = refereesList
            .map(
              (referee) =>
                `<option value="${referee.name}" data-character="${referee.character}" data-goal-modifier="${referee.goalModifier}">${referee.name}</option>`
            )
            .join("");
          refereeSelect.innerHTML = `<option value="">Referi tanlang</option>${optionsHTML}`;
        }
      });
    }

    // Referee select elementini topish
    const refereeSelect = refereeContainer.querySelector(".matchRefereeSelect");

    // Referee tanlanganda, eng ehtimoliy gollarni yangilash
    if (refereeSelect) {
      refereeSelect.addEventListener("change", async (e) => {
        const selectedRefereeName = e.target.value;
        match.referee = selectedRefereeName;

        // Referee ma'lumotlarini topish
        let refereeData = null;
        if (selectedRefereeName) {
          refereeData = refereesList.find(
            (r) => r.name === selectedRefereeName
          );

          // Debug: Referee ma'lumotlarini tekshirish
          console.log("🔍 Referee tanlandi:", selectedRefereeName);
          console.log("🔍 Referee ma'lumotlari:", refereeData);
          console.log("🔍 RefereesList:", refereesList);
        } else {
          console.log("🔍 Referee tanlanmadi (bo'sh)");
        }

        // Eng ehtimoliy gollarni yangilash (referee goalModifier bilan)
        try {
          console.log(
            "🔍 calculateMostLikelyGoals chaqirilmoqda, refereeData: ",
            refereeData
          );
          const mostLikelyGoals = calculateMostLikelyGoals(match, refereeData);
          console.log("🔍 Eng ehtimoliy gol natijasi:", mostLikelyGoals);

          if (mostLikelyGoals && homeGoalsSelect && awayGoalsSelect) {
            const oldHome = homeGoalsSelect.value;
            const oldAway = awayGoalsSelect.value;

            homeGoalsSelect.value = mostLikelyGoals.home;
            awayGoalsSelect.value = mostLikelyGoals.away;

            console.log(
              `🔍 Gol yangilandi: ${oldHome}-${oldAway} → ${mostLikelyGoals.home}-${mostLikelyGoals.away}`
            );

            // Change event ni trigger qilish
            const homeChangeEvent = new Event("change", { bubbles: true });
            homeGoalsSelect.dispatchEvent(homeChangeEvent);

            const awayChangeEvent = new Event("change", { bubbles: true });
            awayGoalsSelect.dispatchEvent(awayChangeEvent);
          } else {
            console.warn("⚠️ mostLikelyGoals yoki select elementlar topilmadi");
          }
        } catch (error) {
          console.error("❌ Eng ehtimoliy golni hisoblashda xatolik:", error);
          console.error("❌ Error stack:", error.stack);
        }
      });
    }
  }

  // Eng ehtimoliy golni hisoblab, selectlarga qo'yish
  try {
    const mostLikelyGoals = calculateMostLikelyGoals(match, null);
    if (mostLikelyGoals && homeGoalsSelect && awayGoalsSelect) {
      homeGoalsSelect.value = mostLikelyGoals.home;
      awayGoalsSelect.value = mostLikelyGoals.away;

      // Change event ni trigger qilish
      const homeChangeEvent = new Event("change", { bubbles: true });
      homeGoalsSelect.dispatchEvent(homeChangeEvent);

      const awayChangeEvent = new Event("change", { bubbles: true });
      awayGoalsSelect.dispatchEvent(awayChangeEvent);
    }
  } catch (error) {
    console.error("Eng ehtimoliy golni hisoblashda xatolik:", error);
  }

  // Handle remove match
  const removeBtn = div.querySelector(".removeMatchBtn");
  removeBtn.addEventListener("click", () => {
    matches = matches.filter((m) => m !== match);
    div.remove();
    // Tester modalni yangilash
  });

  // Toggle stats visibility
  const statsBtn = div.querySelector(".toggleStatsBtn");
  const statsContainer = div.querySelector(".mini-stats-container");

  statsBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();

    const isHidden = statsContainer.classList.contains("hidden");
    console.log(
      "Stats toggle clicked, current state:",
      isHidden ? "hidden" : "visible"
    );

    statsContainer.classList.toggle("hidden");

    const isNowHidden = statsContainer.classList.contains("hidden");
    console.log(
      "Stats toggle after, new state:",
      isNowHidden ? "hidden" : "visible"
    );

    // Tugma matnini yangilash
    const btnIcon = statsBtn.querySelector(".btn-icon");
    const btnText = statsBtn.querySelector(".btn-text");
    if (btnIcon) btnIcon.textContent = isNowHidden ? "📊" : "📈";
    if (btnText) btnText.textContent = isNowHidden ? "Stats" : "Yashirish";

    if (!isNowHidden) {
      statsContainer.innerHTML = "";
      renderMiniStats(match, statsContainer);
    }
  });
}

// ================= CLEAR SELECTION =================
function clearSelection() {
  selectedHomeTeam = null;
  selectedAwayTeam = null;

  const box = document.getElementById("teamSelect");
  box.innerHTML = "Jamoa tanlang";
}

// Gol urgan o'yinchilarni formatlash funksiyasi (global)
function formatGoalScorers(scorers) {
  if (!scorers || scorers.length === 0) return "-";

  // O'yinchilarni guruhlash va gol sonini hisoblash
  const playerGoals = {};
  scorers.forEach((scorer) => {
    const playerName = scorer.playerName || scorer;
    const playerID = scorer.playerID;
    const key = playerID ? `${playerID}-${playerName}` : playerName;

    if (!playerGoals[key]) {
      playerGoals[key] = {
        name: playerName,
        goals: 0,
      };
    }
    playerGoals[key].goals += 1;
  });

  // Har bir o'yinchi uchun formatlash
  return Object.values(playerGoals)
    .map((player) => {
      let displayName = player.name;
      if (player.goals === 2) {
        displayName += " (dubl)";
      } else if (player.goals === 3) {
        displayName += " (xetrik)";
      } else if (player.goals > 3) {
        displayName += ` (${player.goals} gol)`;
      }
      return displayName;
    })
    .join("<br>");
}

function renderMiniStats(match, statsContainer) {
  // Helper function to get color based on percentage
  const getColor = (percentage) => {
    if (percentage >= 70) return "green"; // High
    if (percentage >= 40) return "yellow"; // Average
    return "red"; // Low
  };

  // Helper function to calculate percentage
  const calculatePercentage = (value, total) => {
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  };

  // Helper function to calculate factorial
  const factorial = (n) => {
    if (n === 0 || n === 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) {
      result *= i;
    }
    return result;
  };

  // Helper function to calculate Poisson probability
  // P(k goals) = (λ^k * e^(-λ)) / k!
  const poissonProbability = (k, lambda) => {
    if (lambda <= 0) return 0;
    const e = Math.E; // Euler's number (2.71828...)
    const numerator = Math.pow(lambda, k) * Math.exp(-lambda);
    const denominator = factorial(k);
    return numerator / denominator;
  };

  // Liga aniqlash funksiyasi
  const getLeagueFromTeam = (team) => {
    if (team.league) return team.league;
    if (team.logo) {
      const match = team.logo.match(/\.\/([^\/]+)\//);
      if (match) return match[1];
    }
    return "unknown";
  };

  // Find teams in the teams array
  const homeTeam = teams.find((t) => t.name === match.home);
  const awayTeam = teams.find((t) => t.name === match.away);

  if (!homeTeam || !awayTeam) {
    console.warn("Jamoa topilmadi:", match.home, match.away);
    return;
  }

  // Liga tekshiruvi
  const homeLeague = getLeagueFromTeam(homeTeam);
  const awayLeague = getLeagueFromTeam(awayTeam);
  const isCrossLeague = homeLeague && awayLeague && homeLeague !== awayLeague;

  // Calculate team motivation (turnir jadvali motivatsiyasi + H2H + Form)
  let homeMotivation =
    homeTeam && homeLeague
      ? calculateTablePositionMotivation(homeTeam, homeLeague)
      : 0;
  let awayMotivation =
    awayTeam && awayLeague
      ? calculateTablePositionMotivation(awayTeam, awayLeague)
      : 0;

  // H2H faktorini qo'shish (head-to-head match natijasi)
  const allMatches = [...(homeTeam?.l5m || []), ...(awayTeam?.l5m || [])];
  const h2hMatches = allMatches.filter(
    (m) =>
      (m.home === homeTeam.name && m.away === awayTeam.name) ||
      (m.home === awayTeam.name && m.away === homeTeam.name)
  );

  if (h2hMatches.length > 0) {
    const h2hFactor = calculateH2HFactor(
      h2hMatches,
      homeTeam.name,
      awayTeam.name
    );
    // H2H faktorini motivatsiyaga qo'shish (1.0 dan farq)
    // Agar h2hFactor > 1.0 bo'lsa, jamoa yaxshi natija ko'rsatgan, motivatsiya oshadi
    // Agar h2hFactor < 1.0 bo'lsa, jamoa yomon natija ko'rsatgan, motivatsiya kamayadi
    const h2hMotivationBonus = (h2hFactor - 1.0) * 0.1; // 0.1 ko'paytiruvchi
    homeMotivation += h2hMotivationBonus;
    awayMotivation -= h2hMotivationBonus; // Teskari ta'sir
  }

  // Last 5 match faktorini qo'shish
  const homeLastFive = homeTeam?.l5m || [];
  const awayLastFive = awayTeam?.l5m || [];

  if (homeLastFive.length > 0) {
    const homeFormFactor = calculateFormFactor(
      homeLastFive,
      true,
      homeTeam.name
    );
    // Form faktorini motivatsiyaga qo'shish (1.0 dan farq)
    const formMotivationBonus = (homeFormFactor - 1.0) * 0.08; // 0.08 ko'paytiruvchi
    homeMotivation += formMotivationBonus;
  }

  if (awayLastFive.length > 0) {
    const awayFormFactor = calculateFormFactor(
      awayLastFive,
      false,
      awayTeam.name
    );
    // Form faktorini motivatsiyaga qo'shish (1.0 dan farq)
    const formMotivationBonus = (awayFormFactor - 1.0) * 0.08; // 0.08 ko'paytiruvchi
    awayMotivation += formMotivationBonus;
  }

  // Cheklash: -0.3 dan +0.3 gacha
  homeMotivation = Math.max(-0.3, Math.min(0.3, homeMotivation));
  awayMotivation = Math.max(-0.3, Math.min(0.3, awayMotivation));

  // Convert motivation to percentage (-0.3 to +0.3 -> 0% to 100%)
  // Formula: ((motivation + 0.3) / 0.6) * 100
  const homeMotivationPct = Math.max(
    0,
    Math.min(100, Math.round(((homeMotivation + 0.3) / 0.6) * 100))
  );
  const awayMotivationPct = Math.max(
    0,
    Math.min(100, Math.round(((awayMotivation + 0.3) / 0.6) * 100))
  );

  // Cross-league o'yinlar uchun o'z ligasidagi stats ishlatiladi
  // Same league o'yinlar uchun match stats ishlatiladi
  const homeTeamStats = isCrossLeague ? homeTeam.h : match.h || homeTeam.h;
  const awayTeamStats = isCrossLeague ? awayTeam.a : match.a || awayTeam.a;

  // Calculate home team HOME stats percentages (uy jamoa uyda o'ynaydi)
  const homeHomePlayed = homeTeamStats?.played || 0;
  const homeHomeWinPct = calculatePercentage(
    homeTeamStats?.wins || 0,
    homeHomePlayed
  );
  const homeHomeDrawPct = calculatePercentage(
    homeTeamStats?.draws || 0,
    homeHomePlayed
  );
  const homeHomeLossPct = calculatePercentage(
    homeTeamStats?.losses || 0,
    homeHomePlayed
  );
  const homeHomeGoalsForPct =
    homeHomePlayed > 0
      ? calculatePercentage(homeTeamStats?.gf || 0, homeHomePlayed * 2)
      : 0;
  const homeHomeGoalsAgainstPct =
    homeHomePlayed > 0
      ? calculatePercentage(homeTeamStats?.ga || 0, homeHomePlayed * 2)
      : 0;
  const homeHomeWinrate =
    homeHomePlayed > 0
      ? calculatePercentage(homeTeamStats?.wins || 0, homeHomePlayed)
      : 0;

  // Calculate player impact for home team - yangi winrate asosida
  // JAMOA WINRATE ham hisobga olinadi (narxdan kelib chiqadi)
  const calculatePlayerImpact = (players, teamName) => {
    let totalImpact = 0;
    let activePlayers = 0;
    const unavailablePlayers = [];

    // ========== YANGI: JAMOA WINRATE (narxdan kelib chiqadi, o'zgarmas) ==========
    const teamWinrate = calculateTeamWinrateFromMarketValue(teamName);
    // Jamoa winrate ni o'rtacha winrate sifatida qo'shish
    // Formula: (teamWinrate - 50) / 50 * 0.3 (30% ta'sir)
    const teamWinrateImpact = ((teamWinrate - 50) / 50) * 0.3;
    totalImpact += teamWinrateImpact;

    // Pozitsiyaga qarab weight
    const positionWeights = {
      forward: 1.2,
      midfielder: 1.0,
      defender: 0.8,
      goalkeeper: 0.6,
    };

    // Faqat starter o'yinchilarni filtrlash
    const starterPlayers = players.filter((player) => player.starter === true);

    starterPlayers.forEach((player) => {
      // Check if player is unavailable
      const isUnavailable = player.injury || !player.nextMatch;

      // Player winrate hisobga olinadi (injury va nextMatch holati ham)
      // Starter o'yinchilar uchun winrate mavjud bo'lishi kerak
      const playerWinrate = player.winrate || 50; // Default 50% agar winrate bo'lmasa
      const position = (player.position || "midfielder").toLowerCase();
      const weight = positionWeights[position] || 1.0;

      if (isUnavailable) {
        unavailablePlayers.push({
          name: player.name,
          position: player.position,
          reason: player.injury ? "Jarohat" : "Maydonga tushmaydi",
        });
        // Injury bo'lsa, winrate kamaytiruvchi ta'sir ko'rsatadi
        if (player.injury) {
          totalImpact -= (playerWinrate / 100) * weight * 0.3; // 30% kamaytirish
        }
        return;
      }

      // Maydonga tushgan starter o'yinchilar uchun winrate to'liq hisobga olinadi
      // Pozitsiyaga qarab weight qo'shiladi
      // Winrate 50 dan past bo'lsa, kamaytiruvchi ta'sir, yuqori bo'lsa, oshiruvchi ta'sir
      // Player winrate jamoa winrate bilan birga hisobga olinadi
      // Formula: player winrate + (team winrate - 50) * 0.2 (20% jamoa winrate ta'siri)
      const adjustedPlayerWinrate = playerWinrate + (teamWinrate - 50) * 0.2;
      const normalizedWinrate = (adjustedPlayerWinrate - 50) / 50; // -1 dan +1 gacha
      const playerImpact = normalizedWinrate * weight * 0.5; // 0.5 multiplier realistik qilish uchun
      totalImpact += playerImpact;
      activePlayers++;
    });

    // Return impact and unavailable players info
    return {
      impact: totalImpact,
      activeCount: activePlayers,
      unavailable: unavailablePlayers,
    };
  };

  // Get home team players
  const homeTeamPlayers = homeTeam?.tp || [];
  const homePlayerData = calculatePlayerImpact(homeTeamPlayers, homeTeam.name);
  const homePlayerImpact = homePlayerData.impact;
  const homeUnavailablePlayers = homePlayerData.unavailable;

  // Calculate average goals (lambda) for home team with player impact
  const baseHomeAvgGoals =
    homeHomePlayed > 0 ? (homeTeamStats?.gf || 0) / homeHomePlayed : 0;

  // Calculate reduction factor based on unavailable players
  // More unavailable players = more reduction
  const totalPlayers = homeTeamPlayers.length || 6; // Default 6 players
  const unavailableCount = homeUnavailablePlayers.length;
  const unavailableRatio = unavailableCount / totalPlayers;

  // If key players (forwards/midfielders) are unavailable, reduce more
  const keyPlayersUnavailable = homeUnavailablePlayers.filter(
    (p) => p.position === "forward" || p.position === "midfielder"
  ).length;
  const keyReduction =
    keyPlayersUnavailable > 0 ? keyPlayersUnavailable * 0.15 : 0;

  // Total reduction: base reduction + key players reduction
  const reductionFactor = Math.max(
    0.3,
    1 - unavailableRatio * 0.5 - keyReduction
  );

  // Apply reduction to base goals
  const adjustedBaseGoals = baseHomeAvgGoals * reductionFactor;

  // Check opponent (away team) defenders availability
  // If opponent defenders are unavailable, increase goal probability
  const awayTeamDefenders =
    awayTeam?.tp?.filter((p) => p.position === "defender") || [];
  const awayDefendersUnavailable = awayTeamDefenders.filter(
    (p) => p.injury || !p.nextMatch
  ).length;

  // If 2 or more opponent defenders are unavailable, increase goal probability
  const opponentDefenderBonus =
    awayDefendersUnavailable >= 2 ? awayDefendersUnavailable * 0.2 : 0;

  // Add player impact only if there are active players
  // Player impact should be smaller if many players are unavailable
  const impactMultiplier =
    homePlayerData.activeCount > 0
      ? (homePlayerData.activeCount / totalPlayers) * 0.4
      : 0;

  const homeAvgGoalsUnlimited =
    adjustedBaseGoals +
    homePlayerImpact * impactMultiplier +
    opponentDefenderBonus;

  // Realistik cheklash: 0.3 dan 3.5 gacha (futbol hisoblari odatda 0-4 orasida)
  const homeAvgGoals = Math.max(0.3, Math.min(3.5, homeAvgGoalsUnlimited));

  // Calculate goal probabilities for home team (0 to 7 goals)
  const homeGoalProbabilities = [];
  for (let k = 0; k <= 7; k++) {
    const prob = poissonProbability(k, homeAvgGoals);
    homeGoalProbabilities.push({
      goals: k,
      probability: prob,
      percentage: Math.round(prob * 100 * 100) / 100, // Convert to percentage with 2 decimals
    });
  }

  // Find the most likely goal count for home team
  const homeMostLikely = homeGoalProbabilities.reduce((max, current) =>
    current.probability > max.probability ? current : max
  );

  // Calculate away team AWAY stats percentages (mehmon jamoa mehmonda o'ynaydi)
  const awayAwayPlayed = awayTeamStats?.played || 0;
  const awayAwayWinPct = calculatePercentage(
    awayTeamStats?.wins || 0,
    awayAwayPlayed
  );
  const awayAwayDrawPct = calculatePercentage(
    awayTeamStats?.draws || 0,
    awayAwayPlayed
  );
  const awayAwayLossPct = calculatePercentage(
    awayTeamStats?.losses || 0,
    awayAwayPlayed
  );
  const awayAwayGoalsForPct =
    awayAwayPlayed > 0
      ? calculatePercentage(awayTeamStats?.gf || 0, awayAwayPlayed * 2)
      : 0;
  const awayAwayGoalsAgainstPct =
    awayAwayPlayed > 0
      ? calculatePercentage(awayTeamStats?.ga || 0, awayAwayPlayed * 2)
      : 0;
  const awayAwayWinrate =
    awayAwayPlayed > 0
      ? calculatePercentage(awayTeamStats?.wins || 0, awayAwayPlayed)
      : 0;

  // Get away team players
  const awayTeamPlayers = awayTeam?.tp || [];
  const awayPlayerData = calculatePlayerImpact(awayTeamPlayers, awayTeam.name);
  const awayPlayerImpact = awayPlayerData.impact;
  const awayUnavailablePlayers = awayPlayerData.unavailable;

  // Calculate average goals (lambda) for away team with player impact
  const baseAwayAvgGoals =
    awayAwayPlayed > 0 ? (awayTeamStats?.gf || 0) / awayAwayPlayed : 0;
  // Adjust lambda based on player impact (more significant impact)
  // If players unavailable, reduce base goals
  // Calculate reduction factor based on unavailable players
  const awayTotalPlayers = awayTeamPlayers.length || 6;
  const awayUnavailableCount = awayUnavailablePlayers.length;
  const awayUnavailableRatio = awayUnavailableCount / awayTotalPlayers;

  // If key players (forwards/midfielders) are unavailable, reduce more
  const awayKeyPlayersUnavailable = awayUnavailablePlayers.filter(
    (p) => p.position === "forward" || p.position === "midfielder"
  ).length;
  const awayKeyReduction =
    awayKeyPlayersUnavailable > 0 ? awayKeyPlayersUnavailable * 0.15 : 0;

  // Total reduction: base reduction + key players reduction
  const awayReductionFactor = Math.max(
    0.3,
    1 - awayUnavailableRatio * 0.5 - awayKeyReduction
  );

  // Apply reduction to base goals
  const adjustedAwayBaseGoals = baseAwayAvgGoals * awayReductionFactor;

  // Check opponent (home team) defenders availability
  // If opponent defenders are unavailable, increase goal probability
  const homeTeamDefenders =
    homeTeam?.tp?.filter((p) => p.position === "defender") || [];
  const homeDefendersUnavailable = homeTeamDefenders.filter(
    (p) => p.injury || !p.nextMatch
  ).length;

  // If 2 or more opponent defenders are unavailable, increase goal probability
  const homeOpponentDefenderBonus =
    homeDefendersUnavailable >= 2 ? homeDefendersUnavailable * 0.2 : 0;

  // Add player impact only if there are active players
  const awayImpactMultiplier =
    awayPlayerData.activeCount > 0
      ? (awayPlayerData.activeCount / awayTotalPlayers) * 0.4
      : 0;

  const awayAvgGoalsUnlimited =
    adjustedAwayBaseGoals +
    awayPlayerImpact * awayImpactMultiplier +
    homeOpponentDefenderBonus;

  // Realistik cheklash: 0.3 dan 3.5 gacha (futbol hisoblari odatda 0-4 orasida)
  const awayAvgGoals = Math.max(0.3, Math.min(3.5, awayAvgGoalsUnlimited));

  // Calculate goal probabilities for away team (0 to 7 goals)
  const awayGoalProbabilities = [];
  for (let k = 0; k <= 7; k++) {
    const prob = poissonProbability(k, awayAvgGoals);
    awayGoalProbabilities.push({
      goals: k,
      probability: prob,
      percentage: Math.round(prob * 100 * 100) / 100, // Convert to percentage with 2 decimals
    });
  }

  // Find the most likely goal count for away team
  const awayMostLikely = awayGoalProbabilities.reduce((max, current) =>
    current.probability > max.probability ? current : max
  );

  // Find teams with positions before and after (o'z ligasidagi jamoalar)
  // Cross-league bo'lsa, har bir jamoa o'z ligasidagi jamoalar orasida solishtiriladi
  const homeLeagueTeams = isCrossLeague
    ? teams.filter((t) => getLeagueFromTeam(t) === homeLeague)
    : teams;
  const awayLeagueTeams = isCrossLeague
    ? teams.filter((t) => getLeagueFromTeam(t) === awayLeague)
    : teams;

  const sortedHomeLeagueTeams = [...homeLeagueTeams].sort(
    (a, b) => (a.position || 999) - (b.position || 999)
  );
  const sortedAwayLeagueTeams = [...awayLeagueTeams].sort(
    (a, b) => (a.position || 999) - (b.position || 999)
  );

  const homeTeamIndex = sortedHomeLeagueTeams.findIndex(
    (t) => t.name === match.home
  );
  const awayTeamIndex = sortedAwayLeagueTeams.findIndex(
    (t) => t.name === match.away
  );

  const homeTeamBefore =
    homeTeamIndex > 0 ? sortedHomeLeagueTeams[homeTeamIndex - 1] : null;
  const homeTeamAfter =
    homeTeamIndex < sortedHomeLeagueTeams.length - 1
      ? sortedHomeLeagueTeams[homeTeamIndex + 1]
      : null;
  const awayTeamBefore =
    awayTeamIndex > 0 ? sortedAwayLeagueTeams[awayTeamIndex - 1] : null;
  const awayTeamAfter =
    awayTeamIndex < sortedAwayLeagueTeams.length - 1
      ? sortedAwayLeagueTeams[awayTeamIndex + 1]
      : null;

  // Points o'z ligasidagi stats dan olinadi
  const homePoints = isCrossLeague
    ? homeTeam.points
    : match.homePoints || homeTeam.points;
  const awayPoints = isCrossLeague
    ? awayTeam.points
    : match.awayPoints || awayTeam.points;

  const homePointsDiffBefore = homeTeamBefore
    ? homePoints - (homeTeamBefore.points || 0)
    : 0;
  const homePointsDiffAfter = homeTeamAfter
    ? homePoints - (homeTeamAfter.points || 0)
    : 0;
  const awayPointsDiffBefore = awayTeamBefore
    ? awayPoints - (awayTeamBefore.points || 0)
    : 0;
  const awayPointsDiffAfter = awayTeamAfter
    ? awayPoints - (awayTeamAfter.points || 0)
    : 0;
  const pointsDiffBetweenTeams = homePoints - awayPoints;

  // =================== Home team stats (Uyda) ===================
  const homeDiv = document.createElement("div");
  homeDiv.classList.add("team-mini-stats");
  homeDiv.innerHTML = `
    <div class="stats-header">
      <strong>🏠 ${match.home}</strong> (Turnir jadvali: ${
    isCrossLeague
      ? homeTeam.position || "-"
      : match.homePosition || homeTeam.position || "-"
  })${isCrossLeague ? ` (${homeLeague})` : ""}
    </div>
    <div class="stats-content">
      <div class="stat-item">
        <span class="stat-label">Jamoa ochkolar soni:</span>
        <span class="stat-value">${homePoints || 0}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Jamoa motivatsiyasi:</span>
        <span class="stat-value ${getColor(
          homeMotivationPct
        )}">${homeMotivationPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Uyda g'alaba foizi:</span>
        <span class="stat-value ${getColor(
          homeHomeWinPct
        )}">${homeHomeWinPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Uyda durrang foizi:</span>
        <span class="stat-value ${getColor(
          homeHomeDrawPct
        )}">${homeHomeDrawPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Uyda mag'lubiyat foizi:</span>
        <span class="stat-value ${getColor(
          homeHomeLossPct
        )}">${homeHomeLossPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Uyda urgan gol foizi:</span>
        <span class="stat-value ${getColor(
          homeHomeGoalsForPct
        )}">${homeHomeGoalsForPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Uyda o'tkazilgan gol foizi:</span>
        <span class="stat-value ${getColor(
          homeHomeGoalsAgainstPct
        )}">${homeHomeGoalsAgainstPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Uyda winrate foizi:</span>
        <span class="stat-value ${getColor(
          homeHomeWinrate
        )}">${homeHomeWinrate}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Uyda o'rtacha gol:</span>
        <span class="stat-value">${homeAvgGoals.toFixed(2)}</span>
      </div>
      <div class="stat-item" style="margin-top: 10px; padding-top: 10px; border-top: 2px solid #ddd;">
        <span class="stat-label" style="font-weight: bold; color: #333;">Uyda eng ehtimoliy gol:</span>
      </div>
      <div class="stat-item" style="padding-left: 15px;">
        <span class="stat-label">${homeMostLikely.goals} gol:</span>
        <span class="stat-value ${getColor(homeMostLikely.percentage)}">${
    homeMostLikely.percentage
  }%</span>
      </div>
      ${
        homeUnavailablePlayers.length > 0
          ? `
      <div class="stat-item" style="margin-top: 10px; padding-top: 10px; border-top: 2px solid #ff6b6b;">
        <span class="stat-label" style="font-weight: bold; color: #d32f2f;">Maydonga tushmaydigan o'yinchilar:</span>
      </div>
      ${homeUnavailablePlayers
        .map(
          (player) => `
      <div class="stat-item" style="padding-left: 15px; color: #d32f2f;">
        <span class="stat-label">${player.name} (${player.position}):</span>
        <span class="stat-value" style="color: #d32f2f;">${player.reason}</span>
      </div>
      `
        )
        .join("")}
      `
          : ""
      }
      ${
        homeTeamBefore
          ? `
      <div class="stat-item">
        <span class="stat-label">Oldindagi jamoa bilan ochkolar farqi:</span>
        <span class="stat-value">${
          homePointsDiffBefore > 0 ? "+" : ""
        }${homePointsDiffBefore}</span>
      </div>
      `
          : ""
      }
      ${
        homeTeamAfter
          ? `
      <div class="stat-item">
        <span class="stat-label">Ortdagi jamoa bilan ochkolar farqi:</span>
        <span class="stat-value">${
          homePointsDiffAfter > 0 ? "+" : ""
        }${homePointsDiffAfter}</span>
      </div>
      `
          : ""
      }
    </div>
  `;

  // =================== Away team stats ===================
  const awayDiv = document.createElement("div");
  awayDiv.classList.add("team-mini-stats");
  awayDiv.innerHTML = `
    <div class="stats-header">
      <strong>${match.away}</strong> (Turnir jadvali: ${
    isCrossLeague
      ? awayTeam.position || "-"
      : match.awayPosition || awayTeam.position || "-"
  })${isCrossLeague ? ` (${awayLeague})` : ""}
    </div>
    <div class="stats-content">
      <div class="stat-item">
        <span class="stat-label">Jamoa ochkolar soni:</span>
        <span class="stat-value">${awayPoints || 0}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Jamoa motivatsiyasi:</span>
        <span class="stat-value ${getColor(
          awayMotivationPct
        )}">${awayMotivationPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Mehmonda g'alaba foizi:</span>
        <span class="stat-value ${getColor(
          awayAwayWinPct
        )}">${awayAwayWinPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Mehmonda durrang foizi:</span>
        <span class="stat-value ${getColor(
          awayAwayDrawPct
        )}">${awayAwayDrawPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Mehmonda mag'lubiyat foizi:</span>
        <span class="stat-value ${getColor(
          awayAwayLossPct
        )}">${awayAwayLossPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Mehmonda urgan gol foizi:</span>
        <span class="stat-value ${getColor(
          awayAwayGoalsForPct
        )}">${awayAwayGoalsForPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Mehmonda o'tkazilgan gol foizi:</span>
        <span class="stat-value ${getColor(
          awayAwayGoalsAgainstPct
        )}">${awayAwayGoalsAgainstPct}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Mehmonda winrate foizi:</span>
        <span class="stat-value ${getColor(
          awayAwayWinrate
        )}">${awayAwayWinrate}%</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Mehmonda o'rtacha gol:</span>
        <span class="stat-value">${awayAvgGoals.toFixed(2)}</span>
      </div>
      <div class="stat-item" style="margin-top: 10px; padding-top: 10px; border-top: 2px solid #ddd;">
        <span class="stat-label" style="font-weight: bold; color: #333;">Mehmonda eng ehtimoliy gol:</span>
      </div>
      <div class="stat-item" style="padding-left: 15px;">
        <span class="stat-label">${awayMostLikely.goals} gol:</span>
        <span class="stat-value ${getColor(awayMostLikely.percentage)}">${
    awayMostLikely.percentage
  }%</span>
      </div>
      ${
        awayUnavailablePlayers.length > 0
          ? `
      <div class="stat-item" style="margin-top: 10px; padding-top: 10px; border-top: 2px solid #ff6b6b;">
        <span class="stat-label" style="font-weight: bold; color: #d32f2f;">Maydonga tushmaydigan o'yinchilar:</span>
      </div>
      ${awayUnavailablePlayers
        .map(
          (player) => `
      <div class="stat-item" style="padding-left: 15px; color: #d32f2f;">
        <span class="stat-label">${player.name} (${player.position}):</span>
        <span class="stat-value" style="color: #d32f2f;">${player.reason}</span>
      </div>
      `
        )
        .join("")}
      `
          : ""
      }
      ${
        awayTeamBefore
          ? `
      <div class="stat-item">
        <span class="stat-label">Oldindagi jamoa bilan ochkolar farqi:</span>
        <span class="stat-value">${
          awayPointsDiffBefore > 0 ? "+" : ""
        }${awayPointsDiffBefore}</span>
      </div>
      `
          : ""
      }
      ${
        awayTeamAfter
          ? `
      <div class="stat-item">
        <span class="stat-label">Ortdagi jamoa bilan ochkolar farqi:</span>
        <span class="stat-value">${
          awayPointsDiffAfter > 0 ? "+" : ""
        }${awayPointsDiffAfter}</span>
      </div>
      `
          : ""
      }
    </div>
    </div>
  `;

  // =================== Points difference between teams ===================
  const diffDiv = document.createElement("div");
  diffDiv.classList.add("team-mini-stats", "points-diff");
  diffDiv.innerHTML = `
    <div class="stats-header">
      <strong>📊 Ochkolar farqi</strong>
    </div>
    <div class="stats-content">
      <div class="stat-item">
        <span class="stat-label">${match.home} va ${
    match.away
  } ochkolar farqi:</span>
        <span class="stat-value">${
          pointsDiffBetweenTeams > 0 ? "+" : ""
        }${pointsDiffBetweenTeams}</span>
      </div>
    </div>
  `;

  // Last 5 matches container - ikki jamoa yonma-yon
  const lastFiveMatchesContainer = document.createElement("div");
  lastFiveMatchesContainer.classList.add("last-five-matches-container");

  // Header qo'shish accordion uchun
  const lastFiveHeader = document.createElement("div");
  lastFiveHeader.classList.add("stats-header");
  lastFiveHeader.innerHTML = `<strong>⚽ Oxirgi 5 ta uchrashuv</strong>`;
  lastFiveMatchesContainer.appendChild(lastFiveHeader);

  // Home team last 5 matches
  const homeLastFiveDiv = document.createElement("div");
  homeLastFiveDiv.classList.add("team-last-five");

  if (homeTeam?.l5m && homeTeam.l5m.length > 0) {
    // To'plarni yaratish - eng eski o'yin 1, eng yangi 5
    const homeMatchesForBalls = homeTeam.l5m.slice(0, 5).reverse(); // Teskari tartib - eng eski birinchi
    const matchesForBalls = homeMatchesForBalls;
    let ballsHTML = '<div class="match-balls-container">';
    matchesForBalls.forEach((lastMatch, index) => {
      const isHomeInMatch = lastMatch.home === match.home;
      const teamScore = isHomeInMatch ? lastMatch.homeGol : lastMatch.awayGol;
      const opponentScore = isHomeInMatch
        ? lastMatch.awayGol
        : lastMatch.homeGol;

      let ballClass = "ball-draw"; // Sariq
      let ballIcon = "➖"; // Durrang uchun
      if (teamScore > opponentScore) {
        ballClass = "ball-win"; // Yashil
        ballIcon = "✅";
      } else if (teamScore < opponentScore) {
        ballClass = "ball-loss"; // Qizil
        ballIcon = "❌";
      }

      const matchNumber = index + 1; // 1 dan 5 gacha (1 = eng eski, 5 = eng yangi)
      ballsHTML += `<div class="match-ball ${ballClass}" title="O'yin ${matchNumber}">${ballIcon}</div>`;
    });
    ballsHTML += "</div>";

    const homeMatchesToShow = homeTeam.l5m.slice(0, 5);
    const homeMatchesCount = homeMatchesToShow.length;
    let homeLastFiveHTML = `
      <div class="stats-header">
        <strong>${match.home} - Oxirgi ${homeMatchesCount} ta uchrashuv</strong>
      </div>
      ${ballsHTML}
      <div class="last-matches-list">
    `;

    homeMatchesToShow.forEach((lastMatch, index) => {
      const isHomeInMatch = lastMatch.home === match.home;
      const opponentTeam = isHomeInMatch ? lastMatch.away : lastMatch.home;
      const teamScore = isHomeInMatch ? lastMatch.homeGol : lastMatch.awayGol;
      const opponentScore = isHomeInMatch
        ? lastMatch.awayGol
        : lastMatch.homeGol;

      // G'olib jamoa aniqlash
      const isWinner = teamScore > opponentScore;
      const isDraw = teamScore === opponentScore;

      // Natija rangi
      let resultClass = "draw";
      if (isWinner) {
        resultClass = "win";
      } else if (teamScore < opponentScore) {
        resultClass = "loss";
      }

      // Gol urganlar
      const teamScorers = isHomeInMatch
        ? lastMatch.homeGoalScorers || []
        : lastMatch.awayGoalScorers || [];
      const opponentScorers = isHomeInMatch
        ? lastMatch.awayGoalScorers || []
        : lastMatch.homeGoalScorers || [];

      // Kartochkalar
      const teamYellowCards = isHomeInMatch
        ? lastMatch.homeYellowCards || []
        : lastMatch.awayYellowCards || [];
      const teamRedCards = isHomeInMatch
        ? lastMatch.homeRedCards || []
        : lastMatch.awayRedCards || [];
      const opponentYellowCards = isHomeInMatch
        ? lastMatch.awayYellowCards || []
        : lastMatch.homeYellowCards || [];
      const opponentRedCards = isHomeInMatch
        ? lastMatch.awayRedCards || []
        : lastMatch.homeRedCards || [];

      // Jarohatlar
      const teamInjuries = isHomeInMatch
        ? lastMatch.homeInjuries || []
        : lastMatch.awayInjuries || [];
      const opponentInjuries = isHomeInMatch
        ? lastMatch.awayInjuries || []
        : lastMatch.homeInjuries || [];

      // Debug: lastMatch ma'lumotlarini tekshirish
      if (index === 0) {
        // Faqat birinchi match uchun
        console.log(
          `[DEBUG] renderMiniStats - homeMatchesToShow[${index}] for ${match.home}:`,
          {
            isHomeInMatch,
            lastMatch: {
              home: lastMatch.home,
              away: lastMatch.away,
              homeGoalScorers: lastMatch.homeGoalScorers,
              awayGoalScorers: lastMatch.awayGoalScorers,
              homeYellowCards: lastMatch.homeYellowCards,
              awayYellowCards: lastMatch.awayYellowCards,
              homeRedCards: lastMatch.homeRedCards,
              awayRedCards: lastMatch.awayRedCards,
              homeInjuries: lastMatch.homeInjuries,
              awayInjuries: lastMatch.awayInjuries,
            },
            teamScorers,
            teamYellowCards,
            teamRedCards,
            teamInjuries,
          }
        );
      }

      homeLastFiveHTML += `
        <div class="last-match-item ${resultClass}">
          ${
            lastMatch.matchDate
              ? `<div class="match-date-label">${lastMatch.matchDate}${
                  lastMatch.referee ? ` - 🏁 ${lastMatch.referee}` : ""
                }</div>`
              : ""
          }
          <div class="match-score-row">
            <span class="team-name ${isHomeInMatch ? "current-team" : ""}">${
        isHomeInMatch ? match.home : opponentTeam
      }</span>
            ${isWinner ? '<span class="winner-check">✅</span>' : ""}
            <span class="score-divider">${teamScore}</span>
            <span class="score-separator">-</span>
            <span class="score-divider">${opponentScore}</span>
            ${
              opponentScore > teamScore
                ? '<span class="winner-check">✅</span>'
                : ""
            }
            <span class="team-name ${!isHomeInMatch ? "current-team" : ""}">${
        isHomeInMatch ? opponentTeam : match.home
      }</span>
          </div>
          <div class="match-details">
            <div class="goal-scorers-row">
              <div class="team-scorers">
                ${
                  teamScorers && teamScorers.length > 0
                    ? '<span class="scorers-label">⚽</span>'
                    : ""
                }
                <span class="scorers-list" style="font-size: 11px; color: #666;">
                  ${formatGoalScorers(teamScorers)}
                </span>
              </div>
              <div class="team-scorers">
                ${
                  opponentScorers && opponentScorers.length > 0
                    ? '<span class="scorers-label">⚽</span>'
                    : ""
                }
                <span class="scorers-list" style="font-size: 11px; color: #666;">
                  ${formatGoalScorers(opponentScorers)}
                </span>
              </div>
            </div>
            <div class="cards-row">
              <div class="team-cards">
                ${
                  teamYellowCards.length > 0
                    ? teamYellowCards
                        .map(
                          (c) => `
                  <span class="card-item yellow-card">
                    <span class="card-icon">🟨</span>
                    <span class="card-player-name">${c.playerName || c}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
                ${
                  teamRedCards.length > 0
                    ? teamRedCards
                        .map(
                          (c) => `
                  <span class="card-item red-card">
                    <span class="card-icon">🟥</span>
                    <span class="card-player-name">${c.playerName || c}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
                ${
                  teamInjuries.length > 0
                    ? teamInjuries
                        .map(
                          (i) => `
                  <span class="card-item injury-card">
                    <span class="card-icon">🏥</span>
                    <span class="card-player-name">${i.playerName || i}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
              </div>
              <div class="team-cards">
                ${
                  opponentYellowCards.length > 0
                    ? opponentYellowCards
                        .map(
                          (c) => `
                  <span class="card-item yellow-card">
                    <span class="card-icon">🟨</span>
                    <span class="card-player-name">${c.playerName || c}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
                ${
                  opponentRedCards.length > 0
                    ? opponentRedCards
                        .map(
                          (c) => `
                  <span class="card-item red-card">
                    <span class="card-icon">🟥</span>
                    <span class="card-player-name">${c.playerName || c}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
                ${
                  opponentInjuries.length > 0
                    ? opponentInjuries
                        .map(
                          (i) => `
                  <span class="card-item injury-card">
                    <span class="card-icon">🏥</span>
                    <span class="card-player-name">${i.playerName || i}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
              </div>
            </div>
          </div>
        </div>
      `;
    });

    homeLastFiveHTML += `</div>`;
    homeLastFiveDiv.innerHTML = homeLastFiveHTML;
  } else {
    homeLastFiveDiv.innerHTML = `
      <div class="stats-header">
        <strong>${match.home} - Oxirgi 5 ta uchrashuv</strong>
      </div>
      <div class="last-matches-list">
        <div class="no-matches">Hozircha uchrashuvlar yo'q</div>
      </div>
    `;
  }

  // Away team last 5 matches
  const awayLastFiveDiv = document.createElement("div");
  awayLastFiveDiv.classList.add("team-last-five");

  if (awayTeam?.l5m && awayTeam.l5m.length > 0) {
    // To'plarni yaratish - eng eski o'yin 1, eng yangi 5
    const awayMatchesForBalls = awayTeam.l5m.slice(0, 5).reverse(); // Teskari tartib - eng eski birinchi
    const matchesForBalls = awayMatchesForBalls;
    let ballsHTML = '<div class="match-balls-container">';
    matchesForBalls.forEach((lastMatch, index) => {
      const isHomeInMatch = lastMatch.home === match.away;
      const teamScore = isHomeInMatch ? lastMatch.homeGol : lastMatch.awayGol;
      const opponentScore = isHomeInMatch
        ? lastMatch.awayGol
        : lastMatch.homeGol;

      let ballClass = "ball-draw"; // Sariq
      let ballIcon = "➖"; // Durrang uchun
      if (teamScore > opponentScore) {
        ballClass = "ball-win"; // Yashil
        ballIcon = "✅";
      } else if (teamScore < opponentScore) {
        ballClass = "ball-loss"; // Qizil
        ballIcon = "❌";
      }

      const matchNumber = index + 1; // 1 dan 5 gacha (1 = eng eski, 5 = eng yangi)
      ballsHTML += `<div class="match-ball ${ballClass}" title="O'yin ${matchNumber}">${ballIcon}</div>`;
    });
    ballsHTML += "</div>";

    const awayMatchesToShow = awayTeam.l5m.slice(0, 5);
    const awayMatchesCount = awayMatchesToShow.length;
    let awayLastFiveHTML = `
      <div class="stats-header">
        <strong>${match.away} - Oxirgi ${awayMatchesCount} ta uchrashuv</strong>
      </div>
      ${ballsHTML}
      <div class="last-matches-list">
    `;

    awayMatchesToShow.forEach((lastMatch, index) => {
      // Asl match formatini saqlab qolish: uy jamoa birinchi, mehmon jamoa ikkinchi
      const homeTeamInMatch = lastMatch.home;
      const awayTeamInMatch = lastMatch.away;
      const homeScore = lastMatch.homeGol;
      const awayScore = lastMatch.awayGol;

      // Mehmon jamoa (match.away) o'yinda uy yoki mehmon ekanligini aniqlash
      const isAwayTeamHomeInMatch = homeTeamInMatch === match.away;
      const isAwayTeamAwayInMatch = awayTeamInMatch === match.away;

      // Mehmon jamoa uchun natija aniqlash
      const awayTeamScore = isAwayTeamHomeInMatch ? homeScore : awayScore;
      const opponentScore = isAwayTeamHomeInMatch ? awayScore : homeScore;
      const isWinner = awayTeamScore > opponentScore;
      const isDraw = awayTeamScore === opponentScore;

      // Natija rangi (mehmon jamoa nuqtai nazaridan)
      let resultClass = "draw";
      if (isWinner) {
        resultClass = "win";
      } else if (awayTeamScore < opponentScore) {
        resultClass = "loss";
      }

      // Gol urganlar (asl match formatida: uy birinchi, mehmon ikkinchi)
      const homeScorers = lastMatch.homeGoalScorers || [];
      const awayScorers = lastMatch.awayGoalScorers || [];

      // Kartochkalar (asl match formatida: uy birinchi, mehmon ikkinchi)
      const homeYellowCards = lastMatch.homeYellowCards || [];
      const homeRedCards = lastMatch.homeRedCards || [];
      const awayYellowCards = lastMatch.awayYellowCards || [];
      const awayRedCards = lastMatch.awayRedCards || [];

      // Jarohatlar (asl match formatida: uy birinchi, mehmon ikkinchi)
      const homeInjuries = lastMatch.homeInjuries || [];
      const awayInjuries = lastMatch.awayInjuries || [];

      awayLastFiveHTML += `
        <div class="last-match-item ${resultClass}">
          ${
            lastMatch.matchDate
              ? `<div class="match-date-label">${lastMatch.matchDate}${
                  lastMatch.referee ? ` - 🏁 ${lastMatch.referee}` : ""
                }</div>`
              : ""
          }
          <div class="match-score-row">
            <span class="team-name ${
              isAwayTeamHomeInMatch ? "current-team" : ""
            }">${homeTeamInMatch}</span>
            ${
              isAwayTeamHomeInMatch && isWinner
                ? '<span class="winner-check">✅</span>'
                : ""
            }
            ${
              !isAwayTeamHomeInMatch && homeScore > awayScore
                ? '<span class="winner-check">✅</span>'
                : ""
            }
            <span class="score-divider">${homeScore}</span>
            <span class="score-separator">-</span>
            <span class="score-divider">${awayScore}</span>
            ${
              isAwayTeamHomeInMatch && !isWinner && !isDraw
                ? '<span class="winner-check">✅</span>'
                : ""
            }
            ${
              !isAwayTeamHomeInMatch && awayScore > homeScore
                ? '<span class="winner-check">✅</span>'
                : ""
            }
            <span class="team-name ${
              isAwayTeamAwayInMatch ? "current-team" : ""
            }">${awayTeamInMatch}</span>
          </div>
          <div class="match-details">
            <div class="goal-scorers-row">
              <div class="team-scorers">
                ${
                  homeScorers && homeScorers.length > 0
                    ? '<span class="scorers-label">⚽</span>'
                    : ""
                }
                <span class="scorers-list" style="font-size: 11px; color: #666;">
                  ${formatGoalScorers(homeScorers)}
                </span>
              </div>
              <div class="team-scorers">
                ${
                  awayScorers && awayScorers.length > 0
                    ? '<span class="scorers-label">⚽</span>'
                    : ""
                }
                <span class="scorers-list" style="font-size: 11px; color: #666;">
                  ${formatGoalScorers(awayScorers)}
                </span>
              </div>
            </div>
            <div class="cards-row">
              <div class="team-cards">
                ${
                  homeYellowCards.length > 0
                    ? homeYellowCards
                        .map(
                          (c) => `
                  <span class="card-item yellow-card">
                    <span class="card-icon">🟨</span>
                    <span class="card-player-name">${c.playerName || c}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
                ${
                  homeRedCards.length > 0
                    ? homeRedCards
                        .map(
                          (c) => `
                  <span class="card-item red-card">
                    <span class="card-icon">🟥</span>
                    <span class="card-player-name">${c.playerName || c}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
                ${
                  homeInjuries.length > 0
                    ? homeInjuries
                        .map(
                          (i) => `
                  <span class="card-item injury-card">
                    <span class="card-icon">🏥</span>
                    <span class="card-player-name">${i.playerName || i}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
              </div>
              <div class="team-cards">
                ${
                  awayYellowCards.length > 0
                    ? awayYellowCards
                        .map(
                          (c) => `
                  <span class="card-item yellow-card">
                    <span class="card-icon">🟨</span>
                    <span class="card-player-name">${c.playerName || c}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
                ${
                  awayRedCards.length > 0
                    ? awayRedCards
                        .map(
                          (c) => `
                  <span class="card-item red-card">
                    <span class="card-icon">🟥</span>
                    <span class="card-player-name">${c.playerName || c}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
                ${
                  awayInjuries.length > 0
                    ? awayInjuries
                        .map(
                          (i) => `
                  <span class="card-item injury-card">
                    <span class="card-icon">🏥</span>
                    <span class="card-player-name">${i.playerName || i}</span>
                  </span>
                `
                        )
                        .join("")
                    : ""
                }
              </div>
            </div>
          </div>
        </div>
      `;
    });

    awayLastFiveHTML += `</div>`;
    awayLastFiveDiv.innerHTML = awayLastFiveHTML;
  } else {
    awayLastFiveDiv.innerHTML = `
      <div class="stats-header">
        <strong>${match.away} - Oxirgi 5 ta uchrashuv</strong>
      </div>
      <div class="last-matches-list">
        <div class="no-matches">Hozircha uchrashuvlar yo'q</div>
      </div>
    `;
  }

  lastFiveMatchesContainer.appendChild(homeLastFiveDiv);
  lastFiveMatchesContainer.appendChild(awayLastFiveDiv);

  // Head-to-head uchrashuvlarni topish
  const headToHeadMatches = [];
  if (homeTeam?.l5m && awayTeam?.l5m) {
    // Ikkala jamoaning l5m massivlarini birlashtirish
    const allMatches = [...homeTeam.l5m, ...awayTeam.l5m];

    // Bir-biriga qarshi o'yinlarni topish
    const h2hMatches = allMatches.filter((m) => {
      return (
        (m.home === match.home && m.away === match.away) ||
        (m.home === match.away && m.away === match.home)
      );
    });

    // Duplikatlarni olib tashlash (bir xil matchDay bo'yicha)
    const uniqueMatches = [];
    const seenMatchDays = new Set();
    h2hMatches.forEach((m) => {
      if (!seenMatchDays.has(m.matchDay)) {
        seenMatchDays.add(m.matchDay);
        uniqueMatches.push(m);
      }
    });

    // MatchDay bo'yicha teskari tartiblash (eng yangisi birinchi)
    uniqueMatches.sort((a, b) => (b.matchDay || 0) - (a.matchDay || 0));
    headToHeadMatches.push(...uniqueMatches.slice(0, 5)); // Faqat 5 ta eng yangi
  }

  // Head-to-head div yaratish
  const h2hDiv = document.createElement("div");
  h2hDiv.classList.add("team-mini-stats", "head-to-head");
  if (headToHeadMatches.length > 0) {
    let h2hHTML = `
      <div class="stats-header">
        <strong>⚔️ Head-to-Head (${headToHeadMatches.length} ta uchrashuv)</strong>
      </div>
      <div class="h2h-matches-list">
    `;

    headToHeadMatches.forEach((h2hMatch) => {
      const homeTeamName = h2hMatch.home;
      const awayTeamName = h2hMatch.away;
      const homeScore = h2hMatch.homeGol || 0;
      const awayScore = h2hMatch.awayGol || 0;
      const matchDate = h2hMatch.matchDate || "-";
      const matchDay = h2hMatch.matchDay || "-";

      // Qaysi jamoa g'olib bo'lganini aniqlash
      let winnerClass = "";
      if (homeScore > awayScore) {
        winnerClass = "home-win";
      } else if (awayScore > homeScore) {
        winnerClass = "away-win";
      } else {
        winnerClass = "draw";
      }

      h2hHTML += `
        <div class="h2h-match-item ${winnerClass}">
          <div class="h2h-match-info">
            <span class="h2h-match-day">MD${matchDay}</span>
            <span class="h2h-match-date">${matchDate}</span>
          </div>
          <div class="h2h-match-score">
            <span class="h2h-team-name ${
              homeScore > awayScore ? "winner" : ""
            }">${homeTeamName === match.home ? match.home : homeTeamName}</span>
            <span class="h2h-score">${homeScore}</span>
            <span class="h2h-separator">-</span>
            <span class="h2h-score">${awayScore}</span>
            <span class="h2h-team-name ${
              awayScore > homeScore ? "winner" : ""
            }">${awayTeamName === match.away ? match.away : awayTeamName}</span>
          </div>
        </div>
      `;
    });

    h2hHTML += `</div>`;
    h2hDiv.innerHTML = h2hHTML;
  } else {
    h2hDiv.innerHTML = `
      <div class="stats-header">
        <strong>⚔️ Head-to-Head</strong>
      </div>
      <div class="h2h-matches-list">
        <div class="no-matches">Hozircha uchrashuvlar yo'q</div>
      </div>
    `;
  }

  statsContainer.appendChild(homeDiv);
  statsContainer.appendChild(awayDiv);
  statsContainer.appendChild(diffDiv);
  statsContainer.appendChild(lastFiveMatchesContainer);
  statsContainer.appendChild(h2hDiv);

  // Accordion funksiyasini chaqirish
  initStatsAccordion(statsContainer);

  // Eng ehtimoliy golni match itemdagi selectlarga qo'yish
  // FAQAT agar foydalanuvchi hali gol kiritmagan bo'lsa (0-0)
  const matchItem = statsContainer.closest(".match-item");
  if (matchItem) {
    const homeGoalsSelect = matchItem.querySelector(".homeGoalsSelect");
    const awayGoalsSelect = matchItem.querySelector(".awayGoalsSelect");

    // Joriy qiymatlarni olish
    const currentHomeGoals = homeGoalsSelect
      ? parseInt(homeGoalsSelect.value) || 0
      : 0;
    const currentAwayGoals = awayGoalsSelect
      ? parseInt(awayGoalsSelect.value) || 0
      : 0;

    // Faqat agar hozirgi qiymat 0-0 bo'lsa yoki match objectda saqlangan qiymat yo'q bo'lsa yangilash
    // Agar foydalanuvchi allaqachon gol kiritgan bo'lsa, uni saqlab qolish
    if (
      homeGoalsSelect &&
      homeMostLikely &&
      currentHomeGoals === 0 &&
      currentAwayGoals === 0
    ) {
      homeGoalsSelect.value = homeMostLikely.goals;
      // Change event ni trigger qilish
      const changeEvent = new Event("change", { bubbles: true });
      homeGoalsSelect.dispatchEvent(changeEvent);
    }

    if (
      awayGoalsSelect &&
      awayMostLikely &&
      currentHomeGoals === 0 &&
      currentAwayGoals === 0
    ) {
      awayGoalsSelect.value = awayMostLikely.goals;
      // Change event ni trigger qilish
      const changeEvent = new Event("change", { bubbles: true });
      awayGoalsSelect.dispatchEvent(changeEvent);
    }
  }
}

// ================= STATS ACCORDION =================
function initStatsAccordion(statsContainer) {
  // Barcha stats sectionlarni accordion qilish
  const sections = statsContainer.querySelectorAll(
    ".team-mini-stats, .points-diff, .last-five-matches-container, .head-to-head"
  );

  sections.forEach((section, index) => {
    const header = section.querySelector(".stats-header");
    if (!header) return;

    const sectionId = `stats-section-${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)}-${index}`;

    // Header ni accordion header ga o'zgartirish
    header.classList.add("stats-accordion-header");
    header.setAttribute("data-section-id", sectionId);
    header.style.cursor = "pointer";

    const originalHTML = header.innerHTML;
    header.innerHTML = `
      <span class="accordion-title">${originalHTML}</span>
      <span class="accordion-icon">▼</span>
    `;

    // Content div yaratish yoki topish
    let existingContent;

    // last-five-matches-container uchun maxsus tekshirish
    if (section.classList.contains("last-five-matches-container")) {
      // Barcha child elementlarni olish (headerdan tashqari)
      const children = Array.from(section.children).filter(
        (child) =>
          !child.classList.contains("stats-header") &&
          !child.classList.contains("stats-accordion-header") &&
          !child.classList.contains("stats-accordion-content")
      );

      if (children.length > 0) {
        // Wrapper div yaratish
        existingContent = document.createElement("div");
        existingContent.classList.add("team-last-five-wrapper");
        children.forEach((child) => {
          existingContent.appendChild(child);
        });
        section.appendChild(existingContent);
      }
    } else {
      existingContent = section.querySelector(
        ".stats-content, .last-matches-list, .h2h-matches-list, .team-last-five-wrapper"
      );
    }
    const contentWrapper = document.createElement("div");
    contentWrapper.classList.add("stats-accordion-content");
    contentWrapper.id = sectionId;

    if (existingContent) {
      // Mavjud contentni wrapper ichiga ko'chirish
      const parent = existingContent.parentNode;
      parent.insertBefore(contentWrapper, existingContent);
      contentWrapper.appendChild(existingContent);
    } else {
      // Agar content yo'q bo'lsa, sectionning qolgan qismini ko'chirish
      Array.from(section.children).forEach((child) => {
        if (
          child !== header &&
          !child.classList.contains("stats-accordion-content")
        ) {
          contentWrapper.appendChild(child);
        }
      });
      section.appendChild(contentWrapper);
    }

    // Boshlang'ich holat - yopiq
    contentWrapper.style.display = "none";
    section.classList.add("stats-accordion-section", "stats-collapsed");

    // Click event
    header.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleStatsAccordion(sectionId, header, section);
    });
  });
}

function toggleStatsAccordion(sectionId, header, section) {
  const content = document.getElementById(sectionId);
  if (!content) return;

  const icon = header.querySelector(".accordion-icon");
  const isCollapsed = section.classList.contains("stats-collapsed");

  if (isCollapsed) {
    // Ochish
    content.style.display = "block";
    section.classList.remove("stats-collapsed");
    section.classList.add("stats-expanded");
    if (icon) icon.textContent = "▲";
  } else {
    // Yopish
    content.style.display = "none";
    section.classList.remove("stats-expanded");
    section.classList.add("stats-collapsed");
    if (icon) icon.textContent = "▼";
  }
}

// ================= GENERATE COUPONS =================
// "Kupon yaratish" tugmasi boshlanganda kupon yaratish
// Interaktiv express yaratish uchun global o'zgaruvchilar
let isGenerating = false;
let stopGeneration = false;
let currentCouponState = null; // Joriy express state
let validScoresGlobal = null; // validScores global saqlash
let currentIndicesGlobal = null; // currentIndices global saqlash
let pairsGlobal = null; // pairs global saqlash
let pairIndexGlobal = 0; // pairIndex global
let seenGlobal = null; // seen Set global
let couponCounter = 0; // Expresslar soni

document.getElementById("generateCouponBtn").addEventListener("click", () => {
  generateCouponsInteractive(); // Interaktiv express yaratish
});

// Stop tugmasi event listener
document.getElementById("stopCouponBtn")?.addEventListener("click", () => {
  stopGeneration = true;
  isGenerating = false;
  const stopBtn = document.getElementById("stopCouponBtn");
  const generateBtn = document.getElementById("generateCouponBtn");
  if (stopBtn) stopBtn.style.display = "none";
  if (generateBtn) {
    generateBtn.disabled = false;
    generateBtn.style.opacity = "1";
    generateBtn.style.cursor = "pointer";
  }
});

// IshodShots checkbox va modal event listeners
function initializeIshodShotsModal() {
  const exactScoreCheckbox = document.getElementById("exactScoreCheckbox");
  const ishodShotsCheckbox = document.getElementById("ishodShotsCheckbox");

  // Exact Score checkbox event listener
  if (exactScoreCheckbox) {
    exactScoreCheckbox.addEventListener("change", (e) => {
      if (e.target.checked) {
        // Exact Score checked bo'lsa, IshodShots unchecked qilish
        if (ishodShotsCheckbox) {
          ishodShotsCheckbox.checked = false;
          selectedOutcomes = {};
        }
        // Modal ochish
        openExactScoreModal();
      } else {
        // Checkbox unchecked bo'lsa, tanlangan exact scores'larni tozalash
        selectedExactScores = {};
      }
    });
  }

  // IshodShots checkbox event listener
  if (ishodShotsCheckbox) {
    ishodShotsCheckbox.addEventListener("change", (e) => {
      if (e.target.checked) {
        // IshodShots checked bo'lsa, Exact Score unchecked qilish
        if (exactScoreCheckbox) {
          exactScoreCheckbox.checked = false;
        }
        // Modal ochish
        openIshodShotsModal();
      } else {
        // Checkbox unchecked bo'lsa, tanlangan outcomes'larni tozalash
        selectedOutcomes = {};
      }
    });
  }

  // Modal yopish event listeners
  const closeIshodShotsModal = document.getElementById("closeIshodShotsModal");
  const cancelIshodShotsBtn = document.getElementById("cancelIshodShotsBtn");
  const saveIshodShotsBtn = document.getElementById("saveIshodShotsBtn");

  if (closeIshodShotsModal) {
    closeIshodShotsModal.addEventListener("click", () => {
      closeIshodShotsModalFunc();
    });
  }

  if (cancelIshodShotsBtn) {
    cancelIshodShotsBtn.addEventListener("click", () => {
      closeIshodShotsModalFunc();
      // Checkbox ni unchecked qilish
      if (ishodShotsCheckbox) {
        ishodShotsCheckbox.checked = false;
      }
    });
  }

  if (saveIshodShotsBtn) {
    saveIshodShotsBtn.addEventListener("click", () => {
      saveSelectedOutcomes();
    });
  }

  // Modal tashqarisiga bosilganda yopish
  const ishodShotsModal = document.getElementById("ishodShotsModal");
  if (ishodShotsModal) {
    ishodShotsModal.addEventListener("click", (e) => {
      if (e.target === ishodShotsModal) {
        closeIshodShotsModalFunc();
      }
    });
  }

  // Exact Score Modal event listeners
  const closeExactScoreModal = document.getElementById("closeExactScoreModal");
  const cancelExactScoreBtn = document.getElementById("cancelExactScoreBtn");
  const saveExactScoreBtn = document.getElementById("saveExactScoreBtn");

  if (closeExactScoreModal) {
    closeExactScoreModal.addEventListener("click", () => {
      closeExactScoreModalFunc();
    });
  }

  if (cancelExactScoreBtn) {
    cancelExactScoreBtn.addEventListener("click", () => {
      closeExactScoreModalFunc();
      // Checkbox ni unchecked qilish
      if (exactScoreCheckbox) {
        exactScoreCheckbox.checked = false;
      }
    });
  }

  if (saveExactScoreBtn) {
    saveExactScoreBtn.addEventListener("click", () => {
      saveSelectedExactScores();
    });
  }

  // Exact Score Modal tashqarisiga bosilganda yopish
  const exactScoreModal = document.getElementById("exactScoreModal");
  if (exactScoreModal) {
    exactScoreModal.addEventListener("click", (e) => {
      if (e.target === exactScoreModal) {
        closeExactScoreModalFunc();
      }
    });
  }
}

// Initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeIshodShotsModal);
} else {
  initializeIshodShotsModal();
}

// ================= GENERATE COUPONS =================
async function generateCoupons() {
  if (matches.length === 0) {
    console.log("matchlar tozalandi");
    return;
  }

  const container = document.getElementById("couponsContainer");
  const generateBtn = document.getElementById("generateCouponBtn");

  // Loading effect boshlash
  const loadingDiv = createLoadingOverlay();
  document.body.appendChild(loadingDiv);

  // Tugmani disable qilish
  if (generateBtn) {
    generateBtn.disabled = true;
    generateBtn.style.opacity = "0.6";
    generateBtn.style.cursor = "not-allowed";
  }

  try {
    // Container ni tozalash
    container.innerHTML = "";

    const loadingText = loadingDiv.querySelector(".loading-text");
    const loadingBar = document.getElementById("loadingBar");

    // Progress ko'rsatish
    if (loadingText) {
      loadingText.textContent = "Kuponlar generatsiya qilinmoqda... 0%";
    }
    if (loadingBar) {
      loadingBar.style.width = "0%";
    }

    // Asenkron tarzda kombinatsiyalarni yaratish (UI block qilmaslik uchun)
    await new Promise((resolve) => setTimeout(resolve, 10));

    // Check UI state
    const exactScoreChecked =
      document.getElementById("exactScoreCheckbox")?.checked ?? true;
    const ishodShotsChecked =
      document.getElementById("ishodShotsCheckbox")?.checked ?? false;

    // Sequential generation flag for exact scores only (when ishodShots is not checked)
    const useSequentialGeneration = exactScoreChecked && !ishodShotsChecked;

    let allScores;
    let allPools;

    // Store pools globally for rendering
    window.matchPools = null;

    if (ishodShotsChecked) {
      // Generate pools for express betting
      allPools = matches.map((m) => generateMatchPools(m));
      window.matchPools = allPools; // Store globally for rendering

      // Convert pools to score-like format for compatibility
      allScores = allPools.map((pool, index) => {
        // Exact Score checked bo'lsa va tanlangan exact scores bo'lsa, ularni ishlatish
        if (exactScoreChecked && pool.ExactScores.length > 0) {
          // Use exact scores if available (tanlangan yoki avtomatik generatsiya qilingan)
          return pool.ExactScores.map((score) => {
            const [home, away] = score.split(":");
            return {
              home: parseInt(home),
              away: parseInt(away),
              probability: 1,
              isPool: false,
            };
          });
        } else {
          // Use pools - create pool outcomes
          // Determine which team is stronger for this match
          const matchData = matches[index];
          const matchStats = calculateMatchStatistics(matchData);
          const homeIsStronger =
            matchStats &&
            (matchStats.homeAvgGoals || 0) > (matchStats.awayAvgGoals || 0);

          const poolOutcomes = [];

          // Add stronger team's pool first
          if (homeIsStronger) {
            // Home pool first (stronger team)
            pool.HomePool.forEach((outcome) => {
              poolOutcomes.push({
                outcome,
                probability: 0.5,
                isPool: true,
                poolType: "home",
                matchIndex: index,
              });
            });
            // Away pool second
            pool.AwayPool.forEach((outcome) => {
              poolOutcomes.push({
                outcome,
                probability: 0.5,
                isPool: true,
                poolType: "away",
                matchIndex: index,
              });
            });
          } else {
            // Away pool first (stronger team)
            pool.AwayPool.forEach((outcome) => {
              poolOutcomes.push({
                outcome,
                probability: 0.5,
                isPool: true,
                poolType: "away",
                matchIndex: index,
              });
            });
            // Home pool second
            pool.HomePool.forEach((outcome) => {
              poolOutcomes.push({
                outcome,
                probability: 0.5,
                isPool: true,
                poolType: "home",
                matchIndex: index,
              });
            });
          }

          return poolOutcomes;
        }
      });
    } else {
      // Use exact scores only - tanlangan exact scores'lardan foydalanish
      allScores = matches.map((m) => {
        const matchKey = `${m.home}-${m.away}`;
        const savedScores = selectedExactScores[matchKey];

        if (savedScores && savedScores.length > 0) {
          // Tanlangan exact scores'lardan foydalanish - tasodifiy tartiblash
          const shuffledScores = [...savedScores];
          // Fisher-Yates shuffle algoritmi
          for (let i = shuffledScores.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledScores[i], shuffledScores[j]] = [
              shuffledScores[j],
              shuffledScores[i],
            ];
          }
          return shuffledScores.map((score) => {
            const [home, away] = score.split(":");
            return {
              home: parseInt(home),
              away: parseInt(away),
              probability: 1,
              weight: 1,
            };
          });
        } else {
          // Agar tanlangan exact scores bo'lmasa, avtomatik generatsiya
          return generateAllPossibleScores(m);
        }
      });
    }

    // Filter out empty arrays
    const validScores = allScores.filter((scores) => scores.length > 0);
    if (validScores.length === 0) {
      showErrorMessage(
        "⚠️ Hech qanday hisoblar yaratib bo'lmadi. Iltimos, statistikani tekshiring."
      );
      return;
    }

    // Kombinatsiyalar sonini hisoblash (cartesian qilmasdan)
    const totalCombinations = validScores.reduce(
      (acc, scores) => acc * scores.length,
      1
    );

    // Maksimal chegara - 500 ta
    const MAX_COUPONS = 500;
    let actualTotal;
    let showWarning = false;
    let useLastCoupons = false; // Oxirgi 500 tasini ishlatish kerakligi

    // Kombinatsiyalar soniga qarab actualTotal ni aniqlash
    if (totalCombinations <= MAX_COUPONS) {
      // Agar kombinatsiyalar 500 tadan kam yoki teng bo'lsa, barchasini render qilish
      actualTotal = totalCombinations;
    } else {
      // Agar kombinatsiyalar 500 tadan ko'p bo'lsa, 500 taga cheklash
      actualTotal = MAX_COUPONS;
      showWarning = true;
      useLastCoupons = true; // Oxirgi 500 tasini ishlatish
    }

    // Format number for display
    const formatNumber = (num) => {
      if (num >= 1000000) {
        return (num / 1000000).toFixed(2) + " million";
      } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + " ming";
      }
      return num.toString();
    };

    if (loadingText) {
      if (showWarning) {
        loadingText.textContent = `⚠️ ${formatNumber(
          totalCombinations
        )} ta kombinatsiya mavjud. Maksimal ${MAX_COUPONS} ta render qilinmoqda...`;
      } else {
        loadingText.textContent = `${formatNumber(
          totalCombinations
        )} ta kombinatsiya topildi. Barcha ${actualTotal} tasi render qilinmoqda... 20%`;
      }
    }
    if (loadingBar) {
      loadingBar.style.width = "20%";
    }
    await new Promise((resolve) => setTimeout(resolve, 10));

    // Kombinatsiyalarni yaratish
    // Agar kombinatsiyalar juda ko'p bo'lsa, optimallashtirilgan usul ishlatish
    const SAFE_LIMIT = 500000; // 500 ming - xavfsiz limit (qotib qolmaslik uchun)

    let allCoupons;

    if (totalCombinations > SAFE_LIMIT) {
      // Juda ko'p kombinatsiya bo'lsa - optimallashtirilgan lazy generation
      if (loadingText) {
        loadingText.textContent = `⚡ Optimallashtirilgan usul: ${formatNumber(
          totalCombinations
        )} ta kombinatsiyadan ${actualTotal} tasi yaratilmoqda...`;
      }
      if (loadingBar) {
        loadingBar.style.width = "30%";
      }
      await new Promise((resolve) => setTimeout(resolve, 10));

      // Optimallashtirilgan: Faqat kerakli miqdorini yaratish (qotib qolmaslik uchun)
      // Agar oxirgi 500 tasini ishlatish kerak bo'lsa, ko'proq kombinatsiyalarni yaratish
      if (useLastCoupons) {
        // Oxirgi 500 tasini olish uchun, barcha kombinatsiyalarni yaratish
        // Total coupon 100 mingtani qamrab olish uchun limit
        const MAX_GENERATE_COUNT = 100000; // Maksimal 100 ming ta yaratish
        if (totalCombinations <= MAX_GENERATE_COUNT) {
          // Agar kombinatsiyalar 100 mingtadan kam bo'lsa, to'liq cartesian product
          allCoupons = useSequentialGeneration
            ? generateCouponsSequential(
                validScores,
                Math.min(totalCombinations, MAX_GENERATE_COUNT)
              )
            : cartesian(validScores);
        } else {
          // Agar kombinatsiyalar juda ko'p bo'lsa, faqat oxirgi 100 mingtasini yaratish
          // Oxirgi 100 mingtasini olish uchun, barcha kombinatsiyalarni yaratish kerak emas
          // Faqat oxirgi 100 mingtasini yaratish uchun lazy generation ishlatish
          allCoupons = useSequentialGeneration
            ? generateCouponsSequential(validScores, MAX_GENERATE_COUNT)
            : generateCouponsLazy(validScores, MAX_GENERATE_COUNT);
          // Oxirgi 100 mingtasini olish (agar yaratilgan bo'lsa)
          if (allCoupons.length > MAX_GENERATE_COUNT) {
            allCoupons = allCoupons.slice(-MAX_GENERATE_COUNT);
          }
        }
      } else {
        // Ehtimollik bo'yicha tartiblash uchun birinchi ko'proq kombinatsiyalarni yaratish
        const GENERATE_COUNT = Math.min(actualTotal * 3, 5000); // 3 barobar yoki maksimal 5000 ta
        allCoupons = useSequentialGeneration
          ? generateCouponsSequential(validScores, GENERATE_COUNT)
          : generateCouponsLazy(validScores, GENERATE_COUNT);
      }

      // Har bir kombinatsiya uchun umumiy ehtimollikni hisoblash (OPTIMALLASHTIRILGAN)
      allCoupons = allCoupons.map((coupon) => {
        const totalProbability = coupon.reduce(
          (product, score) => product * (score.probability || 1),
          1
        );
        // Weight qo'shish (logarifmik shkala bilan)
        const baseWeight = Math.max(1, Math.round(totalProbability * 10000));
        const logWeight = Math.max(
          1,
          Math.round(Math.log(totalProbability * 1000 + 1) * 100)
        );
        const finalWeight = Math.max(
          1,
          Math.round(baseWeight * 0.7 + logWeight * 0.3)
        );
        return {
          coupon,
          probability: totalProbability,
          weight: finalWeight, // Weight qo'shildi
        };
      });

      // Ehtimollik bo'yicha tartiblash
      allCoupons.sort((a, b) => b.probability - a.probability);

      // Eng yuqori ehtimollikdagi 100 tasini birinchi tanlash
      const TOP_COUNT = 100;
      const topCoupons = allCoupons.slice(
        0,
        Math.min(TOP_COUNT, allCoupons.length)
      );

      // Qolgan kombinatsiyalardan ehtimollik bo'yicha weighted selection
      const remainingCoupons = allCoupons.slice(TOP_COUNT);
      const remainingCount = actualTotal - topCoupons.length;

      if (remainingCount > 0 && remainingCoupons.length > 0) {
        const selectedRemaining = [];
        // OPTIMALLASHTIRILGAN: Dinamik maxAttempts
        const baseMaxAttempts = remainingCount * 20; // 10 dan 20 ga oshirildi
        const dynamicMultiplier = Math.max(
          1,
          Math.min(3, validScores.length / 5)
        );
        const maxAttempts = Math.round(baseMaxAttempts * dynamicMultiplier);
        let attempts = 0;
        const seen = new Set();

        while (
          selectedRemaining.length < remainingCount &&
          attempts < maxAttempts
        ) {
          const selected = weightedRandomSelect(remainingCoupons);
          if (selected) {
            const key = selected.coupon
              .map((s) => `${s.home}-${s.away}`)
              .join(",");
            if (!seen.has(key)) {
              seen.add(key);
              selectedRemaining.push(selected);
            }
          }
          attempts++;
        }

        if (selectedRemaining.length < remainingCount) {
          const needed = remainingCount - selectedRemaining.length;
          const additional = remainingCoupons
            .filter((c) => {
              const key = c.coupon.map((s) => `${s.home}-${s.away}`).join(",");
              return !seen.has(key);
            })
            .slice(0, needed);
          selectedRemaining.push(...additional);
        }

        allCoupons = [...topCoupons, ...selectedRemaining];
      } else {
        allCoupons = allCoupons.slice(0, actualTotal);
      }

      // Agar oxirgi 500 tasini ishlatish kerak bo'lsa, oxirgi 500 tasini olish
      // Avval kuponlarni qayta olish (coupon property)
      allCoupons = allCoupons.map((item) => item.coupon || item);

      if (useLastCoupons && allCoupons.length > actualTotal) {
        // Oxirgi 500 tasini olish
        allCoupons = allCoupons.slice(-actualTotal);
      } else if (allCoupons.length > actualTotal) {
        // Agar oxirgi 500 tasini ishlatish kerak bo'lmasa, birinchi 500 tasini olish
        allCoupons = allCoupons.slice(0, actualTotal);
      }
    } else {
      // Oddiy holat - barcha kombinatsiyalarni yaratish
      // Agar kombinatsiyalar ko'p bo'lsa, lazy generation ishlatish
      if (totalCombinations > 1000) {
        // Ko'p kombinatsiya bo'lsa, lazy generation ishlatish
        if (loadingText) {
          loadingText.textContent = `Kombinatsiyalar yaratilmoqda... (${formatNumber(
            totalCombinations
          )} ta)`;
        }
        if (loadingBar) {
          loadingBar.style.width = "30%";
        }
        await new Promise((resolve) => setTimeout(resolve, 10));

        // Agar oxirgi 500 tasini ishlatish kerak bo'lsa, barcha kombinatsiyalarni yaratish
        if (useLastCoupons) {
          // Barcha kombinatsiyalarni yaratish - oxirgi 500 tasini olish uchun
          // Cartesian product ishlatish - barcha kombinatsiyalarni yaratish
          // Total coupon 100 mingtani qamrab olish uchun limit
          const MAX_GENERATE_COUNT = 100000; // Maksimal 100 ming ta yaratish
          if (totalCombinations <= MAX_GENERATE_COUNT) {
            // Agar kombinatsiyalar 100 mingtadan kam bo'lsa, to'liq cartesian product
            allCoupons = cartesian(validScores);
          } else {
            // Agar kombinatsiyalar juda ko'p bo'lsa, faqat oxirgi 100 mingtasini yaratish
            // Oxirgi 100 mingtasini olish uchun, barcha kombinatsiyalarni yaratish kerak emas
            // Faqat oxirgi 100 mingtasini yaratish uchun lazy generation ishlatish
            allCoupons = useSequentialGeneration
              ? generateCouponsSequential(validScores, MAX_GENERATE_COUNT)
              : generateCouponsLazy(validScores, MAX_GENERATE_COUNT);
            // Oxirgi 100 mingtasini olish (agar yaratilgan bo'lsa)
            if (allCoupons.length > MAX_GENERATE_COUNT) {
              allCoupons = allCoupons.slice(-MAX_GENERATE_COUNT);
            }
          }
        } else {
          // Lazy generation ishlatish - faqat kerakli miqdorini yaratish
          allCoupons = useSequentialGeneration
            ? generateCouponsSequential(validScores, actualTotal)
            : generateCouponsLazy(validScores, actualTotal);
        }
      } else {
        // Kam kombinatsiya bo'lsa, to'liq cartesian product
        if (loadingText) {
          loadingText.textContent = `Kombinatsiyalar yaratilmoqda... (${formatNumber(
            totalCombinations
          )} ta)`;
        }
        if (loadingBar) {
          loadingBar.style.width = "30%";
        }
        await new Promise((resolve) => setTimeout(resolve, 10));

        allCoupons = useSequentialGeneration
          ? generateCouponsSequential(validScores, totalCombinations)
          : cartesian(validScores);
      }

      // Har bir kombinatsiya uchun umumiy ehtimollikni hisoblash (OPTIMALLASHTIRILGAN)
      allCoupons = allCoupons.map((coupon) => {
        // Barcha matchlardagi ehtimolliklarni ko'paytirish
        const totalProbability = coupon.reduce(
          (product, score) => product * (score.probability || 1),
          1
        );
        // Weight qo'shish (logarifmik shkala bilan)
        const baseWeight = Math.max(1, Math.round(totalProbability * 10000));
        const logWeight = Math.max(
          1,
          Math.round(Math.log(totalProbability * 1000 + 1) * 100)
        );
        const finalWeight = Math.max(
          1,
          Math.round(baseWeight * 0.7 + logWeight * 0.3)
        );
        return {
          coupon,
          probability: totalProbability,
          weight: finalWeight, // Weight qo'shildi
        };
      });

      // Ehtimollik bo'yicha tartiblash (yuqoridan pastga - eng yuqori ehtimollik birinchi)
      allCoupons.sort((a, b) => b.probability - a.probability);

      // Agar kombinatsiyalar kerakli miqdordan ko'p bo'lsa
      if (allCoupons.length > actualTotal) {
        const TOP_COUNT = 100; // Eng yuqori ehtimollikdagi 100 ta

        // Eng yuqori ehtimollikdagi 100 tasini birinchi tanlash
        const topCoupons = allCoupons.slice(
          0,
          Math.min(TOP_COUNT, allCoupons.length)
        );

        // Qolgan kombinatsiyalardan ehtimollik bo'yicha weighted selection
        const remainingCoupons = allCoupons.slice(TOP_COUNT);
        const remainingCount = actualTotal - topCoupons.length;

        if (remainingCount > 0 && remainingCoupons.length > 0) {
          // Weight bo'yicha tanlash (OPTIMALLASHTIRILGAN)
          const selectedRemaining = [];
          // OPTIMALLASHTIRILGAN: Dinamik maxAttempts
          const baseMaxAttempts = remainingCount * 20; // 10 dan 20 ga oshirildi
          const dynamicMultiplier = Math.max(
            1,
            Math.min(3, validScores.length / 5)
          );
          const maxAttempts = Math.round(baseMaxAttempts * dynamicMultiplier);
          let attempts = 0;
          const seen = new Set();

          while (
            selectedRemaining.length < remainingCount &&
            attempts < maxAttempts
          ) {
            const selected = weightedRandomSelect(remainingCoupons);
            if (selected) {
              const key = selected.coupon
                .map((s) => `${s.home}-${s.away}`)
                .join(",");
              if (!seen.has(key)) {
                seen.add(key);
                selectedRemaining.push(selected);
              }
            }
            attempts++;
          }

          // Agar yetarli bo'lmasa, qolganlarini to'ldirish
          if (selectedRemaining.length < remainingCount) {
            const needed = remainingCount - selectedRemaining.length;
            const additional = remainingCoupons
              .filter((c) => {
                const key = c.coupon
                  .map((s) => `${s.home}-${s.away}`)
                  .join(",");
                return !seen.has(key);
              })
              .slice(0, needed);
            selectedRemaining.push(...additional);
          }

          // Birlashtirish: eng yuqori ehtimollikdagi 100 ta + qolganlar
          allCoupons = [...topCoupons, ...selectedRemaining];
        } else {
          // Agar 100 tadan kam bo'lsa, barchasini olish
          allCoupons = allCoupons.slice(0, actualTotal);
        }

        // Kuponlarni qayta olish (coupon property)
        allCoupons = allCoupons.map((item) => item.coupon || item);
      } else {
        // Agar kam bo'lsa, faqat couponlarni olish
        allCoupons = allCoupons.map((item) => item.coupon || item);
      }
    }

    // Agar lazy generation ishlatilmagan bo'lsa, eng ehtimoliy gollar bo'yicha tanlash
    if (totalCombinations <= SAFE_LIMIT && allCoupons.length > actualTotal) {
      if (loadingText) {
        if (useLastCoupons) {
          loadingText.textContent = `Oxirgi ${actualTotal} ta kupon tanlanmoqda... ${formatNumber(
            allCoupons.length
          )} ta kombinatsiyadan oxirgi ${actualTotal} tasi tanlanmoqda... 50%`;
        } else {
          loadingText.textContent = `Eng ehtimoliy gollar bo'yicha kuponlar tanlanmoqda... ${formatNumber(
            allCoupons.length
          )} ta kombinatsiyadan ${actualTotal} tasi tanlanmoqda... 50%`;
        }
      }
      if (loadingBar) {
        loadingBar.style.width = "50%";
      }
      await new Promise((resolve) => setTimeout(resolve, 10));

      // Agar oxirgi 500 tasini ishlatish kerak bo'lsa, oxirgi 500 tasini olish
      if (useLastCoupons) {
        // Oxirgi 500 tasini olish
        allCoupons = allCoupons.slice(-actualTotal);
      } else {
        // Eng ehtimoliy gollar bo'yicha tartiblangan (allaqachon tartiblangan)
        // Faqat eng yuqori ehtimollikdagi kuponlarni olish
        allCoupons = allCoupons.slice(0, actualTotal);
      }
    } else if (useLastCoupons && allCoupons.length > actualTotal) {
      // Agar lazy generation ishlatilgan bo'lsa va oxirgi 500 tasini ishlatish kerak bo'lsa
      if (loadingText) {
        loadingText.textContent = `Oxirgi ${actualTotal} ta kupon tanlanmoqda... ${formatNumber(
          allCoupons.length
        )} ta kombinatsiyadan oxirgi ${actualTotal} tasi tanlanmoqda... 50%`;
      }
      if (loadingBar) {
        loadingBar.style.width = "50%";
      }
      await new Promise((resolve) => setTimeout(resolve, 10));

      // Oxirgi 500 tasini olish
      allCoupons = allCoupons.slice(-actualTotal);
    } else {
      // Lazy generation allaqachon tasodifiylashtirilgan va cheklangan
      if (loadingText) {
        loadingText.textContent = `${actualTotal} ta kupon tayyorlandi. Render qilinmoqda... 50%`;
      }
      if (loadingBar) {
        loadingBar.style.width = "50%";
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    if (loadingText) {
      loadingText.textContent = "Kuponlar tayyorlanmoqda... 70%";
    }
    if (loadingBar) {
      loadingBar.style.width = "70%";
    }
    await new Promise((resolve) => setTimeout(resolve, 10));

    // ENG SAMARALI USUL: Barcha HTML stringlarni yig'ib, bir marta DOM ga qo'yish
    const htmlArray = [];
    const batchSize = 100; // Har 100 ta kupon uchun progress yangilash

    // Har bir kupon uchun unikal ID yaratish va saqlash
    const couponsWithIds = allCoupons.map((coupon, index) => {
      const couponId = generateUniqueCouponId();
      return { coupon, couponId, index: index + 1 };
    });

    // Global o'zgaruvchiga saqlash (tanlash uchun)
    window.allCouponsData = couponsWithIds;

    for (let i = 0; i < couponsWithIds.length; i++) {
      const { coupon, couponId, index } = couponsWithIds[i];
      // Oldingi expressni olish (birinchi express uchun null)
      const prevCoupon = i > 0 ? couponsWithIds[i - 1].coupon : null;
      htmlArray.push(renderCoupon(coupon, index, couponId, prevCoupon));

      // Progress yangilash (har 100 ta kupon uchun)
      if ((i + 1) % batchSize === 0 || i === allCoupons.length - 1) {
        const progress = Math.round(((i + 1) / allCoupons.length) * 20) + 70;
        if (loadingText) {
          loadingText.textContent = `Kuponlar render qilinmoqda... ${progress}% (${
            i + 1
          }/${allCoupons.length})`;
        }
        // Loading bar ni yangilash
        if (loadingBar) {
          loadingBar.style.width = `${progress}%`;
        }
        // UI yangilanishi uchun vaqt berish
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }

    if (loadingText) {
      loadingText.textContent = "Kuponlar DOM ga qo'shilmoqda... 95%";
    }
    if (loadingBar) {
      loadingBar.style.width = "95%";
    }
    await new Promise((resolve) => setTimeout(resolve, 10));

    // Bir marta DOM ga qo'shish (eng samarali usul)
    // Kuponlar soni haqida ma'lumot qo'shish
    const couponsInfoHTML = `
      <div class="coupons-info-header">
        <div class="coupons-count-badge">
          <span class="coupons-count-number">${allCoupons.length}</span>
          <span class="coupons-count-label">ta kupon yaratildi</span>
        </div>
        ${
          showWarning
            ? `
          <div class="coupons-warning">
            ⚠️ ${formatNumber(totalCombinations)} ta kombinatsiyadan ${
                allCoupons.length
              } tasi render qilindi
          </div>
        `
            : `
          <div class="coupons-success">
            ✅ Barcha ${formatNumber(
              totalCombinations
            )} ta kombinatsiya qamrab olindi
          </div>
        `
        }
        <button id="saveSelectedCouponsBtn" class="save-coupons-btn">
          💾 Tanlangan kuponlarni saqlash (<span id="selectedCouponsCount">0</span>)
        </button>
      </div>
    `;

    container.innerHTML = couponsInfoHTML + htmlArray.join("");
    container.style.display = "block"; // Kuponlar yaratilganda ko'rsatish

    // Kupon tanlash event listenerlarini qo'shish
    setupCouponSelectionListeners();

    // Saqlash tugmasi event listener
    setupSaveCouponsButton();

    if (loadingText) {
      loadingText.textContent = "✅ Kuponlar tayyor! 100%";
    }
    if (loadingBar) {
      loadingBar.style.width = "100%";
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  } catch (error) {
    console.error("Kupon generatsiya qilishda xatolik:", error);
    showErrorMessage(
      "❌ Kupon generatsiya qilishda xatolik yuz berdi. Qaytadan urinib ko'ring."
    );
  } finally {
    // Loading effect ni olib tashlash
    if (loadingDiv.parentNode) {
      loadingDiv.parentNode.removeChild(loadingDiv);
    }

    // Tugmani qayta enable qilish
    if (generateBtn) {
      generateBtn.disabled = false;
      generateBtn.style.opacity = "1";
      generateBtn.style.cursor = "pointer";
    }
  }
}

// Loading overlay yaratish funksiyasi
function createLoadingOverlay() {
  const overlay = document.createElement("div");
  overlay.className = "loading-overlay";
  overlay.innerHTML = `
    <div class="loading-content">
      <div class="loading-spinner-large">
        <div class="spinner-ring"></div>
        <div class="spinner-ring"></div>
        <div class="spinner-ring"></div>
      </div>
      <p class="loading-text">Kuponlar generatsiya qilinmoqda... 0%</p>
      <div class="loading-bar-container">
        <div class="loading-bar" id="loadingBar"></div>
      </div>
    </div>
  `;
  return overlay;
}

// Helper function to calculate factorial
function factorial(n) {
  if (n === 0 || n === 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

// Helper function to calculate Poisson probability
function poissonProbability(k, lambda) {
  if (lambda <= 0) return 0;
  const e = Math.E;
  const numerator = Math.pow(lambda, k) * Math.exp(-lambda);
  const denominator = factorial(k);
  return numerator / denominator;
}

// Calculate match statistics and return goal probabilities
// ================= HELPER FUNCTIONS FOR REALISTIC PREDICTIONS =================

// Helper function to calculate Poisson probability
function poissonProbability(k, lambda) {
  if (lambda <= 0) return 0;
  const factorial = (n) => {
    if (n === 0 || n === 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) {
      result *= i;
    }
    return result;
  };
  const e = Math.E;
  const numerator = Math.pow(lambda, k) * Math.exp(-lambda);
  const denominator = factorial(k);
  return numerator / denominator;
}

// Liga o'rtacha ko'rsatkichlari (real futbol statistikasi)
const leagueAverages = {
  "premier-liga": 2.7,
  "la-liga": 2.5,
  bundesliga: 3.1,
  "serie-a": 2.6,
  "ligue-1": 2.4,
  "champions-league": 2.8,
  "europa-league": 2.6,
  unknown: 2.7, // Default
};

// ========== JAMOA NARXLARI (Market Value) ==========
// Faqat teams.json dan yuklanadi, JS da mapping yo'q

// Jamoa narxini olish funksiyasi (faqat teams.json dan)
function getTeamMarketValue(teamName) {
  const team = teams.find((t) => t.name === teamName);
  if (team && team.marketValue !== undefined && team.marketValue !== null) {
    return team.marketValue;
  }
  // tprice ham tekshirish (eski nom)
  if (team && team.tprice !== undefined && team.tprice !== null) {
    return team.tprice;
  }
  // Agar teams.json da yo'q bo'lsa, default o'rtacha narx
  return 300; // Default o'rtacha narx
}

// Jamoa winrate olish funksiyasi
// Avval teams.json dan winrate ni o'qish, agar yo'q bo'lsa marketValue dan hisoblash
function calculateTeamWinrateFromMarketValue(teamName) {
  // Avval teams.json dan winrate ni o'qish
  const team = teams.find((t) => t.name === teamName);
  if (team && team.winrate !== undefined && team.winrate !== null) {
    // teams.json dan winrate mavjud, uni qaytarish
    return team.winrate;
  }

  // Agar winrate yo'q bo'lsa, marketValue dan hisoblash (fallback)
  const teamValue = getTeamMarketValue(teamName);
  const league = team?.league || "premier-liga";

  // Liga bo'yicha max va min narxlar
  let maxValue, minValue;
  if (league === "la-liga") {
    maxValue = 1400; // Real Madrid
    minValue = 61; // Real Oviedo
  } else {
    // Premier League va boshqa ligalar
    maxValue = 1330; // Arsenal
    minValue = 229.65; // Burnley
  }

  // Normalizatsiya: 0 dan 1 gacha
  const normalizedValue = (teamValue - minValue) / (maxValue - minValue);

  // Winrate: 30% dan 70% gacha (o'rtacha 50%)
  // Formula: 30 + (normalizedValue * 40)
  const winrate = 30 + normalizedValue * 40;

  // 30 dan 70 gacha cheklash
  return Math.max(30, Math.min(70, Math.round(winrate)));
}

// Forma ko'rsatkichi (Form Factor) - oxirgi 5 o'yindagi natijalar
function calculateFormFactor(lastFiveMatches, isHomeTeam, teamName) {
  if (!lastFiveMatches || lastFiveMatches.length === 0) return 1.0;

  let wins = 0;
  let draws = 0;
  let losses = 0;

  lastFiveMatches.forEach((match) => {
    const isHomeInMatch = match.home === teamName;
    const homeScore = match.homeGol || 0;
    const awayScore = match.awayGol || 0;

    if (isHomeInMatch) {
      if (homeScore > awayScore) wins++;
      else if (homeScore === awayScore) draws++;
      else losses++;
    } else {
      if (awayScore > homeScore) wins++;
      else if (awayScore === homeScore) draws++;
      else losses++;
    }
  });

  // Form factor: G'alaba = +0.1, Mag'lubiyat = -0.1, Durrang = 0
  const formFactor = 1.0 + wins * 0.1 - losses * 0.1;
  return Math.max(0.7, Math.min(1.3, formFactor)); // 0.7 dan 1.3 gacha cheklash
}

// Trend analizi (Momentum) - oxirgi 3 o'yin vs oldingi 2 o'yin
function calculateTrend(lastFiveMatches, isHomeTeam, teamName) {
  if (!lastFiveMatches || lastFiveMatches.length < 3) return 0;

  const getTeamGoals = (match) => {
    const isHomeInMatch = match.home === teamName;
    return isHomeInMatch ? match.homeGol || 0 : match.awayGol || 0;
  };

  const recent3Matches = lastFiveMatches.slice(0, 3);
  const previous2Matches = lastFiveMatches.slice(3, 5);

  const recent3Avg =
    recent3Matches.reduce((sum, m) => sum + getTeamGoals(m), 0) / 3;
  const previous2Avg =
    previous2Matches.length > 0
      ? previous2Matches.reduce((sum, m) => sum + getTeamGoals(m), 0) /
        previous2Matches.length
      : recent3Avg;

  // Agar oxirgi 3 o'yinda ko'proq gol bo'lsa = +0.1, kamroq = -0.1
  if (recent3Avg > previous2Avg) return 0.1;
  if (recent3Avg < previous2Avg) return -0.1;
  return 0;
}

// Head-to-head (H2H) ko'rsatkichi
function calculateH2HFactor(h2hMatches, homeTeamName, awayTeamName) {
  if (!h2hMatches || h2hMatches.length === 0) return 1.0;

  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  let totalHomeGoals = 0;
  let totalAwayGoals = 0;

  h2hMatches.forEach((match) => {
    const homeScore = match.homeGol || 0;
    const awayScore = match.awayGol || 0;

    totalHomeGoals += homeScore;
    totalAwayGoals += awayScore;

    if (homeScore > awayScore) homeWins++;
    else if (homeScore === awayScore) draws++;
    else awayWins++;
  });

  const h2hCount = h2hMatches.length;
  const homeWinRate = homeWins / h2hCount;
  const awayWinRate = awayWins / h2hCount;

  // Agar uy jamoa ko'proq yutgan bo'lsa = +0.1, mehmon jamoa = -0.1
  let h2hFactor = 1.0;
  if (homeWinRate > awayWinRate) {
    h2hFactor = 1.1; // Uy jamoa afzalligi
  } else if (awayWinRate > homeWinRate) {
    h2hFactor = 0.9; // Mehmon jamoa afzalligi
  }

  return Math.max(0.85, Math.min(1.15, h2hFactor));
}

// Raqib kuchlilik ko'rsatkichi (Opponent Strength)
// Himoya kuchliligi faktori (Defensive Strength Factor)
function calculateDefensiveStrength(team, teamStats, league) {
  if (!team || !teamStats || !team.tp) {
    return 1.0; // Default
  }

  // Himoyachilar va darvozabonlarni topish
  const defenders = team.tp.filter(
    (p) =>
      (p.position || "").toLowerCase() === "defender" &&
      !p.injury &&
      p.nextMatch
  );
  const goalkeepers = team.tp.filter(
    (p) =>
      (p.position || "").toLowerCase() === "goalkeeper" &&
      !p.injury &&
      p.nextMatch
  );

  // Himoyachilar winrate o'rtachasi
  const defenderWinrates = defenders.map((p) => p.winrate || 0);
  const avgDefenderWinrate =
    defenderWinrates.length > 0
      ? defenderWinrates.reduce((a, b) => a + b, 0) / defenderWinrates.length
      : 50; // Default 50%

  // Darvozabonlar winrate o'rtachasi
  const goalkeeperWinrates = goalkeepers.map((p) => p.winrate || 0);
  const avgGoalkeeperWinrate =
    goalkeeperWinrates.length > 0
      ? goalkeeperWinrates.reduce((a, b) => a + b, 0) /
        goalkeeperWinrates.length
      : 50; // Default 50%

  // Jamoa o'tkazgan gollar soni (Goals Against)
  const goalsAgainst = teamStats.ga || 0;
  const played = teamStats.played || 1;
  const avgGoalsAgainst = goalsAgainst / played;

  // Liga o'rtacha o'tkazgan gollar soni
  const leagueAverageGA = leagueAverages[league] || 2.7; // Default 2.7

  // Himoya kuchliligi hisoblash
  // Formula: (avgDefenderWinrate + avgGoalkeeperWinrate) / 200 * (1 - (avgGoalsAgainst / leagueAverageGA))
  const defensiveWinrateFactor =
    (avgDefenderWinrate + avgGoalkeeperWinrate) / 200; // 0 dan 1 gacha
  const goalsAgainstFactor = Math.max(
    0.3,
    Math.min(1.5, 1 - avgGoalsAgainst / leagueAverageGA)
  ); // 0.3 dan 1.5 gacha

  const defensiveStrength =
    0.5 + defensiveWinrateFactor * 0.3 + goalsAgainstFactor * 0.2; // 0.5 dan 1.0 gacha

  return Math.max(0.5, Math.min(1.5, defensiveStrength));
}

// Hujum kuchliligi faktori (Attacking Strength Factor)
function calculateAttackingStrength(team, teamStats, league) {
  if (!team || !teamStats || !team.tp) {
    return 1.0; // Default
  }

  // Hujumchilar va yarim himoyachilarni topish
  const forwards = team.tp.filter(
    (p) =>
      (p.position || "").toLowerCase() === "forward" && !p.injury && p.nextMatch
  );
  const midfielders = team.tp.filter(
    (p) =>
      (p.position || "").toLowerCase() === "midfielder" &&
      !p.injury &&
      p.nextMatch
  );

  // Hujumchilar winrate o'rtachasi
  const forwardWinrates = forwards.map((p) => p.winrate || 0);
  const avgForwardWinrate =
    forwardWinrates.length > 0
      ? forwardWinrates.reduce((a, b) => a + b, 0) / forwardWinrates.length
      : 50; // Default 50%

  // Yarim himoyachilar winrate o'rtachasi
  const midfielderWinrates = midfielders.map((p) => p.winrate || 0);
  const avgMidfielderWinrate =
    midfielderWinrates.length > 0
      ? midfielderWinrates.reduce((a, b) => a + b, 0) /
        midfielderWinrates.length
      : 50; // Default 50%

  // Jamoa urgan gollar soni (Goals For)
  const goalsFor = teamStats.gf || 0;
  const played = teamStats.played || 1;
  const avgGoalsFor = goalsFor / played;

  // Liga o'rtacha urgan gollar soni
  const leagueAverageGF = leagueAverages[league] || 2.7; // Default 2.7

  // Hujum kuchliligi hisoblash
  // Formula: (avgForwardWinrate + avgMidfielderWinrate) / 200 * (avgGoalsFor / leagueAverageGF)
  const attackingWinrateFactor =
    (avgForwardWinrate + avgMidfielderWinrate) / 200; // 0 dan 1 gacha
  const goalsForFactor = Math.max(
    0.3,
    Math.min(1.5, avgGoalsFor / leagueAverageGF)
  ); // 0.3 dan 1.5 gacha

  const attackingStrength =
    0.5 + attackingWinrateFactor * 0.3 + goalsForFactor * 0.2; // 0.5 dan 1.0 gacha

  return Math.max(0.5, Math.min(1.5, attackingStrength));
}

function calculateOpponentStrength(opponentTeam, isHomeTeam) {
  if (!opponentTeam) return 1.0;

  // Uy jamoa uchun: raqibning mehmon statistikasi (qancha gol bergan)
  // Mehmon jamoa uchun: raqibning uy statistikasi (qancha gol bergan)
  const opponentStats = isHomeTeam ? opponentTeam.a : opponentTeam.h;

  if (!opponentStats || opponentStats.played === 0) return 1.0;

  const opponentAvgGoalsConceded = opponentStats.ga / opponentStats.played; // O'rtacha bergan gollar

  // Kuchli himoya (kam gol bergan) = kamroq gol urish imkoniyati
  // Zaif himoya (ko'p gol bergan) = ko'proq gol urish imkoniyati
  const strengthFactor = 1.0 - opponentAvgGoalsConceded * 0.1;

  return Math.max(0.7, Math.min(1.3, strengthFactor));
}

// ================= TURNIR JADVALI MOTIVATSIYASI =================

// Liga aniqlash funksiyasi (global)
function getLeagueFromTeamGlobal(team) {
  if (team?.league) return team.league;
  if (team?.logo) {
    const logoMatch = team.logo.match(/\.\/([^\/]+)\//);
    if (logoMatch) return logoMatch[1];
  }
  return "unknown";
}

// Chempionlik uchun kurash (1-o'rin)
function calculateChampionshipMotivation(team, league) {
  if (team.position !== 1) return 0; // Faqat 1-o'rin uchun

  const leagueTeams = teams.filter(
    (t) => getLeagueFromTeamGlobal(t) === league
  );
  const sortedTeams = leagueTeams.sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    return a.position - b.position;
  });

  // 2-o'rindagi jamoa
  const secondPlace = sortedTeams[1];
  if (!secondPlace) return 0;

  const pointsGap = team.points - secondPlace.points;
  const roundsLeft = team.roundsLeft || 0;

  // Agar chempionlikni saqlash uchun yetarli farq bo'lsa
  if (pointsGap >= 6 && roundsLeft <= 10) {
    return -0.2; // Kamroq gol urish (xavfsizlik - chempionlikni saqlash)
  }

  // Agar yaqin kurash bo'lsa (3 ochko yoki kamroq farq)
  if (pointsGap <= 3 && roundsLeft <= 5) {
    return 0.15; // Ko'proq gol urish (chempionlik uchun kurash)
  }

  // Agar o'rtacha farq bo'lsa
  if (pointsGap > 3 && pointsGap < 6 && roundsLeft <= 8) {
    return 0.05; // Biroz ko'proq gol urish
  }

  return 0;
}

// Kuchli beshlikka kirish (1-5 o'rin)
function calculateTop5Motivation(team, league) {
  const leagueTeams = teams.filter(
    (t) => getLeagueFromTeamGlobal(t) === league
  );
  const sortedTeams = leagueTeams.sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    return a.position - b.position;
  });

  const teamPosition = team.position;
  const roundsLeft = team.roundsLeft || 0;

  // Agar allaqachon kuchli beshlikda bo'lsa (1-5 o'rin)
  if (teamPosition <= 5) {
    // 6-o'rindagi jamoa bilan farq
    const sixthPlace = sortedTeams[5]; // Index 5 = 6-o'rin
    if (sixthPlace) {
      const pointsGap = team.points - sixthPlace.points;

      // Agar kuchli beshlikni saqlash uchun yetarli farq bo'lsa
      if (pointsGap >= 6 && roundsLeft <= 10) {
        return -0.1; // Kamroq gol urish (xavfsizlik)
      }

      // Agar yaqin bo'lsa (3 ochko yoki kamroq farq)
      if (pointsGap <= 3 && roundsLeft <= 5) {
        return 0.1; // Ko'proq gol urish (kuchli beshlikni saqlash)
      }
    }

    return 0; // Normal
  }

  // Agar kuchli beshlikka kirish uchun kurashayotgan bo'lsa (6-8 o'rin)
  if (teamPosition >= 6 && teamPosition <= 8) {
    // 5-o'rindagi jamoa bilan farq
    const fifthPlace = sortedTeams[4]; // Index 4 = 5-o'rin
    if (fifthPlace) {
      const pointsGap = fifthPlace.points - team.points;

      // Agar kuchli beshlikka kirish imkoniyati bor bo'lsa
      if (pointsGap <= 6 && roundsLeft <= 10) {
        // Yaqin bo'lsa (3 ochko yoki kamroq farq)
        if (pointsGap <= 3 && roundsLeft <= 5) {
          return 0.2; // Ko'proq gol urish (kuchli beshlikka kirish uchun)
        }
        return 0.15; // O'rtacha ehtiyoj
      }
    }
  }

  return 0; // Normal
}

// Autsiderlar - oxirgi 3 ta jamoa (tushib ketishdan qochish)
function calculateRelegationFight(team, league) {
  const leagueTeams = teams.filter(
    (t) => getLeagueFromTeamGlobal(t) === league
  );
  const totalTeams = leagueTeams.length;
  const sortedTeams = leagueTeams.sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    return a.position - b.position;
  });

  const teamPosition = team.position;
  const roundsLeft = team.roundsLeft || 0;

  // Oxirgi 3 ta jamoa (tushib ketish zonasida)
  const relegationZone = totalTeams - 2; // Oxirgi 3 ta

  if (teamPosition >= relegationZone) {
    // Xavfsizlik zonasidagi eng yuqori jamoa (relegationZone - 1)
    const safeZoneTeam = sortedTeams[relegationZone - 2]; // Index = relegationZone - 2
    if (safeZoneTeam) {
      const pointsGap = safeZoneTeam.points - team.points;

      // Agar tushib ketishdan qochish uchun juda kam vaqt qolgan bo'lsa
      if (roundsLeft <= 5) {
        if (pointsGap <= 3) {
          return 0.25; // Ko'proq gol urish (tushib ketishdan qochish - juda muhim)
        } else if (pointsGap <= 6) {
          return 0.2; // Ko'proq gol urish (tushib ketishdan qochish)
        }
      } else if (roundsLeft <= 10) {
        if (pointsGap <= 3) {
          return 0.15; // Ko'proq gol urish (tushib ketishdan qochish)
        }
      }
    }

    // Agar oxirgi o'rinda bo'lsa
    if (teamPosition === totalTeams) {
      return 0.2; // Ko'proq gol urish (oxirgi o'rin - eng katta ehtiyoj)
    }

    return 0.15; // O'rtacha ehtiyoj
  }

  // Xavfsizlik zonasida, lekin yaqin bo'lsa (relegationZone - 1, relegationZone - 2)
  if (teamPosition >= relegationZone - 2 && teamPosition < relegationZone) {
    const relegationTeam = sortedTeams[relegationZone - 1]; // Tushib ketish zonasidagi jamoa
    if (relegationTeam) {
      const pointsGap = team.points - relegationTeam.points;

      // Agar yaqin bo'lsa va kam vaqt qolgan bo'lsa
      if (pointsGap <= 3 && roundsLeft <= 5) {
        return 0.1; // Ko'proq gol urish (xavfsizlikni saqlash)
      }
    }
  }

  return 0; // Normal
}

// Mavsumning oxirgi bosqichi (Season End Urgency)
function calculateSeasonEndUrgency(team) {
  const roundsLeft = team.roundsLeft || 0;
  const totalRounds = 38; // Liga bo'yicha o'zgarishi mumkin
  const progressRatio = (totalRounds - roundsLeft) / totalRounds;

  // Agar mavsumning 80% o'tgan bo'lsa
  if (progressRatio >= 0.8) {
    // Chempionlik uchun kurash
    if (team.position === 1) {
      return 0.1; // Ko'proq gol urish (chempionlik uchun)
    }

    // Kuchli beshlikka kirish
    if (team.position >= 6 && team.position <= 8) {
      return 0.15; // Ko'proq gol urish (kuchli beshlikka kirish)
    }

    // Tushib ketishdan qochish
    const totalTeams = 20; // Liga bo'yicha o'zgarishi mumkin
    if (team.position >= totalTeams - 2) {
      return 0.2; // Ko'proq gol urish (tushib ketishdan qochish)
    }
  }

  return 0;
}

// Ochkolar farqi va qolgan turlar nisbati (Points Gap Ratio)
function calculatePointsGapRatio(team, league) {
  const leagueTeams = teams.filter(
    (t) => getLeagueFromTeamGlobal(t) === league
  );
  const sortedTeams = leagueTeams.sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    return a.position - b.position;
  });

  const teamIndex = sortedTeams.findIndex((t) => t.name === team.name);
  if (teamIndex === -1) return 1.0;

  const roundsLeft = team.roundsLeft || 0;
  if (roundsLeft === 0) return 1.0;

  // Oldingi jamoa (yuqorida turgan)
  const teamAbove = sortedTeams[teamIndex - 1];
  // Keyingi jamoa (pastda turgan)
  const teamBelow = sortedTeams[teamIndex + 1];

  const pointsAbove = teamAbove ? team.points - teamAbove.points : 0;
  const pointsBelow = teamBelow ? teamBelow.points - team.points : 0;

  // Agar peshqadamlikni saqlash uchun yetarli farq bo'lsa
  // (qolgan turlarda yutqizgan taqdirda ham peshqadamlik qoladi)
  if (pointsAbove >= roundsLeft * 3) {
    return 0.85; // Kamroq gol urish (xavfsizlik)
  }

  // Agar keyingi jamoa yaqinlashib kelayotgan bo'lsa
  if (pointsBelow <= roundsLeft * 3 && roundsLeft <= 5) {
    return 1.15; // Ko'proq gol urish (xavfsizlikni saqlash)
  }

  return 1.0; // Normal
}

// O'rta jamoalar motivatsiyasi (Mid-table Motivation)
function calculateMidTableMotivation(team, league) {
  const leagueTeams = teams.filter(
    (t) => getLeagueFromTeamGlobal(t) === league
  );
  const totalTeams = leagueTeams.length;
  const sortedTeams = leagueTeams.sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    return a.position - b.position;
  });

  const teamPosition = team.position;
  const roundsLeft = team.roundsLeft || 0;

  // O'rta jamoalar (9-15 o'rin) - hech qanday maqsad yo'q
  if (teamPosition >= 9 && teamPosition <= totalTeams - 3) {
    // Agar hech qanday maqsadga erishib bo'lmasa
    // (yuqoriga chiqish yoki tushib ketishdan qochish imkoniyati yo'q)
    if (roundsLeft <= 5) {
      return -0.05; // Biroz kamroq gol urish (motivatsiya yo'q)
    }
  }

  return 0; // Normal
}

// To'liq turnir jadvali motivatsiyasi (Table Position Motivation)
function calculateTablePositionMotivation(team, league) {
  // Barcha faktorlarni birlashtirish
  const championship = calculateChampionshipMotivation(team, league);
  const top5 = calculateTop5Motivation(team, league);
  const relegation = calculateRelegationFight(team, league);
  const seasonEnd = calculateSeasonEndUrgency(team);
  const midTable = calculateMidTableMotivation(team, league);

  // Barcha motivatsiyalarni yig'ish
  const totalMotivation =
    championship + top5 + relegation + seasonEnd + midTable;

  // Cheklash: -0.3 dan +0.3 gacha
  return Math.max(-0.3, Math.min(0.3, totalMotivation));
}

function calculateMatchStatistics(match, refereeData = null) {
  // Helper function to calculate percentage
  const calculatePercentage = (value, total) => {
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  };

  // Liga aniqlash funksiyasi
  const getLeagueFromTeam = (team) => {
    if (team.league) return team.league;
    if (team.logo) {
      const logoMatch = team.logo.match(/\.\/([^\/]+)\//);
      if (logoMatch) return logoMatch[1];
    }
    return "unknown";
  };

  // Find teams in the teams array
  const homeTeam = teams.find((t) => t.name === match.home);
  const awayTeam = teams.find((t) => t.name === match.away);

  if (!homeTeam || !awayTeam) {
    console.warn("Jamoa topilmadi:", match.home, match.away);
    return null;
  }

  // MarketValue ma'lumotlarini olish (barcha hisob-kitoblar uchun)
  const homeMarketValue =
    homeTeam.marketValue || getTeamMarketValue(homeTeam.name);
  const awayMarketValue =
    awayTeam.marketValue || getTeamMarketValue(awayTeam.name);
  const marketValueDifference = Math.abs(homeMarketValue - awayMarketValue);

  // Liga tekshiruvi
  const homeLeague = getLeagueFromTeam(homeTeam);
  const awayLeague = getLeagueFromTeam(awayTeam);
  const isCrossLeague = homeLeague && awayLeague && homeLeague !== awayLeague;

  // Cross-league o'yinlar uchun o'z ligasidagi stats ishlatiladi
  const homeTeamStats = isCrossLeague ? homeTeam.h : match.h || homeTeam.h;
  const awayTeamStats = isCrossLeague ? awayTeam.a : match.a || awayTeam.a;

  // Calculate player impact for home team - yangi winrate asosida
  // FAQAT STARTER O'YINCHILAR hisobga olinadi
  // JAMOA WINRATE ham hisobga olinadi (narxdan kelib chiqadi)
  const calculatePlayerImpact = (players, teamName) => {
    let totalImpact = 0;
    let activePlayers = 0;
    const unavailablePlayers = [];

    // ========== YANGI: JAMOA WINRATE (narxdan kelib chiqadi, o'zgarmas) ==========
    const teamWinrate = calculateTeamWinrateFromMarketValue(teamName);
    // Jamoa winrate ni o'rtacha winrate sifatida qo'shish
    // Formula: (teamWinrate - 50) / 50 * 0.3 (30% ta'sir)
    const teamWinrateImpact = ((teamWinrate - 50) / 50) * 0.3;
    totalImpact += teamWinrateImpact;

    // Pozitsiyaga qarab weight
    const positionWeights = {
      forward: 1.2,
      midfielder: 1.0,
      defender: 0.8,
      goalkeeper: 0.6,
    };

    // Faqat starter o'yinchilarni filtrlash
    const starterPlayers = players.filter((player) => player.starter === true);

    starterPlayers.forEach((player) => {
      const isUnavailable = player.injury || !player.nextMatch;

      // Player winrate hisobga olinadi (injury va nextMatch holati ham)
      // Starter o'yinchilar uchun winrate mavjud bo'lishi kerak
      const playerWinrate = player.winrate || 50; // Default 50% agar winrate bo'lmasa
      const position = (player.position || "midfielder").toLowerCase();
      const weight = positionWeights[position] || 1.0;

      if (isUnavailable) {
        unavailablePlayers.push({
          name: player.name,
          position: player.position,
          reason: player.injury ? "Jarohat" : "Maydonga tushmaydi",
        });
        // Injury bo'lsa, winrate kamaytiruvchi ta'sir ko'rsatadi
        if (player.injury) {
          totalImpact -= (playerWinrate / 100) * weight * 0.3; // 30% kamaytirish
        }
        return;
      }

      // Maydonga tushgan starter o'yinchilar uchun winrate to'liq hisobga olinadi
      // Pozitsiyaga qarab weight qo'shiladi
      // Winrate 50 dan past bo'lsa, kamaytiruvchi ta'sir, yuqori bo'lsa, oshiruvchi ta'sir
      // Player winrate jamoa winrate bilan birga hisobga olinadi
      // Formula: player winrate + (team winrate - 50) * 0.2 (20% jamoa winrate ta'siri)
      const adjustedPlayerWinrate = playerWinrate + (teamWinrate - 50) * 0.2;
      const normalizedWinrate = (adjustedPlayerWinrate - 50) / 50; // -1 dan +1 gacha
      const playerImpact = normalizedWinrate * weight * 0.5; // 0.5 multiplier realistik qilish uchun
      totalImpact += playerImpact;
      activePlayers++;
    });

    return {
      impact: totalImpact,
      activeCount: activePlayers,
      unavailable: unavailablePlayers,
    };
  };

  // Home team calculations
  const homeHomePlayed = homeTeamStats?.played || 0;
  const homeTeamPlayers = homeTeam?.tp || [];
  const homePlayerData = calculatePlayerImpact(homeTeamPlayers, homeTeam.name);
  const homePlayerImpact = homePlayerData.impact;
  const homeUnavailablePlayers = homePlayerData.unavailable;

  // ========== YANGI: REGRESSION TO THE MEAN (Yetarli ma'lumot bo'lmaganda) ==========
  // Agar kam o'yin bo'lsa (< 3), liga o'rtachasiga regressiya qilish
  const leagueAverageGF = leagueAverages[homeLeague] || 2.7;
  const homeTeamAvgGoals =
    homeHomePlayed > 0 ? (homeTeamStats?.gf || 0) / homeHomePlayed : 0;

  // Regression to the mean: kam o'yin bo'lsa, liga o'rtachasiga yaqinlashtirish
  let baseHomeAvgGoals;
  if (homeHomePlayed < 3) {
    // 1 o'yin bo'lsa: 70% liga o'rtacha, 30% jamoa o'rtacha
    // 2 o'yin bo'lsa: 50% liga o'rtacha, 50% jamoa o'rtacha
    const regressionWeight = homeHomePlayed === 1 ? 0.7 : 0.5;
    baseHomeAvgGoals =
      leagueAverageGF * regressionWeight +
      homeTeamAvgGoals * (1 - regressionWeight);
  } else {
    // 3+ o'yin bo'lsa, oddiy o'rtacha ishlatish
    baseHomeAvgGoals = homeTeamAvgGoals;
  }

  const totalPlayers = homeTeamPlayers.length || 6;
  const unavailableCount = homeUnavailablePlayers.length;
  const unavailableRatio = unavailableCount / totalPlayers;
  const keyPlayersUnavailable = homeUnavailablePlayers.filter(
    (p) => p.position === "forward" || p.position === "midfielder"
  ).length;
  const keyReduction =
    keyPlayersUnavailable > 0 ? keyPlayersUnavailable * 0.15 : 0;
  const reductionFactor = Math.max(
    0.3,
    1 - unavailableRatio * 0.5 - keyReduction
  );
  const adjustedBaseGoals = baseHomeAvgGoals * reductionFactor;

  // ========== YANGI: REALISTIC PREDICTIONS ==========

  // 1. Forma ko'rsatkichi (Last 5 matches)
  const homeLastFive = homeTeam?.l5m || [];
  const homeFormFactorRaw = calculateFormFactor(
    homeLastFive,
    true,
    homeTeam.name
  );

  // ========== YANGI: Forma faktorini kam o'yin bo'lsa kamaytirish ==========
  // Agar kam o'yin bo'lsa (< 3), forma faktorini kamaytirish (liga o'rtachasiga yaqinlashtirish)
  let homeFormFactor;
  if (homeHomePlayed < 3) {
    // 1 o'yin bo'lsa: forma faktorini 80% kamaytirish (1.0 ga yaqinlashtirish)
    // 2 o'yin bo'lsa: forma faktorini 50% kamaytirish
    const formReduction = homeHomePlayed === 1 ? 0.8 : 0.5;
    homeFormFactor = 1.0 + (homeFormFactorRaw - 1.0) * (1 - formReduction);
  } else {
    homeFormFactor = homeFormFactorRaw;
  }

  // 2. Trend analizi (Momentum)
  const homeTrend = calculateTrend(homeLastFive, true, homeTeam.name);

  // ========== YANGI: Trend faktorini kam o'yin bo'lsa kamaytirish ==========
  // Agar kam o'yin bo'lsa, trend faktorini kamaytirish
  let homeTrendAdjusted = homeTrend;
  if (homeHomePlayed < 3) {
    const trendReduction = homeHomePlayed === 1 ? 0.7 : 0.5;
    homeTrendAdjusted = homeTrend * (1 - trendReduction);
  }

  // 3. H2H statistikasi
  const allMatches = [...(homeTeam?.l5m || []), ...(awayTeam?.l5m || [])];
  const h2hMatches = allMatches.filter(
    (m) =>
      (m.home === homeTeam.name && m.away === awayTeam.name) ||
      (m.home === awayTeam.name && m.away === homeTeam.name)
  );
  const h2hFactor = calculateH2HFactor(
    h2hMatches,
    homeTeam.name,
    awayTeam.name
  );

  // 4. Raqib kuchlilik ko'rsatkichi (Opponent Strength)
  const opponentStrengthFactor = calculateOpponentStrength(awayTeam, true);

  // 4.1. Uy jamoaning hujum kuchliligi (Attacking Strength)
  const homeAttackingStrength = calculateAttackingStrength(
    homeTeam,
    homeTeamStats,
    homeLeague
  );

  // 4.2. Mehmon jamoaning himoya kuchliligi (Defensive Strength)
  const awayDefensiveStrength = calculateDefensiveStrength(
    awayTeam,
    awayTeamStats,
    awayLeague
  );

  // ========== YANGI: Mehmon jamoaning formasini hisobga olish (Uy jamoaning gol urishiga ta'sir) ==========
  // Mehmon jamoa (Chelsea) yaxshi forma bo'lsa va kuchli himoyaga ega bo'lsa, uy jamoa (West Ham) kamroq gol urishi mumkin
  const awayLastFiveForHome = awayTeam?.l5m || [];
  const awayFormFactorForHome = calculateFormFactor(
    awayLastFiveForHome,
    false,
    awayTeam.name
  );

  // Mehmon jamoaning trendini hisobga olish
  const awayTrendForHome = calculateTrend(
    awayLastFiveForHome,
    false,
    awayTeam.name
  );

  // Mehmon jamoaning himoya kuchliligi va formasi uy jamoaning gol urishini kamaytiradi
  // Formula: agar mehmon jamoa kuchli himoyaga ega bo'lsa (1.2) va yaxshi forma bo'lsa (1.1),
  // uy jamoaning gol urish ehtimoli 0.85 ga kamayadi (1.0 / (1.2 * 1.1))
  const awayDefenseFormPenalty =
    1.0 / (awayDefensiveStrength * awayFormFactorForHome);
  const awayDefenseFormPenaltyLimited = Math.max(
    0.7,
    Math.min(1.0, awayDefenseFormPenalty)
  ); // 0.7 dan 1.0 gacha

  // 5. Liga o'rtacha ko'rsatkichlari
  const leagueFactor = leagueAverages[homeLeague] / 2.7; // Premier League asosida

  // 6. Uy afzalligi (Home Advantage)
  const homeAdvantage = 0.2; // Uy jamoa uchun +0.2 gol

  const awayTeamDefenders =
    awayTeam?.tp?.filter((p) => p.position === "defender") || [];
  const awayDefendersUnavailable = awayTeamDefenders.filter(
    (p) => p.injury || !p.nextMatch
  ).length;
  const opponentDefenderBonus =
    awayDefendersUnavailable >= 2 ? awayDefendersUnavailable * 0.2 : 0;
  const impactMultiplier =
    homePlayerData.activeCount > 0
      ? (homePlayerData.activeCount / totalPlayers) * 0.4
      : 0;

  // ========== YANGI: TURNIR JADVALI MOTIVATSIYASI ==========

  // 1. Chempionlik uchun kurash
  const homeChampionship = calculateChampionshipMotivation(
    homeTeam,
    homeLeague
  );

  // 2. Kuchli beshlikka kirish
  const homeTop5 = calculateTop5Motivation(homeTeam, homeLeague);

  // 3. Autsiderlar - tushib ketishdan qochish
  const homeRelegation = calculateRelegationFight(homeTeam, homeLeague);

  // 4. Mavsumning oxirgi bosqichi
  const homeSeasonEnd = calculateSeasonEndUrgency(homeTeam);

  // 5. Ochkolar farqi va qolgan turlar nisbati
  const homePointsGapRatio = calculatePointsGapRatio(homeTeam, homeLeague);

  // 6. O'rta jamoalar motivatsiyasi
  const homeMidTable = calculateMidTableMotivation(homeTeam, homeLeague);

  // 7. To'liq turnir jadvali motivatsiyasi
  const homeTableMotivation = calculateTablePositionMotivation(
    homeTeam,
    homeLeague
  );

  // ========== YANGI: MARKET VALUE ASOSIDA WINRATE ==========
  // Uy jamoaning winrate: narxdan kelib chiqadi, qimmatroq jamoa = ko'proq gol urish imkoniyati
  const homeTeamWinrate = calculateTeamWinrateFromMarketValue(homeTeam.name);
  // Winrate ni faktorga aylantirish: (winrate - 50) / 50 * 1.5 + 1.0 (YANADA KUCHAYTIRILDI: 0.8 -> 1.5)
  // 50% winrate = 1.0 faktor, 70% winrate = 1.6 faktor, 30% winrate = 0.4 faktor
  // Bu juda kuchaytirilgan versiya - winrate yana bir golga oshirish uchun
  let homeWinrateFactor = 1.0 + ((homeTeamWinrate - 50) / 50) * 1.5;

  // Agar farq 400 million yevrodan oshsa va uy jamoa qimmatroq bo'lsa, winrate faktorni oshirish
  if (marketValueDifference >= 400 && homeMarketValue > awayMarketValue) {
    // Winrate faktorni qo'shimcha 0.2 ga oshirish (qimmatroq jamoa uchun)
    homeWinrateFactor += 0.2;
  }

  // YAKUNIY FORMULA: Barcha faktorlarni birlashtirish (OPTIMALLASHTIRILGAN)
  // Multiplikativ qismga cheklash qo'shish (0.5 dan 1.5 gacha)
  const homeFormFactorLimited = Math.max(0.5, Math.min(1.5, homeFormFactor));
  const h2hFactorLimited = Math.max(0.5, Math.min(1.5, h2hFactor));
  const opponentStrengthFactorLimited = Math.max(
    0.5,
    Math.min(1.5, opponentStrengthFactor)
  );
  const leagueFactorLimited = Math.max(0.5, Math.min(1.5, leagueFactor));
  const homePointsGapRatioLimited = Math.max(
    0.5,
    Math.min(1.5, homePointsGapRatio)
  );

  // Additiv qismni kuchaytirish (ko'paytiruvchilarni oshirish)
  const homeTrendBoosted = homeTrendAdjusted * 1.5; // 1.5 barobar kuchaytirish
  const homeAdvantageBoosted = homeAdvantage * 1.5; // 1.5 barobar kuchaytirish
  const homePlayerImpactBoosted = homePlayerImpact * impactMultiplier * 1.3; // 1.3 barobar kuchaytirish
  const opponentDefenderBonusBoosted = opponentDefenderBonus * 1.2; // 1.2 barobar kuchaytirish
  const homeTableMotivationBoosted = homeTableMotivation * 1.4; // 1.4 barobar kuchaytirish

  // Hujum va himoya faktorlarini qo'shish
  const homeAttackingStrengthLimited = Math.max(
    0.5,
    Math.min(1.5, homeAttackingStrength)
  );
  const awayDefensiveStrengthLimited = Math.max(
    0.5,
    Math.min(1.5, awayDefensiveStrength)
  );

  // Winrate faktorini cheklash (0.3 dan 1.7 gacha) - YANADA KUCHAYTIRILDI kengaytirildi
  // Bu kengaytirish winrate ning yana bir golga oshirish uchun juda katta ta'sirini ta'minlaydi
  const homeWinrateFactorLimited = Math.max(
    0.3,
    Math.min(1.7, homeWinrateFactor)
  );

  const homeAvgGoalsUnlimited =
    adjustedBaseGoals *
      homeFormFactorLimited *
      h2hFactorLimited *
      opponentStrengthFactorLimited *
      leagueFactorLimited *
      homePointsGapRatioLimited *
      homeAttackingStrengthLimited *
      (1.0 / awayDefensiveStrengthLimited) * // Raqib himoyasi zaif bo'lsa, ko'proq gol
      awayDefenseFormPenaltyLimited * // Mehmon jamoaning himoya kuchliligi va formasi uy jamoaning gol urishini kamaytiradi
      homeWinrateFactorLimited + // Market value asosida winrate: KO'PAYTIRUVCHI sifatida (qimmatroq jamoa = ko'proq gol)
    homeTrendBoosted +
    homeAdvantageBoosted +
    homePlayerImpactBoosted +
    opponentDefenderBonusBoosted +
    homeTableMotivationBoosted -
    awayTrendForHome * 0.3 + // Mehmon jamoaning trendi uy jamoaning gol urishiga ta'sir qiladi
    // ========== WINRATE QO'SHIMCHA GOL BONUSI (yana bir golga oshirish uchun) ==========
    // Winrate farqi 50% dan katta bo'lsa, qo'shimcha gol qo'shiladi
    // Formula: (winrate - 50) / 50 * 0.8 (80% ta'sir - yana bir golga oshirish uchun)
    ((homeTeamWinrate - 50) / 50) * 0.8; // Arsenal 70% bo'lsa: +0.32 gol, Fulham 30% bo'lsa: -0.32 gol

  // Realistik cheklash: 0.3 dan 3.5 gacha (futbol hisoblari odatda 0-4 orasida)
  let homeAvgGoals = Math.max(0.3, Math.min(3.5, homeAvgGoalsUnlimited));

  // ========== OB-HAVO TASIRI (Weather Impact) - HOME TEAM ==========
  // Ob-havo haroratiga qarab gol urish ehtimolini tuzatish
  if (match.weather) {
    const weatherImpact = calculateWeatherImpact(match.weather);
    const homeAvgGoalsBeforeWeather = homeAvgGoals;
    homeAvgGoals = homeAvgGoals + weatherImpact.homeAdjustment;
    // Cheklash: 0.3 dan 3.5 gacha
    homeAvgGoals = Math.max(0.3, Math.min(3.5, homeAvgGoals));

    // Debug: Ob-havo ta'sirini ko'rsatish
    console.log(
      `🌤️ OB-HAVO HOME: ${match.weather.city}, temp: ${
        match.weather.temp
      }°C, adjustment: ${weatherImpact.homeAdjustment.toFixed(
        2
      )}, homeAvgGoals: ${homeAvgGoalsBeforeWeather.toFixed(
        2
      )} → ${homeAvgGoals.toFixed(2)}`
    );
  }

  // ========== REFEREE TASIRI (goalModifier) - HOME TEAM ==========
  // Referee goalModifier ni lambda (o'rtacha gol) ga qo'llash
  if (refereeData && refereeData.goalModifier) {
    const goalModifier = parseFloat(refereeData.goalModifier) || 1.0;
    const homeAvgGoalsBefore = homeAvgGoals;
    homeAvgGoals = homeAvgGoals * goalModifier;
    // Cheklash: 0.3 dan 3.5 gacha
    homeAvgGoals = Math.max(0.3, Math.min(3.5, homeAvgGoals));

    // Debug: Referee ta'sirini ko'rsatish
    console.log(
      `🔍 REFEREE HOME: ${
        refereeData.name
      }, goalModifier: ${goalModifier}, homeAvgGoals: ${homeAvgGoalsBefore.toFixed(
        2
      )} → ${homeAvgGoals.toFixed(2)}`
    );
  } else {
    console.log(`🔍 REFEREE HOME: Referee ma'lumotlari yo'q`, refereeData);
  }

  // Away team calculations
  const awayAwayPlayed = awayTeamStats?.played || 0;
  const awayTeamPlayers = awayTeam?.tp || [];
  const awayPlayerData = calculatePlayerImpact(awayTeamPlayers, awayTeam.name);
  const awayPlayerImpact = awayPlayerData.impact;
  const awayUnavailablePlayers = awayPlayerData.unavailable;

  // ========== YANGI: REGRESSION TO THE MEAN (Yetarli ma'lumot bo'lmaganda) ==========
  // Agar kam o'yin bo'lsa (< 3), liga o'rtachasiga regressiya qilish
  const awayLeagueAverageGF = leagueAverages[awayLeague] || 2.7;
  const awayTeamAvgGoals =
    awayAwayPlayed > 0 ? (awayTeamStats?.gf || 0) / awayAwayPlayed : 0;

  // Regression to the mean: kam o'yin bo'lsa, liga o'rtachasiga yaqinlashtirish
  let baseAwayAvgGoals;
  if (awayAwayPlayed < 3) {
    // 1 o'yin bo'lsa: 70% liga o'rtacha, 30% jamoa o'rtacha
    // 2 o'yin bo'lsa: 50% liga o'rtacha, 50% jamoa o'rtacha
    const regressionWeight = awayAwayPlayed === 1 ? 0.7 : 0.5;
    baseAwayAvgGoals =
      awayLeagueAverageGF * regressionWeight +
      awayTeamAvgGoals * (1 - regressionWeight);
  } else {
    // 3+ o'yin bo'lsa, oddiy o'rtacha ishlatish
    baseAwayAvgGoals = awayTeamAvgGoals;
  }

  const awayTotalPlayers = awayTeamPlayers.length || 6;
  const awayUnavailableCount = awayUnavailablePlayers.length;
  const awayUnavailableRatio = awayUnavailableCount / awayTotalPlayers;
  const awayKeyPlayersUnavailable = awayUnavailablePlayers.filter(
    (p) => p.position === "forward" || p.position === "midfielder"
  ).length;
  const awayKeyReduction =
    awayKeyPlayersUnavailable > 0 ? awayKeyPlayersUnavailable * 0.15 : 0;
  const awayReductionFactor = Math.max(
    0.3,
    1 - awayUnavailableRatio * 0.5 - awayKeyReduction
  );
  const adjustedAwayBaseGoals = baseAwayAvgGoals * awayReductionFactor;

  // ========== YANGI: REALISTIC PREDICTIONS (Away Team) ==========

  // 1. Forma ko'rsatkichi (Last 5 matches)
  const awayLastFive = awayTeam?.l5m || [];
  const awayFormFactorRaw = calculateFormFactor(
    awayLastFive,
    false,
    awayTeam.name
  );

  // ========== YANGI: Forma faktorini kam o'yin bo'lsa kamaytirish ==========
  // Agar kam o'yin bo'lsa (< 3), forma faktorini kamaytirish (liga o'rtachasiga yaqinlashtirish)
  let awayFormFactor;
  if (awayAwayPlayed < 3) {
    // 1 o'yin bo'lsa: forma faktorini 80% kamaytirish (1.0 ga yaqinlashtirish)
    // 2 o'yin bo'lsa: forma faktorini 50% kamaytirish
    const formReduction = awayAwayPlayed === 1 ? 0.8 : 0.5;
    awayFormFactor = 1.0 + (awayFormFactorRaw - 1.0) * (1 - formReduction);
  } else {
    awayFormFactor = awayFormFactorRaw;
  }

  // 2. Trend analizi (Momentum)
  const awayTrendRaw = calculateTrend(awayLastFive, false, awayTeam.name);

  // ========== YANGI: Trend faktorini kam o'yin bo'lsa kamaytirish ==========
  // Agar kam o'yin bo'lsa, trend faktorini kamaytirish
  let awayTrend = awayTrendRaw;
  if (awayAwayPlayed < 3) {
    const trendReduction = awayAwayPlayed === 1 ? 0.7 : 0.5;
    awayTrend = awayTrendRaw * (1 - trendReduction);
  }

  // 3. H2H statistikasi (allaqachon hisoblangan)
  const awayH2HFactor = 1.0 / h2hFactor; // Teskari ta'sir

  // 4. Raqib kuchlilik ko'rsatkichi (Opponent Strength)
  const awayOpponentStrengthFactor = calculateOpponentStrength(homeTeam, false);

  // 4.1. Mehmon jamoaning hujum kuchliligi (Attacking Strength)
  const awayAttackingStrength = calculateAttackingStrength(
    awayTeam,
    awayTeamStats,
    awayLeague
  );

  // 4.2. Uy jamoaning himoya kuchliligi (Defensive Strength)
  const homeDefensiveStrength = calculateDefensiveStrength(
    homeTeam,
    homeTeamStats,
    homeLeague
  );

  // ========== YANGI: Uy jamoaning hujum kuchliligi (Mehmon jamoaning gol urishini kamaytirish) ==========
  // Uy jamoa (West Ham) kuchli hujum qilsa, mehmon jamoa (Chelsea) kamroq gol urishi mumkin
  const homeAttackingStrengthForAway = calculateAttackingStrength(
    homeTeam,
    homeTeamStats,
    homeLeague
  );

  // Uy jamoaning formasini hisobga olish (uy jamoa yaxshi forma bo'lsa, mehmon jamoa qiyinroq)
  const homeLastFiveForAway = homeTeam?.l5m || [];
  const homeFormFactorForAway = calculateFormFactor(
    homeLastFiveForAway,
    true,
    homeTeam.name
  );

  // Uy jamoaning trendini hisobga olish
  const homeTrendForAway = calculateTrend(
    homeLastFiveForAway,
    true,
    homeTeam.name
  );

  // Uy afzalligi: uy jamoa uyida o'ynaganda, mehmon jamoaning gol urish ehtimoli kamayadi
  const homeAdvantagePenalty = -0.15; // Mehmon jamoa uchun -0.15 gol (uy jamoa afzalligi)

  // Uy jamoaning hujum kuchliligi va formasi mehmon jamoaning gol urishini kamaytiradi
  // Formula: agar uy jamoa kuchli hujum qilsa (1.2) va yaxshi forma bo'lsa (1.1),
  // mehmon jamoaning gol urish ehtimoli 0.85 ga kamayadi (1.0 / (1.2 * 1.1))
  const homeAttackFormPenalty =
    1.0 / (homeAttackingStrengthForAway * homeFormFactorForAway);
  const homeAttackFormPenaltyLimited = Math.max(
    0.7,
    Math.min(1.0, homeAttackFormPenalty)
  ); // 0.7 dan 1.0 gacha

  // 5. Liga o'rtacha ko'rsatkichlari
  const awayLeagueFactor = leagueAverages[awayLeague] / 2.7; // Premier League asosida

  // 6. Mehmon kamchiligi (Away Disadvantage)
  const awayDisadvantage = -0.1; // Mehmon jamoa uchun -0.1 gol

  const homeTeamDefenders =
    homeTeam?.tp?.filter((p) => p.position === "defender") || [];
  const homeDefendersUnavailable = homeTeamDefenders.filter(
    (p) => p.injury || !p.nextMatch
  ).length;
  const homeOpponentDefenderBonus =
    homeDefendersUnavailable >= 2 ? homeDefendersUnavailable * 0.2 : 0;
  const awayImpactMultiplier =
    awayPlayerData.activeCount > 0
      ? (awayPlayerData.activeCount / awayTotalPlayers) * 0.4
      : 0;

  // ========== YANGI: TURNIR JADVALI MOTIVATSIYASI (Away Team) ==========

  // 1. Chempionlik uchun kurash
  const awayChampionship = calculateChampionshipMotivation(
    awayTeam,
    awayLeague
  );

  // 2. Kuchli beshlikka kirish
  const awayTop5 = calculateTop5Motivation(awayTeam, awayLeague);

  // 3. Autsiderlar - tushib ketishdan qochish
  const awayRelegation = calculateRelegationFight(awayTeam, awayLeague);

  // 4. Mavsumning oxirgi bosqichi
  const awaySeasonEnd = calculateSeasonEndUrgency(awayTeam);

  // 5. Ochkolar farqi va qolgan turlar nisbati
  const awayPointsGapRatio = calculatePointsGapRatio(awayTeam, awayLeague);

  // 6. O'rta jamoalar motivatsiyasi
  const awayMidTable = calculateMidTableMotivation(awayTeam, awayLeague);

  // 7. To'liq turnir jadvali motivatsiyasi
  const awayTableMotivation = calculateTablePositionMotivation(
    awayTeam,
    awayLeague
  );

  // ========== YANGI: MARKET VALUE ASOSIDA WINRATE ==========
  // Mehmon jamoaning winrate: narxdan kelib chiqadi, qimmatroq jamoa = ko'proq gol urish imkoniyati
  const awayTeamWinrate = calculateTeamWinrateFromMarketValue(awayTeam.name);
  // Winrate ni faktorga aylantirish: (winrate - 50) / 50 * 1.5 + 1.0 (YANADA KUCHAYTIRILDI: 0.8 -> 1.5)
  // 50% winrate = 1.0 faktor, 70% winrate = 1.6 faktor, 30% winrate = 0.4 faktor
  // Bu juda kuchaytirilgan versiya - winrate yana bir golga oshirish uchun
  let awayWinrateFactor = 1.0 + ((awayTeamWinrate - 50) / 50) * 1.5;

  // Agar farq 400 million yevrodan oshsa va mehmon jamoa qimmatroq bo'lsa, winrate faktorni oshirish
  if (marketValueDifference >= 400 && awayMarketValue > homeMarketValue) {
    // Winrate faktorni qo'shimcha 0.2 ga oshirish (qimmatroq jamoa uchun)
    awayWinrateFactor += 0.2;
  }

  // YAKUNIY FORMULA: Barcha faktorlarni birlashtirish (OPTIMALLASHTIRILGAN)
  // Multiplikativ qismga cheklash qo'shish (0.5 dan 1.5 gacha)
  const awayFormFactorLimited = Math.max(0.5, Math.min(1.5, awayFormFactor));
  const awayH2HFactorLimited = Math.max(0.5, Math.min(1.5, awayH2HFactor));
  const awayOpponentStrengthFactorLimited = Math.max(
    0.5,
    Math.min(1.5, awayOpponentStrengthFactor)
  );
  const awayLeagueFactorLimited = Math.max(
    0.5,
    Math.min(1.5, awayLeagueFactor)
  );
  const awayPointsGapRatioLimited = Math.max(
    0.5,
    Math.min(1.5, awayPointsGapRatio)
  );

  // Additiv qismni kuchaytirish (ko'paytiruvchilarni oshirish)
  const awayTrendBoosted = awayTrend * 1.5; // 1.5 barobar kuchaytirish
  const awayDisadvantageBoosted = awayDisadvantage * 1.5; // 1.5 barobar kuchaytirish
  const awayPlayerImpactBoosted = awayPlayerImpact * awayImpactMultiplier * 1.3; // 1.3 barobar kuchaytirish
  const homeOpponentDefenderBonusBoosted = homeOpponentDefenderBonus * 1.2; // 1.2 barobar kuchaytirish
  const awayTableMotivationBoosted = awayTableMotivation * 1.4; // 1.4 barobar kuchaytirish

  // Hujum va himoya faktorlarini qo'shish
  const awayAttackingStrengthLimited = Math.max(
    0.5,
    Math.min(1.5, awayAttackingStrength)
  );
  const homeDefensiveStrengthLimited = Math.max(
    0.5,
    Math.min(1.5, homeDefensiveStrength)
  );

  // Winrate faktorini cheklash (0.3 dan 1.7 gacha) - YANADA KUCHAYTIRILDI kengaytirildi
  // Bu kengaytirish winrate ning yana bir golga oshirish uchun juda katta ta'sirini ta'minlaydi
  const awayWinrateFactorLimited = Math.max(
    0.3,
    Math.min(1.7, awayWinrateFactor)
  );

  const awayAvgGoalsUnlimited =
    adjustedAwayBaseGoals *
      awayFormFactorLimited *
      awayH2HFactorLimited *
      awayOpponentStrengthFactorLimited *
      awayLeagueFactorLimited *
      awayPointsGapRatioLimited *
      awayAttackingStrengthLimited *
      (1.0 / homeDefensiveStrengthLimited) * // Raqib himoyasi zaif bo'lsa, ko'proq gol
      homeAttackFormPenaltyLimited * // Uy jamoaning hujum kuchliligi va formasi mehmon jamoaning gol urishini kamaytiradi
      awayWinrateFactorLimited + // Market value asosida winrate: qimmatroq jamoa = ko'proq gol
    awayTrendBoosted +
    awayDisadvantageBoosted +
    awayPlayerImpactBoosted +
    homeOpponentDefenderBonusBoosted +
    awayTableMotivationBoosted +
    homeAdvantagePenalty + // Uy afzalligi: mehmon jamoa uchun -0.15 gol
    homeTrendForAway * 0.3; // Uy jamoaning trendi mehmon jamoaning gol urishiga ta'sir qiladi

  // Realistik cheklash: 0.3 dan 3.5 gacha (futbol hisoblari odatda 0-4 orasida)
  let awayAvgGoals = Math.max(0.3, Math.min(3.5, awayAvgGoalsUnlimited));

  // ========== OB-HAVO TASIRI (Weather Impact) - AWAY TEAM ==========
  // Ob-havo haroratiga qarab gol urish ehtimolini tuzatish (faqat home jamoa shahri uchun)
  if (match.weather) {
    const weatherImpact = calculateWeatherImpact(match.weather);
    const awayAvgGoalsBeforeWeather = awayAvgGoals;
    awayAvgGoals = awayAvgGoals + weatherImpact.awayAdjustment;
    // Cheklash: 0.3 dan 3.5 gacha
    awayAvgGoals = Math.max(0.3, Math.min(3.5, awayAvgGoals));

    // Debug: Ob-havo ta'sirini ko'rsatish
    console.log(
      `🌤️ OB-HAVO AWAY: ${match.weather.city}, temp: ${
        match.weather.temp
      }°C, adjustment: ${weatherImpact.awayAdjustment.toFixed(
        2
      )}, awayAvgGoals: ${awayAvgGoalsBeforeWeather.toFixed(
        2
      )} → ${awayAvgGoals.toFixed(2)}`
    );
  }

  // ========== REFEREE TASIRI (goalModifier) - AWAY TEAM ==========
  // Referee goalModifier ni lambda (o'rtacha gol) ga qo'llash
  if (refereeData && refereeData.goalModifier) {
    const goalModifier = parseFloat(refereeData.goalModifier) || 1.0;
    const awayAvgGoalsBefore = awayAvgGoals;
    awayAvgGoals = awayAvgGoals * goalModifier;
    // Cheklash: 0.3 dan 3.5 gacha
    awayAvgGoals = Math.max(0.3, Math.min(3.5, awayAvgGoals));

    // Debug: Referee ta'sirini ko'rsatish
    console.log(
      `🔍 REFEREE AWAY: ${
        refereeData.name
      }, goalModifier: ${goalModifier}, awayAvgGoals: ${awayAvgGoalsBefore.toFixed(
        2
      )} → ${awayAvgGoals.toFixed(2)}`
    );
  } else {
    console.log(`🔍 REFEREE AWAY: Referee ma'lumotlari yo'q`, refereeData);
  }

  // ========== MARKET VALUE TAQQOSLASH: Winrate orqali (to'g'ridan-to'g'ri +3 gol o'rniga) ==========
  // MarketValue orqali to'g'ridan-to'g'ri +3 gol qo'shish o'chirildi
  // Endi winrate faktor orqali ta'sir qiladi (yuqorida homeWinrateFactorLimited va awayWinrateFactorLimited ishlatiladi)
  // Winrate yuqorilasa, lambda (o'rtacha gol) ko'payadi, natijada eng ehtimoliy gol ham ko'payadi

  // Final cheklash: gol soni 0 dan kam bo'lmasligi kerak
  homeAvgGoals = Math.max(0, homeAvgGoals);
  awayAvgGoals = Math.max(0, awayAvgGoals);

  // Calculate goal probabilities
  const homeGoalProbabilities = [];
  const awayGoalProbabilities = [];
  for (let k = 0; k <= 7; k++) {
    homeGoalProbabilities.push({
      goals: k,
      probability: poissonProbability(k, homeAvgGoals),
    });
    awayGoalProbabilities.push({
      goals: k,
      probability: poissonProbability(k, awayAvgGoals),
    });
  }

  return {
    homeAvgGoals,
    awayAvgGoals,
    homeGoalProbabilities,
    awayGoalProbabilities,
  };
}

function generateAllPossibleScores(match) {
  let scores = [];

  // Agar manual range berilgan bo'lsa, ulardan foydalanish
  if (match.homeGoalsRange && match.awayGoalsRange) {
    match.homeGoalsRange.forEach((h) => {
      match.awayGoalsRange.forEach((a) => {
        scores.push({ home: h, away: a, probability: 1 });
      });
    });
    return scores;
  }

  // Agar manual range yo'q bo'lsa, statistika asosida hisoblash
  const stats = calculateMatchStatistics(match);
  if (!stats) {
    // Agar statistika hisoblanmasa, default qiymatlar
    for (let h = 0; h <= 3; h++) {
      for (let a = 0; a <= 3; a++) {
        scores.push({ home: h, away: a, probability: 1 });
      }
    }
    return scores;
  }

  // Eng ehtimoliy gollarni topish
  let homeMostLikely = { goals: 1, probability: 0 };
  let awayMostLikely = { goals: 1, probability: 0 };

  if (stats.homeGoalProbabilities && stats.homeGoalProbabilities.length > 0) {
    homeMostLikely = stats.homeGoalProbabilities.reduce((max, current) =>
      current.probability > max.probability ? current : max
    );
  }

  if (stats.awayGoalProbabilities && stats.awayGoalProbabilities.length > 0) {
    awayMostLikely = stats.awayGoalProbabilities.reduce((max, current) =>
      current.probability > max.probability ? current : max
    );
  }

  // Eng ehtimoliy golgacha generatsiya qilish (cheklovlarsiz)
  // Eng ehtimoliy gol + 3 gacha yoki minimal 7 gacha
  const maxHomeGoals = Math.max(7, homeMostLikely.goals + 3);
  const maxAwayGoals = Math.max(7, awayMostLikely.goals + 3);

  // Eng ehtimoliy golgacha barcha kombinatsiyalarni generatsiya qilish
  // Tasodifiy render qilish uchun barcha kombinatsiyalar yaratiladi
  for (let h = 0; h <= maxHomeGoals; h++) {
    for (let a = 0; a <= maxAwayGoals; a++) {
      // Ehtimolliklarni topish (agar stats da yo'q bo'lsa, poissonProbability dan hisoblash)
      let homeProb = stats.homeGoalProbabilities.find((p) => p.goals === h);
      let awayProb = stats.awayGoalProbabilities.find((p) => p.goals === a);

      // Agar stats da yo'q bo'lsa, poissonProbability dan hisoblash (OPTIMALLASHTIRILGAN)
      if (!homeProb && h <= 7) {
        homeProb = {
          goals: h,
          probability: poissonProbability(h, stats.homeAvgGoals),
        };
      }
      if (!awayProb && a <= 7) {
        awayProb = {
          goals: a,
          probability: poissonProbability(a, stats.awayAvgGoals),
        };
      }

      if (homeProb && awayProb) {
        const combinedProbability = homeProb.probability * awayProb.probability;
        scores.push({
          home: h,
          away: a,
          probability: combinedProbability,
        });
      }
    }
  }

  // Ehtimollik bo'yicha tartiblash (yuqoridan pastga - eng yuqori ehtimollik birinchi)
  scores.sort((a, b) => b.probability - a.probability);

  // Ehtimollik bo'yicha weight qo'shish (yuqori ehtimollik = ko'proq weight) - OPTIMALLASHTIRILGAN
  // Logarifmik shkala ishlatish (kichik ehtimolliklar uchun ham weight bo'ladi)
  // Formula: weight = max(1, round(probability * 10000)) yoki logarifmik
  scores = scores.map((score) => {
    const baseWeight = Math.max(1, Math.round(score.probability * 10000)); // 0.01 -> 100, 0.1 -> 1000, 0.5 -> 5000
    // Logarifmik shkala qo'shish (kichik ehtimolliklar uchun ham weight bo'ladi)
    const logWeight = Math.max(
      1,
      Math.round(Math.log(score.probability * 1000 + 1) * 100)
    );
    // Ikkalasini birlashtirish (50% base, 50% log)
    const finalWeight = Math.max(
      1,
      Math.round(baseWeight * 0.7 + logWeight * 0.3)
    );
    return {
      ...score,
      weight: finalWeight,
    };
  });

  return scores;
}

// ================= POOL GENERATION =================
// Generate conflict-free pools for express betting
function generateMatchPools(match) {
  const stats = calculateMatchStatistics(match);
  if (!stats) {
    return {
      ExactScores: [],
      HomePool: [],
      AwayPool: [],
    };
  }

  const exactScoreChecked =
    document.getElementById("exactScoreCheckbox")?.checked ?? true;
  const ishodShotsChecked =
    document.getElementById("ishodShotsCheckbox")?.checked ?? false;

  const result = {
    ExactScores: [],
    HomePool: [],
    AwayPool: [],
  };

  // Generate exact scores if checkbox is checked
  if (exactScoreChecked) {
    const matchKey = `${match.home}-${match.away}`;
    const savedScores = selectedExactScores[matchKey];

    if (savedScores && savedScores.length > 0) {
      // Tanlangan exact scores'lardan foydalanish - tasodifiy tartiblash
      const shuffledScores = [...savedScores];
      // Fisher-Yates shuffle algoritmi
      for (let i = shuffledScores.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledScores[i], shuffledScores[j]] = [
          shuffledScores[j],
          shuffledScores[i],
        ];
      }
      result.ExactScores = shuffledScores;
    } else {
      // Agar tanlangan exact scores bo'lmasa, avtomatik generatsiya
      const scores = generateAllPossibleScores(match);
      result.ExactScores = scores.map((s) => `${s.home}:${s.away}`);
    }
  }

  // Generate pools if IshodShots is checked
  if (ishodShotsChecked) {
    const matchKey = `${match.home}-${match.away}`;
    const savedOutcomes = selectedOutcomes[matchKey];

    if (
      savedOutcomes &&
      (savedOutcomes.homePool.length > 0 || savedOutcomes.awayPool.length > 0)
    ) {
      // Tanlangan outcomes'lardan foydalanish
      result.HomePool = savedOutcomes.homePool;
      result.AwayPool = savedOutcomes.awayPool;
    } else {
      // Agar tanlangan outcomes bo'lmasa, avtomatik generatsiya
      const pools = generateConflictFreePools(match, stats);
      result.HomePool = pools.homePool;
      result.AwayPool = pools.awayPool;
    }
  }

  return result;
}

// Generate conflict-free pools based on probabilistic goals
function generateConflictFreePools(match, stats) {
  const homePool = [];
  const awayPool = [];

  // Get probabilistic exact score (most likely score from stats)
  const homeMostLikely = stats.homeGoalProbabilities?.reduce((max, current) =>
    current.probability > max.probability ? current : max
  ) || { goals: Math.round(stats.homeAvgGoals || 1.0), probability: 0.3 };

  const awayMostLikely = stats.awayGoalProbabilities?.reduce((max, current) =>
    current.probability > max.probability ? current : max
  ) || { goals: Math.round(stats.awayAvgGoals || 1.0), probability: 0.3 };

  // Exact score predictions (probabilistic)
  const homeGoalsExpected = homeMostLikely.goals;
  const awayGoalsExpected = awayMostLikely.goals;

  // Calculate probabilities based on exact score
  const homeAvgGoals = stats.homeAvgGoals || homeGoalsExpected;
  const awayAvgGoals = stats.awayAvgGoals || awayGoalsExpected;

  // Determine which team is stronger (for sorting only, not for selection)
  const homeIsStronger = homeAvgGoals > awayAvgGoals;

  // Calculate BTTS probability from exact score
  const bttsYesProb =
    homeGoalsExpected > 0 && awayGoalsExpected > 0 ? 0.7 : 0.3;
  const bttsNoProb = 1 - bttsYesProb;

  // Calculate win probabilities from exact score
  const homeWinProb =
    homeGoalsExpected > awayGoalsExpected
      ? 0.6
      : homeGoalsExpected === awayGoalsExpected
      ? 0.3
      : 0.1;
  const awayWinProb =
    awayGoalsExpected > homeGoalsExpected
      ? 0.6
      : awayGoalsExpected === homeGoalsExpected
      ? 0.3
      : 0.1;
  const drawProb = homeGoalsExpected === awayGoalsExpected ? 0.4 : 0.1;

  // Calculate first half win probabilities from exact score
  const homeFirstHalfWinProb =
    homeGoalsExpected > awayGoalsExpected
      ? homeWinProb * 0.5
      : homeWinProb * 0.3;
  const awayFirstHalfWinProb =
    awayGoalsExpected > homeGoalsExpected
      ? awayWinProb * 0.5
      : awayWinProb * 0.3;

  // Calculate team to score probabilities from exact score
  const homeToScoreProb = homeGoalsExpected > 0 ? 0.85 : 0.15;
  const awayToScoreProb = awayGoalsExpected > 0 ? 0.85 : 0.15;

  // Calculate total goals probabilities from exact score
  const totalGoals = homeGoalsExpected + awayGoalsExpected;
  // These probabilities are calculated from exact score, not averages
  const over05ProbFromExact = totalGoals > 0 ? 0.9 : 0.1;
  const over15ProbFromExact = totalGoals >= 2 ? 0.7 : 0.3;
  const over25ProbFromExact = totalGoals >= 3 ? 0.6 : 0.4;
  const under25ProbFromExact = totalGoals < 3 ? 0.6 : 0.4;
  const under35ProbFromExact = totalGoals < 4 ? 0.7 : 0.3;

  // Also calculate using Poisson for more accurate probabilities
  const over05Prob = calculateOverProbability(0.5, homeAvgGoals, awayAvgGoals);
  const over15Prob = calculateOverProbability(1.5, homeAvgGoals, awayAvgGoals);
  const over25Prob = calculateOverProbability(2.5, homeAvgGoals, awayAvgGoals);
  const under25Prob = 1 - over25Prob;
  const under35Prob =
    1 - calculateOverProbability(3.5, homeAvgGoals, awayAvgGoals);

  // 🏠 Home Pool (10 outcomes) - Uy jamoa outcomes
  const homePoolCandidates = [];

  // 1. Uy jamoa g'alabasi (1)
  homePoolCandidates.push({
    outcome: "Uy jamoa g'alabasi",
    probability: homeWinProb,
    type: "result",
    conflict: "X2",
  });

  // 2. 1X (Uy jamoa g'alabasi yoki durang)
  homePoolCandidates.push({
    outcome: "1X",
    probability: homeWinProb + drawProb,
    type: "double-chance",
    conflict: "X2",
  });

  // 3. Uy jamoa 0,5+ gol uradi
  homePoolCandidates.push({
    outcome: "Uy jamoa 0,5+ gol uradi",
    probability: homeToScoreProb,
    type: "team-goals",
  });

  // 4. Uy jamoa 1,5+ gol uradi
  const homeOver15Prob = calculateTeamOverGoalsProb(homeAvgGoals, 1.5);
  homePoolCandidates.push({
    outcome: "Uy jamoa 1,5+ gol uradi",
    probability: homeOver15Prob,
    type: "team-goals",
  });

  // 5. Uy jamoa birinchi taymda yutadi
  homePoolCandidates.push({
    outcome: "Uy jamoa birinchi taymda yutadi",
    probability: homeFirstHalfWinProb,
    type: "first-half",
  });

  // 6. Uy jamoa +0,5 handicap
  const homeHandicap05Prob = calculateHandicapProbability(
    homeAvgGoals,
    awayAvgGoals,
    0.5,
    true
  );
  homePoolCandidates.push({
    outcome: "Uy jamoa +0,5 handicap",
    probability: homeHandicap05Prob,
    type: "handicap",
  });

  // 7. Uy jamoa +1 handicap
  const homeHandicap1Prob = calculateHandicapProbability(
    homeAvgGoals,
    awayAvgGoals,
    1.0,
    true
  );
  homePoolCandidates.push({
    outcome: "Uy jamoa +1 handicap",
    probability: homeHandicap1Prob,
    type: "handicap",
  });

  // 8. Uy jamoa istalgan vaqtda gol uradi (same as 0,5+)
  homePoolCandidates.push({
    outcome: "Uy jamoa istalgan vaqtda gol uradi",
    probability: homeToScoreProb,
    type: "team-score",
  });

  // 9. Uy jamoa 0,5+ gol uradi va jami gollar 2,5 dan kam
  const homeScoreAndUnder25Prob = homeToScoreProb * under25Prob;
  homePoolCandidates.push({
    outcome: "Uy jamoa 0,5+ gol uradi va jami gollar 2,5 dan kam",
    probability: homeScoreAndUnder25Prob,
    type: "combined",
    conflict: "Over 2.5",
  });

  // 10. Uy jamoa 1,5+ gol uradi va ikkala jamoa ham gol uradi (BTTS YES)
  const homeOver15AndBTTSProb = homeOver15Prob * bttsYesProb;
  homePoolCandidates.push({
    outcome: "Uy jamoa 1,5+ gol uradi va ikkala jamoa ham gol uradi (BTTS YES)",
    probability: homeOver15AndBTTSProb,
    type: "combined",
    conflict: "BTTS NO",
  });

  // Get cards and corners statistics
  const homeTeam = teams.find((t) => t.name === match.home);
  const awayTeam = teams.find((t) => t.name === match.away);
  const homeYellowCardsAvg = calculateAverageCards(homeTeam, true);
  const awayYellowCardsAvg = calculateAverageCards(awayTeam, true);
  const homeRedCardsAvg = calculateAverageCards(homeTeam, false);
  const awayRedCardsAvg = calculateAverageCards(awayTeam, false);
  const homeCornersAvg = calculateAverageCorners(homeTeam);
  const awayCornersAvg = calculateAverageCorners(awayTeam);

  // Kartochka outcomes (Home team)
  const homeYellowCardProb = homeYellowCardsAvg >= 1 ? 0.7 : 0.3;
  const homeRedCardProb = homeRedCardsAvg >= 0.5 ? 0.4 : 0.1;
  homePoolCandidates.push({
    outcome: "Uy jamoa kamida 1 sariq kartochka",
    probability: homeYellowCardProb,
    type: "cards",
  });
  homePoolCandidates.push({
    outcome: "Uy jamoa kamida 1 qizil kartochka",
    probability: homeRedCardProb,
    type: "cards",
  });

  // Uglovoy outcomes (Home team)
  const homeMoreCornersProb = homeCornersAvg > awayCornersAvg ? 0.6 : 0.4;
  homePoolCandidates.push({
    outcome: "Uy jamoa ko'proq uglovoylar",
    probability: homeMoreCornersProb,
    type: "corners",
  });

  // Total/Under-Over outcomes (using probabilities already calculated above)
  homePoolCandidates.push({
    outcome: "Jami gollar 0,5+",
    probability: over05Prob,
    type: "total",
    conflict: "Under 0.5",
  });
  homePoolCandidates.push({
    outcome: "Jami gollar 1,5+",
    probability: over15Prob,
    type: "total",
    conflict: "Under 1.5",
  });
  homePoolCandidates.push({
    outcome: "Jami gollar 2,5+",
    probability: over25Prob,
    type: "total",
    conflict: "Under 2.5",
  });
  homePoolCandidates.push({
    outcome: "Under 2,5",
    probability: under25Prob,
    type: "total",
    conflict: "Over 2.5",
  });
  homePoolCandidates.push({
    outcome: "Under 3,5",
    probability: under35Prob,
    type: "total",
    conflict: "Over 3.5",
  });

  // Select 10 conflict-free outcomes for Home Pool (weighted by exact score)
  const selectedHomePool = selectConflictFreeOutcomesWeighted(
    homePoolCandidates,
    10,
    homeGoalsExpected
  );

  // 🏟 Away Pool (10 outcomes) - Mehmon jamoa outcomes
  const awayPoolCandidates = [];

  // 1. Mehmon jamoa g'alabasi (2)
  awayPoolCandidates.push({
    outcome: "Mehmon jamoa g'alabasi",
    probability: awayWinProb,
    type: "result",
    conflict: "1X",
  });

  // 2. X2 (Mehmon jamoa g'alabasi yoki durang)
  awayPoolCandidates.push({
    outcome: "X2",
    probability: awayWinProb + drawProb,
    type: "double-chance",
    conflict: "1X",
  });

  // 3. Mehmon jamoa 0,5+ gol uradi
  awayPoolCandidates.push({
    outcome: "Mehmon jamoa 0,5+ gol uradi",
    probability: awayToScoreProb,
    type: "team-goals",
  });

  // 4. Mehmon jamoa 1,5+ gol uradi
  const awayOver15Prob = calculateTeamOverGoalsProb(awayAvgGoals, 1.5);
  awayPoolCandidates.push({
    outcome: "Mehmon jamoa 1,5+ gol uradi",
    probability: awayOver15Prob,
    type: "team-goals",
  });

  // 5. Mehmon jamoa birinchi taymda yutadi
  awayPoolCandidates.push({
    outcome: "Mehmon jamoa birinchi taymda yutadi",
    probability: awayFirstHalfWinProb,
    type: "first-half",
  });

  // 6. Mehmon jamoa +0,5 handicap
  const awayHandicap05Prob = calculateHandicapProbability(
    homeAvgGoals,
    awayAvgGoals,
    0.5,
    false
  );
  awayPoolCandidates.push({
    outcome: "Mehmon jamoa +0,5 handicap",
    probability: awayHandicap05Prob,
    type: "handicap",
  });

  // 7. Mehmon jamoa +1 handicap
  const awayHandicap1Prob = calculateHandicapProbability(
    homeAvgGoals,
    awayAvgGoals,
    1.0,
    false
  );
  awayPoolCandidates.push({
    outcome: "Mehmon jamoa +1 handicap",
    probability: awayHandicap1Prob,
    type: "handicap",
  });

  // 8. Mehmon jamoa istalgan vaqtda gol uradi (same as 0,5+)
  awayPoolCandidates.push({
    outcome: "Mehmon jamoa istalgan vaqtda gol uradi",
    probability: awayToScoreProb,
    type: "team-score",
  });

  // 9. Mehmon jamoa 0,5+ gol uradi va jami gollar 2,5 dan kam
  const awayScoreAndUnder25Prob = awayToScoreProb * under25Prob;
  awayPoolCandidates.push({
    outcome: "Mehmon jamoa 0,5+ gol uradi va jami gollar 2,5 dan kam",
    probability: awayScoreAndUnder25Prob,
    type: "combined",
    conflict: "Over 2.5",
  });

  // 10. Mehmon jamoa 1,5+ gol uradi va ikkala jamoa ham gol uradi (BTTS YES)
  const awayOver15AndBTTSProb = awayOver15Prob * bttsYesProb;
  awayPoolCandidates.push({
    outcome:
      "Mehmon jamoa 1,5+ gol uradi va ikkala jamoa ham gol uradi (BTTS YES)",
    probability: awayOver15AndBTTSProb,
    type: "combined",
    conflict: "BTTS NO",
  });

  // Kartochka outcomes (Away team)
  const awayYellowCardProb = awayYellowCardsAvg >= 1 ? 0.7 : 0.3;
  const awayRedCardProb = awayRedCardsAvg >= 0.5 ? 0.4 : 0.1;
  awayPoolCandidates.push({
    outcome: "Mehmon jamoa kamida 1 sariq kartochka",
    probability: awayYellowCardProb,
    type: "cards",
  });
  awayPoolCandidates.push({
    outcome: "Mehmon jamoa kamida 1 qizil kartochka",
    probability: awayRedCardProb,
    type: "cards",
  });

  // Uglovoy outcomes (Away team)
  const awayMoreCornersProb = awayCornersAvg > homeCornersAvg ? 0.6 : 0.4;
  awayPoolCandidates.push({
    outcome: "Mehmon jamoa ko'proq uglovoylar",
    probability: awayMoreCornersProb,
    type: "corners",
  });

  // Total/Under-Over outcomes (using already calculated probabilities from home pool section)
  awayPoolCandidates.push({
    outcome: "Jami gollar 0,5+",
    probability: over05Prob,
    type: "total",
    conflict: "Under 0.5",
  });
  awayPoolCandidates.push({
    outcome: "Jami gollar 1,5+",
    probability: over15Prob,
    type: "total",
    conflict: "Under 1.5",
  });
  awayPoolCandidates.push({
    outcome: "Jami gollar 2,5+",
    probability: over25Prob,
    type: "total",
    conflict: "Under 2.5",
  });
  awayPoolCandidates.push({
    outcome: "Under 2,5",
    probability: under25Prob,
    type: "total",
    conflict: "Over 2.5",
  });
  awayPoolCandidates.push({
    outcome: "Under 3,5",
    probability: under35Prob,
    type: "total",
    conflict: "Over 3.5",
  });

  // Select 10 conflict-free outcomes for Away Pool (weighted by exact score)
  const selectedAwayPool = selectConflictFreeOutcomesWeighted(
    awayPoolCandidates,
    10,
    awayGoalsExpected
  );

  // Sort pools by strength - stronger team's pool outcomes first
  // If home is stronger, home pool comes first; if away is stronger, away pool comes first
  if (homeIsStronger) {
    homePool.push(...selectedHomePool);
    awayPool.push(...selectedAwayPool);
  } else {
    // Away is stronger - away pool first, home pool second
    awayPool.push(...selectedAwayPool);
    homePool.push(...selectedHomePool);
  }

  return { homePool, awayPool };
}

// Select conflict-free outcomes with weighted sampling based on exact score
function selectConflictFreeOutcomesWeighted(
  candidates,
  count,
  exactScoreGoals
) {
  const selected = [];
  const conflicts = new Set();

  // Weight outcomes based on exact score goals
  // Outcomes related to goals get higher weight if exact score matches
  const weightedCandidates = candidates.map((candidate) => {
    let weight = candidate.probability;

    // Boost weight for goal-related outcomes if exact score supports it
    if (candidate.type === "team-goals" || candidate.type === "team-score") {
      if (exactScoreGoals > 0) {
        weight *= 1.3; // Boost if team is expected to score
      }
      if (candidate.outcome.includes("1,5+") && exactScoreGoals >= 2) {
        weight *= 1.5; // Extra boost for 1.5+ if exact score is 2+
      }
    }

    // Boost for result outcomes if exact score supports win
    if (candidate.type === "result" || candidate.type === "double-chance") {
      if (candidate.outcome.includes("g'alabasi") && exactScoreGoals > 0) {
        weight *= 1.2;
      }
    }

    return { ...candidate, weight };
  });

  // Sort by weighted probability (descending)
  const sorted = [...weightedCandidates].sort((a, b) => b.weight - a.weight);

  for (const candidate of sorted) {
    if (selected.length >= count) break;

    // Check conflicts
    const hasConflict =
      conflicts.has(candidate.outcome) ||
      (candidate.conflict && conflicts.has(candidate.conflict));

    if (!hasConflict) {
      selected.push(candidate.outcome);
      conflicts.add(candidate.outcome);
      if (candidate.conflict) {
        conflicts.add(candidate.conflict);
      }
    }
  }

  // Fill remaining slots if needed (weighted random selection)
  if (selected.length < count) {
    const remaining = sorted.filter((c) => !selected.includes(c.outcome));
    const totalWeight = remaining.reduce((sum, c) => sum + c.weight, 0);

    while (selected.length < count && remaining.length > 0) {
      let random = Math.random() * totalWeight;
      for (let i = 0; i < remaining.length; i++) {
        random -= remaining[i].weight;
        if (random <= 0) {
          const selectedCandidate = remaining[i];
          const hasConflict =
            conflicts.has(selectedCandidate.outcome) ||
            (selectedCandidate.conflict &&
              conflicts.has(selectedCandidate.conflict));

          if (!hasConflict) {
            selected.push(selectedCandidate.outcome);
            conflicts.add(selectedCandidate.outcome);
            if (selectedCandidate.conflict) {
              conflicts.add(selectedCandidate.conflict);
            }
          }

          remaining.splice(i, 1);
          totalWeight -= selectedCandidate.weight;
          break;
        }
      }
    }
  }

  // Shuffle for rotation
  for (let i = selected.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [selected[i], selected[j]] = [selected[j], selected[i]];
  }

  return selected.slice(0, count);
}

// Helper functions for probability calculations
function calculateBTTSProbability(stats) {
  // Probability that both teams score
  const homeToScore = calculateTeamToScoreProb(stats.homeAvgGoals || 1.0);
  const awayToScore = calculateTeamToScoreProb(stats.awayAvgGoals || 1.0);
  return homeToScore * awayToScore;
}

function calculateTeamToScoreProb(avgGoals) {
  // Probability that team scores at least 1 goal
  return 1 - Math.exp(-avgGoals);
}

function calculateCleanSheetProb(opponentAvgGoals) {
  // Probability of clean sheet (opponent scores 0)
  return Math.exp(-opponentAvgGoals);
}

function calculateOverProbability(threshold, homeAvg, awayAvg) {
  // Simplified probability calculation for over/under
  const totalAvg = homeAvg + awayAvg;
  // Using Poisson approximation
  let prob = 0;
  for (let i = Math.floor(threshold) + 1; i <= 10; i++) {
    prob += poissonProbability(i, totalAvg);
  }
  return Math.min(0.95, Math.max(0.05, prob));
}

// Calculate average cards from last matches
function calculateAverageCards(team, isYellow) {
  if (!team || !team.l5m || team.l5m.length === 0) {
    return isYellow ? 2.0 : 0.1; // Default averages
  }

  let totalCards = 0;
  let matchCount = 0;

  team.l5m.slice(0, 5).forEach((match) => {
    const cards = isYellow
      ? (match.homeYellowCards?.length || 0) +
        (match.awayYellowCards?.length || 0)
      : (match.homeRedCards?.length || 0) + (match.awayRedCards?.length || 0);
    totalCards += cards;
    matchCount++;
  });

  return matchCount > 0 ? totalCards / matchCount : isYellow ? 2.0 : 0.1;
}

// Calculate average corners from last matches
function calculateAverageCorners(team) {
  if (!team || !team.l5m || team.l5m.length === 0) {
    return 5.0; // Default average
  }

  let totalCorners = 0;
  let matchCount = 0;

  team.l5m.slice(0, 5).forEach((match) => {
    const corners = (match.homeCorners || 0) + (match.awayCorners || 0);
    totalCorners += corners;
    matchCount++;
  });

  return matchCount > 0 ? totalCorners / matchCount : 5.0;
}

// Calculate win probability for a team
function calculateWinProbability(homeAvg, awayAvg, isHome) {
  // Simplified win probability using Poisson
  let prob = 0;
  if (isHome) {
    // Home team wins
    for (let h = 1; h <= 7; h++) {
      for (let a = 0; a < h; a++) {
        prob += poissonProbability(h, homeAvg) * poissonProbability(a, awayAvg);
      }
    }
  } else {
    // Away team wins
    for (let a = 1; a <= 7; a++) {
      for (let h = 0; h < a; h++) {
        prob += poissonProbability(h, homeAvg) * poissonProbability(a, awayAvg);
      }
    }
  }
  return Math.min(0.95, Math.max(0.05, prob));
}

// Calculate probability that team scores over N goals
function calculateTeamOverGoalsProb(avgGoals, threshold) {
  let prob = 0;
  for (let i = Math.floor(threshold) + 1; i <= 7; i++) {
    prob += poissonProbability(i, avgGoals);
  }
  return Math.min(0.95, Math.max(0.05, prob));
}

// Calculate handicap probability
function calculateHandicapProbability(homeAvg, awayAvg, handicap, isHome) {
  // Handicap: add handicap to team's goals
  if (isHome) {
    // Home team with handicap
    let prob = 0;
    for (let h = 0; h <= 7; h++) {
      for (let a = 0; a <= 7; a++) {
        if (h + handicap > a) {
          prob +=
            poissonProbability(h, homeAvg) * poissonProbability(a, awayAvg);
        }
      }
    }
    return Math.min(0.95, Math.max(0.05, prob));
  } else {
    // Away team with handicap
    let prob = 0;
    for (let h = 0; h <= 7; h++) {
      for (let a = 0; a <= 7; a++) {
        if (a + handicap > h) {
          prob +=
            poissonProbability(h, homeAvg) * poissonProbability(a, awayAvg);
        }
      }
    }
    return Math.min(0.95, Math.max(0.05, prob));
  }
}

// Weight bo'yicha tasodifiy tanlash funksiyasi
function weightedRandomSelect(weightedItems) {
  if (!weightedItems || weightedItems.length === 0) return null;

  // Barcha weightlarni yig'indisi
  const totalWeight = weightedItems.reduce(
    (sum, item) => sum + (item.weight || 1),
    0
  );

  if (totalWeight === 0) {
    // Agar weight yo'q bo'lsa, oddiy tasodifiy tanlash
    return weightedItems[Math.floor(Math.random() * weightedItems.length)];
  }

  // Tasodifiy son (0 dan totalWeight gacha)
  let random = Math.random() * totalWeight;

  // Weight bo'yicha tanlash
  for (const item of weightedItems) {
    random -= item.weight || 1;
    if (random <= 0) {
      return item;
    }
  }

  // Fallback
  return weightedItems[weightedItems.length - 1];
}

function cartesian(arr) {
  return arr.reduce(
    (a, b) => {
      let r = [];
      a.forEach((x) => {
        b.forEach((y) => r.push(x.concat([y])));
      });
      return r;
    },
    [[]]
  );
}

// Bir kuponda bir xil hisoblar takrorlanishini tekshirish funksiyasi
// Maksimal 2 ta bir xil hisob bo'lishi mumkin
function hasMoreThanTwoDuplicateScores(combination) {
  const scoreCounts = {};
  for (const score of combination) {
    const key = `${score.home}-${score.away}`;
    scoreCounts[key] = (scoreCounts[key] || 0) + 1;
    // Agar bir xil hisob 3 marta yoki undan ko'p takrorlansa, true qaytarish
    if (scoreCounts[key] > 2) {
      return true;
    }
  }
  return false;
}

// C(n,2) kombinatsiyalarni yaratish - barcha juftliklarni topish
// Masalan 5 ta match uchun: (0,1), (0,2), (0,3), (0,4), (1,2), (1,3), (1,4), (2,3), (2,4), (3,4)
function generatePairs(n) {
  const pairs = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      pairs.push([i, j]);
    }
  }
  return pairs;
}

// Stateful pairwise express generation
// MUHIM: Har bir yangi expressda AYNAN 2 TA MATCHNING isxodi o'zgaradi
// STATEFUL: Avvalgi express state'i keyingisiga uzatiladi
// Pairwise coverage: Juftliklar C(n,2) prinsipi bo'yicha
function generateCouponsSequential(validScores, maxCoupons) {
  if (validScores.length === 0) return [];
  if (validScores.length === 1) {
    // Faqat bir match bo'lsa, barcha isxodlarni qaytarish
    return validScores[0].slice(0, maxCoupons).map((score) => [score]);
  }

  const result = [];
  const seen = new Set();
  const numMatches = validScores.length;

  // Barcha juftliklarni yaratish (C(n,2)) - ALL-PAIRS
  const pairs = generatePairs(numMatches);

  // Express 1: Har bir match uchun birinchi isxod (index 0)
  const firstExpress = validScores.map((scores) => scores[0]);
  const firstKey = firstExpress
    .map((s, i) => `${i}:${s.home}-${s.away}`)
    .join(",");
  result.push([...firstExpress]);
  seen.add(firstKey);

  if (result.length >= maxCoupons) {
    return result;
  }

  // STATE: Har bir match uchun joriy isxod indexini saqlash
  // Bu state har bir yangi expressdan keyin yangilanadi
  const currentIndices = validScores.map(() => 0);

  // Juftliklar bo'yicha navbat (cyclic)
  let pairIndex = 0;
  let attemptCount = 0;
  const maxAttempts = maxCoupons * pairs.length * 100; // Infinite loopdan himoya

  while (result.length < maxCoupons && attemptCount < maxAttempts) {
    attemptCount++;

    // STATEFUL: Oldingi express state'ini olish
    const prevExpress = result[result.length - 1];

    // Yangi express yaratish - oldingi expressdan nusxa olish
    const newExpress = prevExpress.map((score) => ({ ...score }));

    // Joriy juftlikni olish (cyclic - pairs ro'yxati bo'ylab)
    const currentPair = pairs[pairIndex % pairs.length];
    const [matchIndex1, matchIndex2] = currentPair;

    // Har ikkala matchning isxodini +1 ga oshirish (modulo)
    const nextIndex1 =
      (currentIndices[matchIndex1] + 1) % validScores[matchIndex1].length;
    const nextIndex2 =
      (currentIndices[matchIndex2] + 1) % validScores[matchIndex2].length;

    // Faqat shu 2 ta matchni o'zgartirish (boshqalari mutlaqo o'zgarmaydi)
    newExpress[matchIndex1] = validScores[matchIndex1][nextIndex1];
    newExpress[matchIndex2] = validScores[matchIndex2][nextIndex2];

    // TEKSHIRISH: Aniq 2 ta match o'zgargandek tekshirish
    let changedCount = 0;
    const changedMatches = [];
    for (let i = 0; i < numMatches; i++) {
      const prevScore = prevExpress[i];
      const newScore = newExpress[i];
      if (
        prevScore.home !== newScore.home ||
        prevScore.away !== newScore.away
      ) {
        changedCount++;
        changedMatches.push(i);
      }
    }

    // QAT'IY QOIDA: Agar 2 tadan kam yoki ko'p o'zgargan bo'lsa, discard qilish
    if (changedCount !== 2) {
      // Discard - keyingi juftlikka o'tish
      pairIndex++;
      continue;
    }

    // Qo'shimcha tekshirish: faqat to'g'ri juftlik o'zgarishi kerak
    if (
      changedMatches.length !== 2 ||
      !changedMatches.includes(matchIndex1) ||
      !changedMatches.includes(matchIndex2)
    ) {
      // Noto'g'ri juftlik o'zgardi - discard
      pairIndex++;
      continue;
    }

    // Key yaratish duplikatlarni tekshirish uchun
    const newKey = newExpress
      .map((s, i) => `${i}:${s.home}-${s.away}`)
      .join(",");

    // Takrorlanmasligini tekshirish
    if (!seen.has(newKey)) {
      // State yangilash - faqat muvaffaqiyatli expressdan keyin
      currentIndices[matchIndex1] = nextIndex1;
      currentIndices[matchIndex2] = nextIndex2;

      seen.add(newKey);
      result.push(newExpress.map((score) => ({ ...score }))); // Deep copy
    }

    // Keyingi juftlikka o'tish (har iteratsiyada)
    pairIndex++;
  }

  return result;
}

// Interaktiv express yaratish funksiyasi
// Har bir express UI da interaktiv ko'rinishda yaratiladi
async function generateCouponsInteractive() {
  if (matches.length === 0) {
    console.log("matchlar tozalandi");
    return;
  }

  if (isGenerating) {
    return; // Agar allaqachon generatsiya qilinmoqda bo'lsa, to'xtatish
  }

  isGenerating = true;
  stopGeneration = false;
  couponCounter = 0;

  const container = document.getElementById("couponsContainer");
  const generateBtn = document.getElementById("generateCouponBtn");
  const stopBtn = document.getElementById("stopCouponBtn");

  // Container ni tozalash
  container.innerHTML = "";

  // Tugmalarni yangilash
  if (generateBtn) {
    generateBtn.disabled = true;
    generateBtn.style.opacity = "0.6";
    generateBtn.style.cursor = "not-allowed";
  }
  if (stopBtn) {
    stopBtn.style.display = "inline-block";
  }

  try {
    // validScores ni olish (generateCoupons funksiyasidan)
    const exactScoreChecked =
      document.getElementById("exactScoreCheckbox")?.checked ?? true;
    const ishodShotsChecked =
      document.getElementById("ishodShotsCheckbox")?.checked ?? false;

    let allScores;
    if (ishodShotsChecked) {
      const allPools = matches.map((m) => generateMatchPools(m));
      allScores = allPools.map((pool, index) => {
        if (exactScoreChecked && pool.ExactScores.length > 0) {
          return pool.ExactScores.map((score) => {
            const [home, away] = score.split(":");
            return {
              home: parseInt(home),
              away: parseInt(away),
              probability: 1,
              isPool: false,
            };
          });
        } else {
          const matchData = matches[index];
          const matchStats = calculateMatchStatistics(matchData);
          const homeIsStronger =
            matchStats &&
            (matchStats.homeAvgGoals || 0) > (matchStats.awayAvgGoals || 0);
          const poolOutcomes = [];
          if (homeIsStronger) {
            pool.HomePool.forEach((outcome) => {
              poolOutcomes.push({
                outcome,
                probability: 0.5,
                isPool: true,
                poolType: "home",
                matchIndex: index,
              });
            });
            pool.AwayPool.forEach((outcome) => {
              poolOutcomes.push({
                outcome,
                probability: 0.5,
                isPool: true,
                poolType: "away",
                matchIndex: index,
              });
            });
          } else {
            pool.AwayPool.forEach((outcome) => {
              poolOutcomes.push({
                outcome,
                probability: 0.5,
                isPool: true,
                poolType: "away",
                matchIndex: index,
              });
            });
            pool.HomePool.forEach((outcome) => {
              poolOutcomes.push({
                outcome,
                probability: 0.5,
                isPool: true,
                poolType: "home",
                matchIndex: index,
              });
            });
          }
          return poolOutcomes;
        }
      });
    } else {
      allScores = matches.map((m) => {
        const matchKey = `${m.home}-${m.away}`;
        const savedScores = selectedExactScores[matchKey];
        if (savedScores && savedScores.length > 0) {
          return savedScores.map((score) => {
            const [home, away] = score.split(":");
            return {
              home: parseInt(home),
              away: parseInt(away),
              probability: 1,
              weight: 1,
            };
          });
        } else {
          return generateAllPossibleScores(m);
        }
      });
    }

    const validScores = allScores.filter((scores) => scores.length > 0);
    if (validScores.length === 0) {
      showErrorMessage(
        "⚠️ Hech qanday hisoblar yaratib bo'lmadi. Iltimos, statistikani tekshiring."
      );
      return;
    }

    // Global o'zgaruvchilarni saqlash
    validScoresGlobal = validScores;
    const numMatches = validScores.length;
    pairsGlobal = generatePairs(numMatches);
    currentIndicesGlobal = validScores.map(() => 0);
    pairIndexGlobal = 0;
    seenGlobal = new Set();
    currentCouponState = null;

    // Birinchi expressni yaratish
    const firstExpress = validScores.map((scores) => scores[0]);
    const firstKey = firstExpress
      .map((s, i) => `${i}:${s.home}-${s.away}`)
      .join(",");
    seenGlobal.add(firstKey);
    currentCouponState = firstExpress.map((score) => ({ ...score }));

    // Birinchi expressni ko'rsatish
    couponCounter++;
    const firstCouponId = generateUniqueCouponId();
    const firstHtml = renderCoupon(
      currentCouponState,
      couponCounter,
      firstCouponId,
      null
    );
    container.innerHTML = firstHtml;
    setupCouponSelectionListeners();

    // Global saqlash
    window.allCouponsData = [
      {
        coupon: currentCouponState,
        couponId: firstCouponId,
        index: couponCounter,
      },
    ];

    // Keyingi expresslarni interaktiv yaratish
    const MAX_COUPONS = 500;
    while (!stopGeneration && couponCounter < MAX_COUPONS) {
      await generateNextExpressInteractive();
      if (stopGeneration) break;
      await new Promise((resolve) => setTimeout(resolve, 100)); // Kichik kechikish
    }
  } catch (error) {
    console.error("Interaktiv express yaratishda xatolik:", error);
    showErrorMessage("❌ Express yaratishda xatolik yuz berdi.");
  } finally {
    isGenerating = false;
    if (generateBtn) {
      generateBtn.disabled = false;
      generateBtn.style.opacity = "1";
      generateBtn.style.cursor = "pointer";
    }
    if (stopBtn) {
      stopBtn.style.display = "none";
    }
  }
}

// Keyingi expressni interaktiv yaratish
async function generateNextExpressInteractive() {
  if (!validScoresGlobal || !currentCouponState) return null;

  const container = document.getElementById("couponsContainer");
  const numMatches = validScoresGlobal.length;
  const maxAttempts = pairsGlobal.length * 100;

  // Oldingi expressni kopyalash
  const prevExpress = currentCouponState.map((score) => ({ ...score }));

  // Express elementini topish (oxirgi express)
  const couponElements = container.querySelectorAll(".coupon");
  const lastCouponElement = couponElements[couponElements.length - 1];

  // Yangi express elementini yaratish (kopya sifatida)
  const newCouponId = generateUniqueCouponId();
  couponCounter++;

  // Yangi expressni DOM ga qo'shish (kopya sifatida)
  const tempHtml = renderCoupon(
    prevExpress,
    couponCounter,
    newCouponId,
    prevExpress
  );
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = tempHtml;
  const newCouponElement = tempDiv.firstElementChild;
  container.appendChild(newCouponElement);
  setupCouponSelectionListeners();

  // Juftliklar ro'yxatidan bir juftlikni tanlash (cyclic)
  let attempts = 0;
  let foundValidPair = false;
  let selectedPair = null;

  while (!foundValidPair && attempts < maxAttempts) {
    attempts++;
    const currentPair = pairsGlobal[pairIndexGlobal % pairsGlobal.length];
    const [matchIndex1, matchIndex2] = currentPair;

    // Bu juftlik uchun yangi isxodlarni hisoblash
    const nextIndex1 =
      (currentIndicesGlobal[matchIndex1] + 1) %
      validScoresGlobal[matchIndex1].length;
    const nextIndex2 =
      (currentIndicesGlobal[matchIndex2] + 1) %
      validScoresGlobal[matchIndex2].length;

    // Test qilish: bu kombinatsiya duplikat bo'lishi mumkinmi?
    const testExpress = prevExpress.map((score) => ({ ...score }));
    testExpress[matchIndex1] = validScoresGlobal[matchIndex1][nextIndex1];
    testExpress[matchIndex2] = validScoresGlobal[matchIndex2][nextIndex2];

    const testKey = testExpress
      .map((s, i) => `${i}:${s.home}-${s.away}`)
      .join(",");

    if (!seenGlobal.has(testKey)) {
      // Bu juftlik yaroqli
      selectedPair = [matchIndex1, matchIndex2];
      foundValidPair = true;
    } else {
      // Keyingi juftlikka o'tish
      pairIndexGlobal++;
    }
  }

  if (!foundValidPair) {
    // Hech qanday yaroqli juftlik topilmadi
    container.removeChild(newCouponElement);
    couponCounter--;
    return null;
  }

  // Visual animatsiya: matchlar orqa fonlari random yurib turadi
  const teamRows = newCouponElement.querySelectorAll(".team-row");
  const matchIndices = Array.from({ length: numMatches }, (_, i) => i);

  // Random animatsiya vaqtida matchlar random yurib turadi
  const animationDuration = 1000; // 1 soniya
  const animationSteps = 20;
  const stepDuration = animationDuration / animationSteps;
  let currentHighlighted = [];

  for (let step = 0; step < animationSteps; step++) {
    if (stopGeneration) break;

    // Barcha matchlarni tozalash
    teamRows.forEach((row, index) => {
      row.style.backgroundColor = "";
      row.style.borderLeft = "";
    });

    // Random 2 ta match tanlash va highlight qilish (animatsiya uchun)
    const shuffled = [...matchIndices].sort(() => Math.random() - 0.5);
    currentHighlighted = shuffled.slice(0, 2);

    currentHighlighted.forEach((matchIndex) => {
      if (teamRows[matchIndex]) {
        teamRows[matchIndex].style.backgroundColor = "#fff3cd";
        teamRows[matchIndex].style.borderLeft = "3px solid #ffc107";
        teamRows[matchIndex].style.transition = "all 0.1s ease";
      }
    });

    await new Promise((resolve) => setTimeout(resolve, stepDuration));
  }

  if (stopGeneration) {
    container.removeChild(newCouponElement);
    couponCounter--;
    return null;
  }

  // Tanlangan 2 ta matchni aniq highlight qilish (real juftlik)
  // selectedPair allaqachon tanlangan
  teamRows.forEach((row, index) => {
    if (selectedPair.includes(index)) {
      row.style.backgroundColor = "#e8f5e9";
      row.style.borderLeft = "3px solid #4caf50";
    } else {
      row.style.backgroundColor = "";
      row.style.borderLeft = "";
    }
  });

  // Tanlangan juftlikni highlight qilish
  const [matchIndex1, matchIndex2] = selectedPair;
  teamRows.forEach((row, index) => {
    if (selectedPair.includes(index)) {
      row.style.backgroundColor = "#e8f5e9";
      row.style.borderLeft = "3px solid #4caf50";
    } else {
      row.style.backgroundColor = "";
      row.style.borderLeft = "";
    }
  });

  await new Promise((resolve) => setTimeout(resolve, 200)); // Kichik kechikish

  // 2 ta matchning isxodlarini o'zgartirish
  const nextIndex1 =
    (currentIndicesGlobal[matchIndex1] + 1) %
    validScoresGlobal[matchIndex1].length;
  const nextIndex2 =
    (currentIndicesGlobal[matchIndex2] + 1) %
    validScoresGlobal[matchIndex2].length;

  // Yangi expressni yaratish
  const newExpress = prevExpress.map((score) => ({ ...score }));
  newExpress[matchIndex1] = validScoresGlobal[matchIndex1][nextIndex1];
  newExpress[matchIndex2] = validScoresGlobal[matchIndex2][nextIndex2];

  // Duplikatlarni tekshirish
  const newKey = newExpress.map((s, i) => `${i}:${s.home}-${s.away}`).join(",");

  if (!seenGlobal.has(newKey)) {
    // State yangilash
    currentIndicesGlobal[matchIndex1] = nextIndex1;
    currentIndicesGlobal[matchIndex2] = nextIndex2;
    seenGlobal.add(newKey);
    currentCouponState = newExpress.map((score) => ({ ...score }));

    // Expressni yangilash (oldingi isxodlarni ko'rsatish bilan)
    const updatedHtml = renderCoupon(
      newExpress,
      couponCounter,
      newCouponId,
      prevExpress
    );
    newCouponElement.outerHTML = updatedHtml;
    setupCouponSelectionListeners();

    // Global saqlash
    if (!window.allCouponsData) window.allCouponsData = [];
    window.allCouponsData.push({
      coupon: newExpress,
      couponId: newCouponId,
      index: couponCounter,
    });

    return newExpress;
  } else {
    // Duplikat - bu bo'lishi kerak emas, lekin xavfsizlik uchun
    container.removeChild(newCouponElement);
    couponCounter--;
    pairIndexGlobal++;
    return null;
  }
}

// Optimallashtirilgan: Ko'p kombinatsiya bo'lsa, faqat kerakli miqdorini yaratish
// Bu funksiya cartesian product usuli bilan barcha kombinatsiyalarni ketma-ket yaratadi
// Har bir express kuponda har bir match isxodi tanlangan isxodlar bo'yicha ketma-ket almashtiriladi
// Bir xil kombinatsiyalar ketma-ket takrorlanmaydi
function generateCouponsLazy(validScores, maxCoupons) {
  if (validScores.length === 0) return [];
  if (validScores.length === 1) {
    // Faqat bir match bo'lsa, barcha isxodlarni qaytarish
    return validScores[0].slice(0, maxCoupons).map((score) => [score]);
  }

  // Barcha kombinatsiyalarni ketma-ket yaratish (cartesian product)
  // Har bir match isxodi tanlangan isxodlar bo'yicha ketma-ket almashtiriladi
  // Masalan, 3 ta match va har birida 3 ta isxod bo'lsa:
  // Express 1: Match1-isxod1, Match2-isxod1, Match3-isxod1 (indices: [0,0,0])
  // Express 2: Match1-isxod1, Match2-isxod1, Match3-isxod2 (indices: [0,0,1])
  // Express 3: Match1-isxod1, Match2-isxod1, Match3-isxod3 (indices: [0,0,2])
  // Express 4: Match1-isxod1, Match2-isxod2, Match3-isxod1 (indices: [0,1,0])
  // Express 5: Match1-isxod1, Match2-isxod2, Match3-isxod2 (indices: [0,1,1])
  // Express 6: Match1-isxod1, Match2-isxod2, Match3-isxod3 (indices: [0,1,2])
  // va hokazo...
  // Har bir express kuponda har bir match isxodi tanlangan isxodlar bo'yicha ketma-ket almashtiriladi
  const result = [];
  const seen = new Set(); // Duplikatlarni tekshirish uchun

  // Har bir match uchun indexlarni yaratish (barcha 0 dan boshlanadi)
  const indices = validScores.map(() => 0);
  const maxIndices = validScores.map((scores) => scores.length);

  // Kombinatsiyalarni ketma-ket yaratish (cartesian product - odometer usuli)
  // Har bir match isxodi ketma-ket almashtiriladi
  while (result.length < maxCoupons) {
    const combination = [];
    let combinationKey = "";
    let isValid = true;

    // Har bir match uchun joriy indexdan score olish
    for (let i = 0; i < validScores.length; i++) {
      if (indices[i] >= maxIndices[i]) {
        isValid = false;
        break;
      }
      const score = validScores[i][indices[i]];
      combination.push(score);
      // Key yaratish duplikatlarni tekshirish uchun (match index bilan)
      combinationKey += `${i}:${score.home}-${score.away},`;
    }

    // Agar kombinatsiya to'liq bo'lsa va duplikat bo'lmasa, qo'shish
    if (
      isValid &&
      combination.length === validScores.length &&
      !seen.has(combinationKey)
    ) {
      // Ketma-ket takrorlanuvchi kombinatsiyalarni tekshirish
      // Oxirgi kombinatsiya bilan solishtirish
      let shouldAdd = true;
      if (result.length > 0) {
        const lastCombination = result[result.length - 1];
        let isSameAsLast = true;
        for (let i = 0; i < combination.length; i++) {
          if (
            combination[i].home !== lastCombination[i].home ||
            combination[i].away !== lastCombination[i].away
          ) {
            isSameAsLast = false;
            break;
          }
        }

        // Agar kombinatsiya oxirgi kombinatsiya bilan bir xil bo'lsa, qo'shmaslik
        if (isSameAsLast) {
          shouldAdd = false;
        }
      }

      // Agar kombinatsiya qo'shish kerak bo'lsa, qo'shish
      if (shouldAdd) {
        seen.add(combinationKey);
        result.push([...combination]); // Copy qilish
      }
    }

    // Keyingi kombinatsiyaga o'tish (odometer usuli - oxirgi matchdan boshlab)
    // Bu usul barcha kombinatsiyalarni ketma-ket yaratadi
    // Oxirgi match isxodi birinchi o'zgaradi, keyin oldingi matchlar
    // Masalan: [0,0,0] -> [0,0,1] -> [0,0,2] -> [0,1,0] -> [0,1,1] -> [0,1,2] -> ...
    let carry = 1;
    for (let i = validScores.length - 1; i >= 0 && carry > 0; i--) {
      indices[i] += carry;
      if (indices[i] >= maxIndices[i]) {
        indices[i] = 0;
        carry = 1; // Keyingi matchga o'tish (oldinga)
      } else {
        carry = 0; // To'xtatish
      }
    }

    // Agar barcha kombinatsiyalar tugagan bo'lsa (barcha indexlar 0 ga qaytdi), to'xtatish
    if (carry > 0) {
      break;
    }
  }

  return result;
}

// Unikal ID yaratish funksiyasi
function generateUniqueCouponId() {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 9);
  return `EXP-${timestamp}-${random}`.toUpperCase();
}

function renderCoupon(coupon, num, couponId = null, prevCoupon = null) {
  // Agar ID berilmagan bo'lsa, yangi yaratish
  if (!couponId) {
    couponId = generateUniqueCouponId();
  }

  // O'zgargan matchlarni aniqlash
  const changedMatches = new Set();
  if (prevCoupon && prevCoupon.length === coupon.length) {
    for (let i = 0; i < coupon.length; i++) {
      const prevScore = prevCoupon[i];
      const currentScore = coupon[i];

      // Exact score tekshirish
      if (
        prevScore &&
        currentScore &&
        !prevScore.isPool &&
        !currentScore.isPool
      ) {
        const prevHome =
          prevScore.home !== undefined
            ? prevScore.home
            : prevScore[0] !== undefined
            ? prevScore[0]
            : 0;
        const prevAway =
          prevScore.away !== undefined
            ? prevScore.away
            : prevScore[1] !== undefined
            ? prevScore[1]
            : 0;
        const currHome =
          currentScore.home !== undefined
            ? currentScore.home
            : currentScore[0] !== undefined
            ? currentScore[0]
            : 0;
        const currAway =
          currentScore.away !== undefined
            ? currentScore.away
            : currentScore[1] !== undefined
            ? currentScore[1]
            : 0;

        if (prevHome !== currHome || prevAway !== currAway) {
          changedMatches.add(i);
        }
      } else if (
        prevScore &&
        currentScore &&
        prevScore.isPool !== currentScore.isPool
      ) {
        // Pool va exact score o'rtasida o'zgarish
        changedMatches.add(i);
      } else if (
        prevScore &&
        currentScore &&
        prevScore.isPool &&
        currentScore.isPool
      ) {
        // Ikkalasi ham pool - outcome'ni solishtirish
        if (prevScore.outcome !== currentScore.outcome) {
          changedMatches.add(i);
        }
      }
    }
  }

  let html = `<div class="coupon" data-coupon-id="${couponId}">
    <div class="coupon-header">
      <h3>Express ${num}</h3>
      <div class="coupon-checkbox">
        <input type="checkbox" id="coupon-${couponId}" class="coupon-select-checkbox" data-coupon-id="${couponId}">
        <label for="coupon-${couponId}" class="coupon-checkbox-label">✓</label>
      </div>
    </div>
    <div class="coupon-id-display">ID: ${couponId}</div>`;

  // Matchlar tartibini saqlab qolish - faqat tanlangan aniq hisoblar tasodifiy tartiblanadi
  // Matchlar tartibi buzilmasligi kerak, faqat scores tasodifiy tartiblanadi
  coupon.forEach((m, matchIndex) => {
    const matchData = matches[matchIndex];

    if (!matchData) {
      console.warn("Match data not found for index:", matchIndex);
      return;
    }

    // Bu match o'zgarganmi?
    const isChanged = changedMatches.has(matchIndex);
    const rowStyle = isChanged
      ? 'style="background-color: #e8f5e9; border-left: 3px solid #4caf50; padding: 8px;"'
      : "";

    // Check if this is a pool outcome or exact score
    if (m && m.isPool && m.outcome) {
      // Render pool outcome
      html += `
        <div class="team-row pool-outcome" ${rowStyle}>
          <img src="${matchData.homeLogo}" class="team-logo"/>
          <span style="font-weight: 500;">${matchData.home}</span>
          <strong class="pool-outcome-text" style="color: #4caf50; font-size: 14px; padding: 0 10px;">${m.outcome}</strong>
          <span style="font-weight: 500;">${matchData.away}</span>
          <img src="${matchData.awayLogo}" class="team-logo"/>
        </div>
      `;
    } else {
      // Render exact score
      let homeClass = "",
        awayClass = "",
        scoreClass = "";

      // G'alaba, durang va mag'lubiyatni hisoblash
      const homeGoals =
        m.home !== undefined ? m.home : m[0] !== undefined ? m[0] : 0;
      const awayGoals =
        m.away !== undefined ? m.away : m[1] !== undefined ? m[1] : 0;

      if (homeGoals > awayGoals) {
        homeClass = "team-win";
        awayClass = "team-lose";
        scoreClass = "score-win";
      } else if (homeGoals < awayGoals) {
        homeClass = "team-lose";
        awayClass = "team-win";
        scoreClass = "score-lose";
      } else {
        homeClass = "team-draw";
        awayClass = "team-draw";
        scoreClass = "score-draw";
      }

      // Oldingi isxodni topish (qavs ichida ko'rsatish uchun)
      let prevScoreText = "";
      if (isChanged && prevCoupon && prevCoupon[matchIndex]) {
        const prevScore = prevCoupon[matchIndex];
        if (!prevScore.isPool) {
          const prevHome =
            prevScore.home !== undefined
              ? prevScore.home
              : prevScore[0] !== undefined
              ? prevScore[0]
              : 0;
          const prevAway =
            prevScore.away !== undefined
              ? prevScore.away
              : prevScore[1] !== undefined
              ? prevScore[1]
              : 0;
          prevScoreText = ` <span style="font-size: 0.85em; color: #666; font-weight: normal;">(${prevHome}:${prevAway})</span>`;
        }
      }

      html += `
        <div class="team-row" ${rowStyle}>
          <img src="${matchData.homeLogo}" class="team-logo"/>
          <span class="${homeClass}">${matchData.home}</span>
          <strong class="${scoreClass}">${homeGoals}:${awayGoals}${prevScoreText}</strong>
          <span class="${awayClass}">${matchData.away}</span>
          <img src="${matchData.awayLogo}" class="team-logo"/>
        </div>
      `;
    }
  });

  html += `</div></div>`;
  return html;
}

// ================= COUPON SELECTION =================
function setupCouponSelectionListeners() {
  const checkboxes = document.querySelectorAll(".coupon-select-checkbox");

  checkboxes.forEach((checkbox) => {
    checkbox.addEventListener("change", function () {
      const couponId = this.getAttribute("data-coupon-id");
      const couponElement = this.closest(".coupon");

      if (this.checked) {
        couponElement.classList.add("coupon-selected");
        saveSelectedCoupon(couponId);
      } else {
        couponElement.classList.remove("coupon-selected");
        removeSelectedCoupon(couponId);
      }
    });
  });
}

// Tanlangan kuponlarni saqlash
let selectedCoupons = [];

function saveSelectedCoupon(couponId) {
  if (!selectedCoupons.includes(couponId)) {
    selectedCoupons.push(couponId);
  }
  updateSelectedCouponsCount();
  console.log("Tanlangan kuponlar:", selectedCoupons);
}

// Tanlangan kuponlar sonini yangilash
function updateSelectedCouponsCount() {
  const countElement = document.getElementById("selectedCouponsCount");
  if (countElement) {
    countElement.textContent = selectedCoupons.length;
  }
}

// Saqlash tugmasi event listener
function setupSaveCouponsButton() {
  const saveBtn = document.getElementById("saveSelectedCouponsBtn");
  if (saveBtn) {
    saveBtn.addEventListener("click", async () => {
      await saveAllSelectedCoupons();
    });
  }
}

// Barcha tanlangan kuponlarni saqlash
async function saveAllSelectedCoupons() {
  if (selectedCoupons.length === 0) {
    showErrorMessage("⚠️ Iltimos, saqlash uchun kamida bitta kupon tanlang!");
    return;
  }

  try {
    // Agar foydalanuvchi ro'yxatdan o'tmagan bo'lsa, avtomatik ro'yxatdan o'tkazish
    if (!currentUser || !currentUser.chatId) {
      // Telegram Web App orqali foydalanuvchi ma'lumotlarini olish
      if (window.Telegram && window.Telegram.WebApp) {
        const tg = window.Telegram.WebApp;
        const initData = tg.initDataUnsafe;

        if (initData && initData.user) {
          // Telegram orqali ro'yxatdan o'tish
          const registerResponse = await fetch("/api/telegram", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              telegramAuthData: initData.user,
            }),
          });

          if (registerResponse.ok) {
            let registerData;
            try {
              const responseText = await registerResponse.text();
              if (responseText) {
                registerData = JSON.parse(responseText);
              } else {
                throw new Error("Bo'sh javob");
              }
            } catch (parseError) {
              console.error("JSON parsing xatolik:", parseError);
              showErrorMessage(
                "❌ Serverdan noto'g'ri javob keldi. Iltimos, qaytadan urinib ko'ring."
              );
              return;
            }

            if (registerData && registerData.user) {
              currentUser = registerData.user;

              // Foydalanuvchi ma'lumotlarini localStorage'ga saqlash
              saveUserToStorage(currentUser);

              displayUserInfo(currentUser);
              console.log(
                "Foydalanuvchi avtomatik ro'yxatdan o'tdi:",
                currentUser
              );
            } else {
              showErrorMessage(
                "❌ Serverdan noto'g'ri ma'lumot keldi. Iltimos, qaytadan urinib ko'ring."
              );
              return;
            }
          } else {
            let errorMessage = "Noma'lum xatolik";
            try {
              const errorText = await registerResponse.text();
              if (errorText) {
                const errorData = JSON.parse(errorText);
                errorMessage = errorData.message || errorMessage;
              }
            } catch (parseError) {
              console.error("Error response parsing xatolik:", parseError);
              errorMessage = `Server xatolik: ${registerResponse.status} ${registerResponse.statusText}`;
            }
            showErrorMessage(`❌ Ro'yxatdan o'tishda xatolik: ${errorMessage}`);
            return;
          }
        } else {
          // Telegram Web App ma'lumotlari topilmadi - qo'lda kiritish modalini ochish
          await showRegistrationModal();
          if (!currentUser || !currentUser.chatId) {
            return; // Foydalanuvchi ro'yxatdan o'tmadi
          }
        }
      } else {
        // Telegram Web App mavjud emas - qo'lda kiritish modalini ochish
        await showRegistrationModal();
        if (!currentUser || !currentUser.chatId) {
          return; // Foydalanuvchi ro'yxatdan o'tmadi
        }
      }
    }

    // Barcha tanlangan kuponlarni saqlash
    const saveBtn = document.getElementById("saveSelectedCouponsBtn");
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerHTML = "💾 Saqlanmoqda...";
    }

    let savedCount = 0;
    let errorCount = 0;

    for (const couponId of selectedCoupons) {
      try {
        // Kupon ma'lumotlarini topish
        const couponData = window.allCouponsData?.find(
          (c) => c.couponId === couponId
        );

        if (couponData) {
          // Match ma'lumotlarini tayyorlash
          const matchesData = couponData.coupon.map((score, index) => ({
            homeTeam: matches[index].home,
            awayTeam: matches[index].away,
            homeLogo: matches[index].homeLogo,
            awayLogo: matches[index].awayLogo,
            predictedScore: {
              home: score.home || score[0] || 0,
              away: score.away || score[1] || 0,
            },
          }));

          const response = await fetch("/api/users", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              chatId: currentUser.chatId,
              action: "addCoupon",
              couponData: {
                couponId: couponId,
                matches: matchesData,
              },
            }),
          });

          if (response.ok) {
            savedCount++;
            const responseData = await response.json();
            console.log("Kupon MongoDB ga saqlandi:", couponId);
            console.log("Server javobi:", responseData.message);

            // Botga xabar yuborilganligini log qilish
            if (
              responseData.message &&
              responseData.message.includes("muvaffaqiyatli")
            ) {
              console.log(`Botga xabar yuborilmoqda: ${couponId}`);
            }
          } else {
            errorCount++;
            const errorText = await response.text();
            console.error("Kupon saqlashda xatolik:", errorText);
          }
        }
      } catch (error) {
        errorCount++;
        console.error("Kupon saqlashda xatolik:", error);
      }
    }

    // Natijani ko'rsatish
    if (saveBtn) {
      if (savedCount > 0) {
        // Kuponlar muvaffaqiyatli saqlangan
        saveBtn.innerHTML = `✅ ${savedCount} ta kupon saqlandi!`;
        saveBtn.style.background =
          "linear-gradient(135deg, #4caf50 0%, #66bb6a 100%)";

        // Tanlangan kuponlarni tozalash
        clearSelectedCoupons();

        // Botga xabar yuborilishini kutish (backend avtomatik yuboradi)
        console.log("Kuponlar saqlandi, botga xabar yuborilmoqda...");

        // Kuponlar container'ini tozalash va yashirish
        const couponsContainer = document.getElementById("couponsContainer");
        if (couponsContainer) {
          couponsContainer.innerHTML = "";
          couponsContainer.style.display = "none";
          console.log("Kuponlar container'i tozalandi va yashirildi");
        }

        // allCouponsData ni tozalash
        if (window.allCouponsData) {
          window.allCouponsData = [];
        }

        setTimeout(() => {
          saveBtn.innerHTML = `💾 Tanlangan kuponlarni saqlash (<span id="selectedCouponsCount">0</span>)`;
          saveBtn.style.background = "";
          saveBtn.disabled = false;
          updateSelectedCouponsCount();
        }, 3000);
      } else {
        saveBtn.innerHTML = "❌ Xatolik yuz berdi";
        saveBtn.disabled = false;
      }
    }

    if (savedCount > 0) {
      showSuccessMessage(
        `${savedCount} ta kupon muvaffaqiyatli saqlandi! Botga xabar yuborildi.`
      );
    }
    if (errorCount > 0) {
      showErrorMessage(
        `⚠️ ${errorCount} ta kupon saqlashda xatolik yuz berdi.`
      );
    }
  } catch (error) {
    console.error("Kuponlarni saqlashda xatolik:", error);
    showErrorMessage(
      "❌ Kuponlarni saqlashda xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring."
    );

    const saveBtn = document.getElementById("saveSelectedCouponsBtn");
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = `💾 Tanlangan kuponlarni saqlash (<span id="selectedCouponsCount">${selectedCoupons.length}</span>)`;
      updateSelectedCouponsCount();
    }
  }
}

function removeSelectedCoupon(couponId) {
  selectedCoupons = selectedCoupons.filter((id) => id !== couponId);
  updateSelectedCouponsCount();
  console.log("Tanlangan kuponlar:", selectedCoupons);
}

// Tanlangan kuponlarni tozalash va checkboxlarni unchecked qilish
function clearSelectedCoupons() {
  // Barcha checkboxlarni unchecked qilish
  const checkboxes = document.querySelectorAll(".coupon-select-checkbox");
  checkboxes.forEach((checkbox) => {
    if (checkbox.checked) {
      checkbox.checked = false;
      const couponElement = checkbox.closest(".coupon");
      if (couponElement) {
        couponElement.classList.remove("coupon-selected");
      }
    }
  });

  // Tanlangan kuponlar ro'yxatini tozalash
  selectedCoupons = [];
  updateSelectedCouponsCount();

  console.log("Tanlangan kuponlar tozalandi");
}

// Ro'yxatdan o'tish modalini ko'rsatish
async function showRegistrationModal() {
  return new Promise((resolve) => {
    const modal = document.getElementById("registrationModal");
    const form = document.getElementById("registrationForm");
    const closeBtn = document.getElementById("closeRegistrationModal");

    if (!modal || !form) {
      resolve(false);
      return;
    }

    // Modalni ko'rsatish
    modal.style.display = "block";

    // Modal yopish funksiyasi
    const closeModal = () => {
      modal.style.display = "none";
      form.removeEventListener("submit", handleSubmit);
      if (closeBtn) {
        closeBtn.removeEventListener("click", closeModal);
      }
      window.removeEventListener("click", outsideClick);
    };

    // Tashqariga bosilganda yopish
    const outsideClick = (e) => {
      if (e.target === modal) {
        closeModal();
        resolve(false);
      }
    };

    window.addEventListener("click", outsideClick);

    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        closeModal();
        resolve(false);
      });
    }

    // Form submit handler
    const handleSubmit = async (e) => {
      e.preventDefault();

      const chatId = document.getElementById("chatIdInput")?.value.trim();
      const username = document.getElementById("usernameInput")?.value.trim();

      if (!chatId) {
        showErrorMessage("⚠️ Chat ID kiritish majburiy!");
        return;
      }

      try {
        // Ro'yxatdan o'tish
        const response = await fetch("/api/users", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chatId: chatId,
            username: username || null,
            action: "register",
          }),
        });

        if (response.ok) {
          let data;
          try {
            const responseText = await response.text();
            if (responseText) {
              data = JSON.parse(responseText);
            } else {
              throw new Error("Bo'sh javob");
            }
          } catch (parseError) {
            console.error("JSON parsing xatolik:", parseError);
            showErrorMessage(
              "❌ Serverdan noto'g'ri javob keldi. Iltimos, qaytadan urinib ko'ring."
            );
            return;
          }

          if (data && data.user) {
            currentUser = {
              chatId: data.user.chatId,
              username: data.user.username,
            };

            // Foydalanuvchi ma'lumotlarini localStorage'ga saqlash
            saveUserToStorage(currentUser);

            displayUserInfo(currentUser);
            closeModal();
            showSuccessMessage("Muvaffaqiyatli ro'yxatdan o'tdingiz!");
            resolve(true);
          } else {
            showErrorMessage(
              "❌ Serverdan noto'g'ri ma'lumot keldi. Iltimos, qaytadan urinib ko'ring."
            );
          }
        } else {
          let errorMessage = "Noma'lum xatolik";
          try {
            const errorText = await response.text();
            console.log("Error response text:", errorText);

            if (errorText) {
              // JSON formatida bo'lishi mumkinligini tekshirish
              if (errorText.trim().startsWith("{")) {
                try {
                  const errorData = JSON.parse(errorText);
                  errorMessage =
                    errorData.message || errorData.error || errorMessage;
                } catch (jsonError) {
                  // JSON emas, oddiy text
                  errorMessage = errorText.substring(0, 200); // Birinchi 200 belgi
                }
              } else {
                // Oddiy text formatida
                errorMessage = errorText.substring(0, 200); // Birinchi 200 belgi
              }
            }
          } catch (parseError) {
            console.error("Error response parsing xatolik:", parseError);
            errorMessage = `Server xatolik: ${response.status} ${response.statusText}`;
          }
          showErrorMessage(`❌ Ro'yxatdan o'tishda xatolik: ${errorMessage}`);
        }
      } catch (error) {
        console.error("Ro'yxatdan o'tishda xatolik:", error);
        showErrorMessage(
          `❌ Ro'yxatdan o'tishda xatolik yuz berdi: ${
            error.message || "Noma'lum xatolik"
          }. Iltimos, qaytadan urinib ko'ring.`
        );
      }
    };

    form.addEventListener("submit", handleSubmit);
  });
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
// ================= REMOVE MINI STATS =================
function removeMiniStats(match) {
  const matchStatsContainer = document.getElementById("matchStatsContainer");

  // Statlarni o'chirish
  const statsDivs = matchStatsContainer.querySelectorAll(".mini-match-stats");

  statsDivs.forEach((div) => {
    const teams = div.querySelectorAll(".team-mini-stats strong");
    const homeTeamName = teams[0]?.textContent.trim(); // Home team name
    const awayTeamName = teams[1]?.textContent.trim(); // Away team name

    // O‘yin bilan mos bo‘lgan mini statsni olib tashlash
    if (
      (homeTeamName === match.home && awayTeamName === match.away) ||
      (homeTeamName === match.away && awayTeamName === match.home)
    ) {
      div.remove(); // Mini statistika bloklarini olib tashlash
    }
  });
}

// Modalni ochish
// Modalni ochish
// Modalni ochish
// ================= OPEN MODAL =================
document
  .getElementById("updateScoreForm")
  .addEventListener("submit", async (event) => {
    event.preventDefault(); // Formani yuborishni to'xtatish

    const updatedMatches = matches
      .map((match) => {
        // Sana inputini olish
        const matchDateInput = document.getElementById(
          `matchDateInput-${match.home}-${match.away}`
        );
        let matchDate = "";
        if (matchDateInput) {
          matchDate = matchDateInput.value.trim();
        } else {
          console.error(
            `❌ MatchDate input topilmadi: matchDateInput-${match.home}-${match.away}`
          );
        }

        // Referi selectini va inputini olish
        const refereeSelect = document.getElementById(
          `refereeSelect-${match.home}-${match.away}`
        );
        const refereeInput = document.getElementById(
          `refereeInput-${match.home}-${match.away}`
        );

        let referee = "";
        let refereeId = "";
        let refereeName = "";
        let isNewReferee = false;

        if (refereeSelect && refereeSelect.value.trim()) {
          // Select dan tanlangan
          refereeId = refereeSelect.value.trim();
          const selectedOption =
            refereeSelect.options[refereeSelect.selectedIndex];
          refereeName = selectedOption.getAttribute("data-name") || refereeId;
          referee = refereeName; // Backward compatibility uchun
        } else if (refereeInput && refereeInput.value.trim()) {
          // Input ga yangi ism kiritilgan
          refereeName = refereeInput.value.trim();
          referee = refereeName;
          isNewReferee = true;
          // Yangi refereeId yaratish (number formatida: 1, 2, 3...)
          const maxRefereeId = refereesList.reduce((max, r) => {
            if (r.refereeId !== undefined && r.refereeId !== null) {
              const num =
                typeof r.refereeId === "number"
                  ? r.refereeId
                  : parseInt(r.refereeId) || 0;
              return Math.max(max, num);
            }
            return max;
          }, 0);
          refereeId = maxRefereeId + 1; // Number sifatida saqlash
        } else {
          console.error(
            `❌ Referee tanlanmadi yoki kiritilmadi: refereeSelect-${match.home}-${match.away}`
          );
        }

        // Debug: Sana va referee qiymatlarini tekshirish
        console.log(`📅 MatchDate input: ${match.home} vs ${match.away}`, {
          inputId: `matchDateInput-${match.home}-${match.away}`,
          inputElement: matchDateInput,
          matchDateValue: matchDate,
          inputValue: matchDateInput?.value,
          inputExists: !!matchDateInput,
          refereeId,
          refereeName,
          isNewReferee,
        });

        // Sana validatsiyasi
        if (!matchDate) {
          showErrorMessage(
            `⚠️ Iltimos, ${match.home} vs ${match.away} o'yini uchun sanani kiriting.`
          );
          matchDateInput?.focus();
          return null;
        }

        const datePattern = /^(\d{2})\.(\d{2})\.(\d{4})$/;
        if (!datePattern.test(matchDate)) {
          showErrorMessage(
            `⚠️ Sana formati noto'g'ri. Iltimos, ${match.home} vs ${match.away} o'yini uchun DD.MM.YYYY formatida kiriting.`
          );
          matchDateInput?.focus();
          return null;
        }

        // Sana qiymatlarini tekshirish
        const [, day, month, year] = matchDate.match(datePattern);
        const inputDate = new Date(
          parseInt(year),
          parseInt(month) - 1,
          parseInt(day)
        );
        const todayDate = new Date();
        todayDate.setHours(0, 0, 0, 0);

        // To'g'ri sana ekanligini tekshirish
        if (
          inputDate.getDate() !== parseInt(day) ||
          inputDate.getMonth() !== parseInt(month) - 1 ||
          inputDate.getFullYear() !== parseInt(year)
        ) {
          showErrorMessage(
            `⚠️ Sana noto'g'ri kiritilgan. Iltimos, ${match.home} vs ${match.away} o'yini uchun to'g'ri sanani kiriting.`
          );
          matchDateInput?.focus();
          return null;
        }

        // Kelajakdagi sana tekshiruvi
        if (inputDate > todayDate) {
          showErrorMessage(
            `⚠️ Sana kelajakda bo'lishi mumkin emas. Iltimos, ${match.home} vs ${match.away} o'yini uchun hozirgi yoki o'tgan sanani kiriting.`
          );
          matchDateInput?.focus();
          return null;
        }

        // Referi validatsiyasi
        if (!referee || !refereeName) {
          showErrorMessage(
            `⚠️ Referi tanlanmadi yoki kiritilmadi. Iltimos, ${match.home} vs ${match.away} o'yini uchun refereni tanlang yoki kiriting.`
          );
          if (refereeSelect && !refereeSelect.value) {
            refereeSelect.focus();
          } else if (refereeInput && !refereeInput.value) {
            refereeInput.focus();
          }
          return null;
        }

        // Goals inputlarini tekshirish
        const homeGoals = parseInt(
          document.getElementById(`homeGoals-${match.home}-${match.away}`).value
        );
        const awayGoals = parseInt(
          document.getElementById(`awayGoals-${match.home}-${match.away}`).value
        );

        // Agar gol qiymatlari noto'g'ri bo'lsa, foydalanuvchini ogohlantirish
        // 0-0 hisob ham valid
        if (
          isNaN(homeGoals) ||
          isNaN(awayGoals) ||
          homeGoals < 0 ||
          awayGoals < 0
        ) {
          showErrorMessage(
            "⚠️ Iltimos, gol qiymatlarini to'g'ri kiriting (0 yoki undan katta)."
          );
          return null;
        }

        // Player gollarini jamoa hisobi bilan tekshirish
        const goalValidation = validatePlayerGoals(match.home, match.away);
        if (!goalValidation.isValid) {
          // Faqat qizil inputlar ko'rsatiladi, alert chiqmaydi
          return null;
        }

        // Player assistlarini jamoa hisobi bilan tekshirish
        const assistValidation = validatePlayerAssists(match.home, match.away);
        if (!assistValidation.isValid) {
          // Faqat qizil inputlar ko'rsatiladi, alert chiqmaydi
          return null;
        }

        // O'yinchilar ma'lumotlarini yig'ish
        const homeTeam = teams.find((t) => t.name === match.home);
        const awayTeam = teams.find((t) => t.name === match.away);

        const homeGoalScorers = [];
        const homeAssists = [];
        const homeYellowCards = [];
        const homeRedCards = [];
        const homeInjuries = [];
        const homeUnblockedPlayers = []; // Unblock qilingan o'yinchilar

        const awayGoalScorers = [];
        const awayAssists = [];
        const awayYellowCards = [];
        const awayRedCards = [];
        const awayInjuries = [];
        const awayUnblockedPlayers = []; // Unblock qilingan o'yinchilar

        // Match key - bir marta e'lon qilish
        const matchKey = `${match.home}-${match.away}`;

        // Uy jamoa o'yinchilari - DOM dan to'g'ridan-to'g'ri olish (mehmon jamoa kabi)
        (homeTeam?.tp || []).forEach((player) => {
          const prefix = `homePlayer-${match.home}-${match.away}-${player.PlayerID}`;
          // Floating panel va asosiy inputlardan olish - sinxronlashtirilgan bo'lishi kerak
          const goalsInput = document.getElementById(`${prefix}-goals`);
          const assistsInput = document.getElementById(`${prefix}-assists`);
          const yellowCheckbox = document.getElementById(`${prefix}-yellow`);
          const redCheckbox = document.getElementById(`${prefix}-red`);
          const injuryCheckbox = document.getElementById(`${prefix}-injury`);
          const unblockCheckbox = document.getElementById(`${prefix}-unblock`);

          // Input qiymatlarini olish
          const goals = parseInt(goalsInput?.value || 0);
          const assists = parseInt(assistsInput?.value || 0);
          const yellow = yellowCheckbox?.checked || false;
          const red = redCheckbox?.checked || false;
          const injury = injuryCheckbox?.checked || false;
          const unblock = unblockCheckbox?.checked || false;

          // Agar unblock bosilgan bo'lsa, o'yinchini unblock qilinganlar ro'yxatiga qo'shish
          if (unblock) {
            homeUnblockedPlayers.push({
              playerID: player.PlayerID,
              playerName: player.name,
            });
          }

          if (goals > 0) {
            for (let i = 0; i < goals; i++) {
              homeGoalScorers.push({
                playerID: player.PlayerID,
                playerName: player.name,
              });
            }
          }

          if (assists > 0) {
            for (let i = 0; i < assists; i++) {
              homeAssists.push({
                playerID: player.PlayerID,
                playerName: player.name,
              });
            }
          }

          if (yellow) {
            homeYellowCards.push({
              playerID: player.PlayerID,
              playerName: player.name,
              yellowCard: true,
            });
          }

          if (red) {
            homeRedCards.push({
              playerID: player.PlayerID,
              playerName: player.name,
              redCard: true,
            });
          }

          if (injury) {
            homeInjuries.push({
              playerID: player.PlayerID,
              playerName: player.name,
              injuryType: "unknown",
            });
          }
        });

        // Mehmon jamoa o'yinchilari
        (awayTeam?.tp || []).forEach((player) => {
          const prefix = `awayPlayer-${match.home}-${match.away}-${player.PlayerID}`;
          const goals = parseInt(
            document.getElementById(`${prefix}-goals`)?.value || 0
          );
          const assists = parseInt(
            document.getElementById(`${prefix}-assists`)?.value || 0
          );
          const yellow =
            document.getElementById(`${prefix}-yellow`)?.checked || false;
          const red =
            document.getElementById(`${prefix}-red`)?.checked || false;
          const injury =
            document.getElementById(`${prefix}-injury`)?.checked || false;
          const unblock =
            document.getElementById(`${prefix}-unblock`)?.checked || false;

          // Agar unblock bosilgan bo'lsa, o'yinchini unblock qilinganlar ro'yxatiga qo'shish
          if (unblock) {
            awayUnblockedPlayers.push({
              playerID: player.PlayerID,
              playerName: player.name,
            });
          }

          if (goals > 0) {
            for (let i = 0; i < goals; i++) {
              awayGoalScorers.push({
                playerID: player.PlayerID,
                playerName: player.name,
              });
            }
          }

          if (assists > 0) {
            for (let i = 0; i < assists; i++) {
              awayAssists.push({
                playerID: player.PlayerID,
                playerName: player.name,
              });
            }
          }

          if (yellow) {
            awayYellowCards.push({
              playerID: player.PlayerID,
              playerName: player.name,
              yellowCard: true,
            });
          }

          if (red) {
            awayRedCards.push({
              playerID: player.PlayerID,
              playerName: player.name,
              redCard: true,
            });
          }

          if (injury) {
            awayInjuries.push({
              playerID: player.PlayerID,
              playerName: player.name,
              injuryType: "unknown",
            });
          }
        });

        // Zamena qilingan o'yinchilarni olish
        const substitutions = starterSubstitutions[matchKey] || {
          home: { added: [], removed: [] },
          away: { added: [], removed: [] },
        };

        return {
          homeTeam: match.home,
          awayTeam: match.away,
          homeGoals,
          awayGoals,
          matchDate, // Har bir match uchun alohida sana
          referee: refereeName, // Referi ismi (backward compatibility)
          refereeId, // Yangi: Referee ID
          refereeName, // Yangi: Referee name
          isNewReferee, // Yangi: Yangi referee yaratilganligi
          homeGoalScorers,
          awayGoalScorers,
          homeAssists,
          awayAssists,
          homeYellowCards,
          awayYellowCards,
          homeRedCards,
          awayRedCards,
          homeInjuries,
          awayInjuries,
          homeUnblockedPlayers, // Unblock qilingan o'yinchilar
          awayUnblockedPlayers, // Unblock qilingan o'yinchilar
          homeStarterSubstitutionsAdded: substitutions.home?.added || [], // Modalda zamena qilingan home o'yinchilar (reserve -> starter)
          homeStarterSubstitutionsRemoved: substitutions.home?.removed || [], // Modalda zamena qilingan home o'yinchilar (starter -> reserve)
          awayStarterSubstitutionsAdded: substitutions.away?.added || [], // Modalda zamena qilingan away o'yinchilar (reserve -> starter)
          awayStarterSubstitutionsRemoved: substitutions.away?.removed || [], // Modalda zamena qilingan away o'yinchilar (starter -> reserve)
        };
      })
      .filter((match) => match !== null);

    if (updatedMatches.length === 0) {
      showErrorMessage("⚠️ Iltimos, ma'lumotlarni to'g'ri kiriting.");
      return;
    }

    // Zamena qilingan o'yinchilarni tozalash (keyingi update uchun)
    starterSubstitutions = {};

    // Loading spinner ko'rsatish
    const loadingSpinner = document.getElementById("updateLoadingSpinner");
    const submitBtn = document.getElementById("updateScoreSubmitBtn");
    const updateForm = document.getElementById("updateScoreForm");

    if (loadingSpinner) {
      loadingSpinner.style.display = "flex";
    }
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.style.opacity = "0.6";
    }
    if (updateForm) {
      updateForm.style.pointerEvents = "none";
      updateForm.style.opacity = "0.7";
    }

    try {
      // Bir nechta o'yinni yangilash uchun POST so'rovi yuborish
      // API URL - nisbiy URL ishlatamiz (localhost va production uchun ishlaydi)
      const apiUrl = "/api/updateAll";
      console.log("Update so'rovi yuborilmoqda:", {
        url: apiUrl,
        matchesCount: updatedMatches.length,
        matches: updatedMatches.map(
          (m) =>
            `${m.homeTeam} vs ${m.awayTeam} (${m.matchDate || "sana yo'q"})`
        ),
      });

      // Debug: Har bir match uchun matchDate ni tekshirish
      updatedMatches.forEach((m) => {
        console.log(
          `📅 MatchDate yuborilmoqda: ${m.homeTeam} vs ${m.awayTeam}`,
          {
            matchDate: m.matchDate,
            matchDateType: typeof m.matchDate,
            matchDateLength: m.matchDate?.length,
          }
        );
      });
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ matches: updatedMatches }),
      });

      if (!res.ok) {
        // Serverdan aniq xatolik xabarini olish
        let errorMessage = "Serverda xatolik yuz berdi";
        try {
          const errorData = await res.json();
          if (errorData.message) {
            errorMessage = errorData.message;
          } else if (errorData.error) {
            errorMessage = errorData.error;
          }
        } catch (e) {
          // JSON parse qilishda xatolik bo'lsa, status text ishlatamiz
          errorMessage = `Server xatolik: ${res.status} ${res.statusText}`;
        }
        console.error("Server xatolik:", {
          status: res.status,
          statusText: res.statusText,
          errorMessage: errorMessage,
        });
        throw new Error(errorMessage);
      }

      const data = await res.json();
      console.log(data.message);

      // Serverdan yangilangan teams ma'lumotlarini yuklash (majburiy serverdan)
      const updatedTeamsData = await loadTeams(true); // forceFromServer = true
      if (updatedTeamsData && updatedTeamsData.length > 0) {
        teams = updatedTeamsData; // Global teams o'zgaruvchisini yangilash
        console.log("Teams yangilandi (serverdan):", teams);
        console.log(
          "Teams lastFiveMatch:",
          teams.map((t) => ({
            name: t.name,
            lastFiveMatch: t.lastFiveMatch?.length || 0,
          }))
        );
      } else {
        console.error("Teams yuklanmadi!");
      }

      // Matches ro'yxatini va DOM dan tozalash
      matches = [];
      const matchList = document.getElementById("matchList");
      if (matchList) {
        // Barcha match itemlarni olib tashlash
        matchList.innerHTML = "";
      }

      // Mini stats containerni ham tozalash
      const matchStatsContainer = document.getElementById(
        "matchStatsContainer"
      );
      if (matchStatsContainer) {
        matchStatsContainer.innerHTML = "";
      }

      // Yangilangan matchlarni qo'shish va statsni ochish
      // Duplikatlarni oldini olish uchun Set ishlatamiz
      const addedMatches = new Set();

      updatedMatches.forEach((matchData) => {
        const matchKey = `${matchData.homeTeam}-${matchData.awayTeam}`;

        // Agar bu match allaqachon qo'shilgan bo'lsa, o'tkazib yuboramiz
        if (addedMatches.has(matchKey)) {
          console.warn(
            `Match ${matchKey} allaqachon qo'shilgan, o'tkazib yuborilmoqda`
          );
          return;
        }

        addedMatches.add(matchKey);

        const homeTeam = teams.find((t) => t.name === matchData.homeTeam);
        const awayTeam = teams.find((t) => t.name === matchData.awayTeam);

        if (homeTeam && awayTeam) {
          const match = {
            home: homeTeam.name,
            away: awayTeam.name,
            homeLogo: homeTeam.logo,
            awayLogo: awayTeam.logo,
            homeStats: homeTeam.h,
            awayStats: awayTeam.a,
            homePoints: homeTeam.points,
            awayPoints: awayTeam.points,
            homePosition: homeTeam.position,
            awayPosition: awayTeam.position,
          };

          matches.push(match);

          // Match itemni to'g'ridan-to'g'ri render qilish va statsni ochish
          const list = document.getElementById("matchList");
          const div = document.createElement("div");
          div.className = "match-item";
          div.setAttribute("data-match-key", matchKey); // Duplikatlarni tekshirish uchun

          div.innerHTML = `
            <div class="match-teams">
              <img src="${match.homeLogo}" class="team-logo"> <b>${
            match.home
          }</b>
              <span class="vs-text">vs</span>
              <img src="${match.awayLogo}" class="team-logo"> <b>${
            match.away
          }</b>
            </div>
            <div class="match-goals">
              <div class="goal-select">
                <select class="homeGoalsSelect">${[0, 1, 2, 3, 4, 5, 6, 7]
                  .map((n) => `<option value="${n}">${n}</option>`)
                  .join("")}</select>
              </div>
              <div class="goal-select">
                <select class="awayGoalsSelect">${[0, 1, 2, 3, 4, 5, 6, 7]
                  .map((n) => `<option value="${n}">${n}</option>`)
                  .join("")}</select>
              </div>
            </div>
            <div class="match-actions">
              <button class="removeMatchBtn" title="O'yinni o'chirish">
                <span class="btn-icon">🗑️</span>
                <span class="btn-text">O'chirish</span>
              </button>
              <button class="toggleStatsBtn" title="Statistikani ko'rsatish/yashirish">
                <span class="btn-icon">📈</span>
                <span class="btn-text">Yashirish</span>
              </button>
            </div>
            <div class="mini-stats-container"> 
            </div>
          `;

          list.appendChild(div);

          // Remove match handler
          div.querySelector(".removeMatchBtn").addEventListener("click", () => {
            matches = matches.filter((m) => m !== match);
            div.remove();
          });

          // Statsni avtomatik ochish va render qilish
          const statsContainer = div.querySelector(".mini-stats-container");
          const statsBtn = div.querySelector(".toggleStatsBtn");

          if (statsContainer && statsBtn) {
            // Statsni avtomatik ochish
            statsContainer.classList.remove("hidden");
            renderMiniStats(match, statsContainer);

            // Toggle stats handler
            statsBtn.addEventListener("click", () => {
              statsContainer.classList.toggle("hidden");
              const btnIcon = statsBtn.querySelector(".btn-icon");
              const btnText = statsBtn.querySelector(".btn-text");
              const isHidden = statsContainer.classList.contains("hidden");
              if (btnIcon) btnIcon.textContent = isHidden ? "📊" : "📈";
              if (btnText)
                btnText.textContent = isHidden ? "Stats" : "Yashirish";
              if (!statsContainer.classList.contains("hidden")) {
                statsContainer.innerHTML = "";
                renderMiniStats(match, statsContainer);
              }
            });
          }
        }
      });

      // Dropdown ni yangilash
      renderDropdown("teamSelect", "teamDropdown");

      // Loading spinner yashirish
      if (loadingSpinner) {
        loadingSpinner.style.display = "none";
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.style.opacity = "1";
      }
      if (updateForm) {
        updateForm.style.pointerEvents = "auto";
        updateForm.style.opacity = "1";
      }

      // Modalni yopish
      document.getElementById("updateScoreModal").style.display = "none";

      // Success xabarini sahifada ko'rsatish
      showSuccessMessage("Barcha o'yinlar muvaffaqiyatli yangilandi!");
    } catch (error) {
      console.error("Error:", error);
      const errorMessage = error.message || "Noma'lum xatolik yuz berdi";
      console.error("Xatolik tafsilotlari:", {
        message: errorMessage,
        stack: error.stack,
      });

      // Loading spinner yashirish
      if (loadingSpinner) {
        loadingSpinner.style.display = "none";
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.style.opacity = "1";
      }
      if (updateForm) {
        updateForm.style.pointerEvents = "auto";
        updateForm.style.opacity = "1";
      }

      // Foydalanuvchiga aniq xatolik xabarini ko'rsatish
      showErrorMessage(
        `❌ Xatolik: ${errorMessage}\n\nIltimos, server ishlayotganini va ma'lumotlar to'g'ri ekanligini tekshiring.`
      );

      // Server ishlamasa ham local yangilash (ixtiyoriy)
      // Faqat network xatoliklari uchun local yangilash
      if (
        errorMessage.includes("Failed to fetch") ||
        errorMessage.includes("NetworkError")
      ) {
        console.warn("Network xatolik, local yangilash bajarilmoqda...");
        updatedMatches.forEach((matchData) => {
          updateLocalTeamsData(matchData);
        });
        showErrorMessage(
          "⚠️ Ma'lumotlar faqat local tarzda yangilandi (serverga ulanib bo'lmadi)!"
        );
      }

      document.getElementById("updateScoreModal").style.display = "none";
    }
  });

// Admin parol tekshirish funksiyasi
async function checkAdminPassword(password) {
  try {
    const response = await fetch("/api/checkAdminPassword", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password }),
    });

    const data = await response.json();
    return data.success === true;
  } catch (error) {
    console.error("Admin parol tekshirishda xatolik:", error);
    return false;
  }
}

// Admin parol modalini ko'rsatish
function showAdminPasswordModal() {
  return new Promise((resolve) => {
    const modal = document.getElementById("adminPasswordModal");
    const form = document.getElementById("adminPasswordForm");
    const closeBtn = document.getElementById("closeAdminPasswordModal");

    if (!modal || !form) {
      resolve(false);
      return;
    }

    // Modalni ko'rsatish
    modal.style.display = "block";

    // Modal yopish funksiyasi
    const closeModal = () => {
      modal.style.display = "none";
      form.removeEventListener("submit", handleSubmit);
      if (closeBtn) {
        closeBtn.removeEventListener("click", closeModal);
      }
      window.removeEventListener("click", outsideClick);
    };

    // Tashqariga bosilganda yopish
    const outsideClick = (e) => {
      if (e.target === modal) {
        closeModal();
        resolve(false);
      }
    };

    window.addEventListener("click", outsideClick);

    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        closeModal();
        resolve(false);
      });
    }

    // Form submit handler
    const handleSubmit = async (e) => {
      e.preventDefault();

      const password = document
        .getElementById("adminPasswordInput")
        ?.value.trim();

      if (!password) {
        showErrorMessage("⚠️ Parol kiritish majburiy!");
        return;
      }

      const isValid = await checkAdminPassword(password);

      if (isValid) {
        closeModal();
        resolve(true);
      } else {
        showErrorMessage(
          "❌ Noto'g'ri parol! Iltimos, qaytadan urinib ko'ring."
        );
        document.getElementById("adminPasswordInput").value = "";
      }
    };

    form.addEventListener("submit", handleSubmit);
  });
}

// Modalni ochish va saqlash tugmasi bilan bog'lanishni tekshirish
document
  .getElementById("OpenModalUpdate")
  .addEventListener("click", async () => {
    // Parol tekshirish
    const isPasswordValid = await showAdminPasswordModal();
    if (!isPasswordValid) {
      return; // Parol noto'g'ri yoki modal yopildi
    }

    // Update modalni ochish
    const updateScoreModal = document.getElementById("updateScoreModal");
    updateScoreModal.style.display = "block"; // Modalni ko'rsatish

    const updateForm = document.getElementById("updateScoreForm");
    updateForm.innerHTML = "<p>Ma'lumotlar yuklanmoqda...</p>"; // Loading ko'rsatish

    // Teams ma'lumotlarini serverdan qayta yuklash (yangilangan holatni olish uchun)
    try {
      const updatedTeamsData = await loadTeams(true); // forceFromServer = true
      if (updatedTeamsData && updatedTeamsData.length > 0) {
        teams = updatedTeamsData; // Global teams o'zgaruvchisini yangilash
        console.log("Modal ochilganda teams yangilandi:", teams);
      }
    } catch (error) {
      console.error("Teams yuklashda xatolik:", error);
    }

    // Referees ma'lumotlarini yuklash
    let refereesList = [];
    try {
      const refereesResponse = await fetch("/api/referees");
      if (refereesResponse.ok) {
        refereesList = await refereesResponse.json();
        console.log("Referees yuklandi:", refereesList);
      }
    } catch (error) {
      console.error("Referees yuklashda xatolik:", error);
    }

    updateForm.innerHTML = ""; // Modalni tozalash

    // Sana validatsiyasi funksiyasi
    function setupDateValidation(dateInput, dateError) {
      dateInput.addEventListener("input", function (e) {
        const inputValue = e.target.value.trim();
        const datePattern = /^(\d{2})\.(\d{2})\.(\d{4})$/;

        // Sana formatini tekshirish
        if (!datePattern.test(inputValue)) {
          if (inputValue.length > 0) {
            e.target.classList.add("date-input-error");
            dateError.textContent = "Sana formati noto'g'ri (DD.MM.YYYY)";
            dateError.style.display = "block";
          } else {
            e.target.classList.remove("date-input-error");
            dateError.style.display = "none";
          }
          return;
        }

        // Sana qiymatlarini tekshirish
        const [, day, month, year] = inputValue.match(datePattern);
        const inputDate = new Date(
          parseInt(year),
          parseInt(month) - 1,
          parseInt(day)
        );
        const todayDate = new Date();
        todayDate.setHours(0, 0, 0, 0);

        // To'g'ri sana ekanligini tekshirish
        if (
          inputDate.getDate() !== parseInt(day) ||
          inputDate.getMonth() !== parseInt(month) - 1 ||
          inputDate.getFullYear() !== parseInt(year)
        ) {
          e.target.classList.add("date-input-error");
          dateError.textContent = "Sana noto'g'ri kiritilgan";
          dateError.style.display = "block";
          return;
        }

        // Kelajakdagi sana tekshiruvi
        if (inputDate > todayDate) {
          e.target.classList.add("date-input-error");
          dateError.textContent = "Sana kelajakda bo'lishi mumkin emas";
          dateError.style.display = "block";
        } else {
          e.target.classList.remove("date-input-error");
          dateError.style.display = "none";
        }
      });

      // Formatlash (DD.MM.YYYY)
      dateInput.addEventListener("keyup", function (e) {
        let value = e.target.value.replace(/\D/g, ""); // Faqat raqamlarni qoldirish
        if (value.length > 8) value = value.slice(0, 8);

        let formatted = "";
        for (let i = 0; i < value.length; i++) {
          if (i === 2 || i === 4) formatted += ".";
          formatted += value[i];
        }

        if (formatted !== e.target.value) {
          e.target.value = formatted;
        }
      });
    }

    console.log("🔍 Modal ochilganda matches soni:", matches.length);
    console.log("🔍 Matches:", matches);

    if (matches.length === 0) {
      updateForm.innerHTML = "<p>O'yinlar mavjud emas</p>";
      return;
    }

    matches.forEach((match) => {
      console.log("🔍 Match render qilinmoqda:", match.home, "vs", match.away);
      const homeTeam = teams.find((t) => t.name === match.home);
      const awayTeam = teams.find((t) => t.name === match.away);

      if (!homeTeam || !awayTeam) {
        console.warn("⚠️ Jamoa topilmadi:", {
          homeTeam: match.home,
          awayTeam: match.away,
          match,
        });
        return;
      }

      // Debug: O'yinchilarni tekshirish
      console.log("🏠 Home team:", {
        name: homeTeam.name,
        hasPlayers: !!homeTeam.tp,
        playersCount: homeTeam.tp?.length || 0,
        tpType: typeof homeTeam.tp,
        tpIsArray: Array.isArray(homeTeam.tp),
      });
      console.log("✈️ Away team:", {
        name: awayTeam.name,
        hasPlayers: !!awayTeam.tp,
        playersCount: awayTeam.tp?.length || 0,
        tpType: typeof awayTeam.tp,
        tpIsArray: Array.isArray(awayTeam.tp),
        fullTeam: awayTeam,
      });

      // Agar tp nested array bo'lsa, uni to'g'rilash
      const normalizePlayers = (team) => {
        if (!team || !team.tp) return [];
        if (
          Array.isArray(team.tp) &&
          team.tp.length > 0 &&
          Array.isArray(team.tp[0])
        ) {
          console.warn(
            `⚠️ ${team.name} jamoasida tp nested array formatida. To'g'rilanmoqda...`
          );
          return team.tp[0]; // Ichki massivni olish
        }
        return team.tp;
      };

      // O'yinchilarni normalize qilish
      if (
        homeTeam.tp &&
        Array.isArray(homeTeam.tp) &&
        homeTeam.tp.length > 0 &&
        Array.isArray(homeTeam.tp[0])
      ) {
        homeTeam.tp = normalizePlayers(homeTeam);
      }
      if (
        awayTeam.tp &&
        Array.isArray(awayTeam.tp) &&
        awayTeam.tp.length > 0 &&
        Array.isArray(awayTeam.tp[0])
      ) {
        awayTeam.tp = normalizePlayers(awayTeam);
      }

      // Agar awayTeam.tp undefined bo'lsa, xatolik xabari
      if (!awayTeam.tp) {
        console.error("❌ Away team o'yinchilari topilmadi:", {
          teamName: awayTeam.name,
          hasTp: !!awayTeam.tp,
          teamKeys: Object.keys(awayTeam),
        });
      }

      // Hozirgi sanani default qiymat sifatida olish (DD.MM.YYYY formatida)
      const today = new Date();
      const defaultDate = `${today.getDate().toString().padStart(2, "0")}.${(
        today.getMonth() + 1
      )
        .toString()
        .padStart(2, "0")}.${today.getFullYear()}`;

      const matchDiv = document.createElement("div");
      matchDiv.className = "match-update-item";
      matchDiv.innerHTML = `
      <div class="match-update-header">
        <h3>${match.home} vs ${match.away}</h3>
      </div>
      
      <!-- Gol hisoblari -->
      <div class="score-section">
        <div class="team-score">
          <img src="${match.homeLogo}" alt="${
        match.home
      } logo" class="team-logo">
          <strong>${match.home}</strong>
        </div>
        <div class="match-goals">
          <div class="goal-select">
          <select id="homeGoals-${match.home}-${
        match.away
      }" name="homeGoals" required>
            ${[...Array(10).keys()]
              .map((i) => `<option value="${i}">${i}</option>`)
              .join("")}
          </select>
        </div>
          <span class="score-separator">-</span>
          <div class="goal-select">
          <select id="awayGoals-${match.home}-${
        match.away
      }" name="awayGoals" required>
            ${[...Array(10).keys()]
              .map((i) => `<option value="${i}">${i}</option>`)
              .join("")}
          </select>
          </div>
        </div>
        <div class="team-score">
          <strong>${match.away}</strong>
          <img src="${match.awayLogo}" alt="${
        match.away
      } logo" class="team-logo">
        </div>
      </div>

      <!-- Sana input (yuqorida) -->
      <div class="date-section-update">
        <label for="matchDateInput-${match.home}-${match.away}">📅 Sana</label>
        <input 
          type="text" 
          id="matchDateInput-${match.home}-${match.away}" 
          name="matchDate-${match.home}-${match.away}" 
          class="date-input-update" 
          value="${defaultDate}"
          placeholder="DD.MM.YYYY"
          pattern="\\d{2}\\.\\d{2}\\.\\d{4}"
          required
        />
        <span id="matchDateError-${match.home}-${
        match.away
      }" class="match-date-error"></span>
      </div>

      <!-- Referi select va input (pastida) -->
      <div class="referee-section-update">
        <label>⚽ Referi</label>
        <div class="referee-inputs-wrapper">
          <select 
            id="refereeSelect-${match.home}-${match.away}" 
            name="referee-${match.home}-${match.away}" 
            class="referee-select-update"
          >
            <option value="">Referi tanlang</option>
            ${refereesList
              .map(
                (referee) =>
                  `<option value="${
                    referee.refereeId || referee.name
                  }" data-name="${referee.name}">${referee.name}</option>`
              )
              .join("")}
          </select>
          <input
            type="text"
            id="refereeInput-${match.home}-${match.away}"
            name="refereeInput-${match.home}-${match.away}"
            class="referee-input-update"
            placeholder="Yangi referi kiritish..."
          />
        </div>
      </div>

      <!-- Players container - Reserve panel (chap) va Starter container (o'ng) -->
      <div class="players-container-wrapper">
        <!-- Uy jamoa o'yinchilari -->
        <div class="players-section">
          <div class="players-section-header">
            <h4>${match.home}</h4>
            <button type="button" class="toggle-players-btn" data-team-type="home" data-home-team="${
              match.home
            }" data-away-team="${
        match.away
      }" title="O'yinchilarni ko'rsatish/yashirish">
              👁️ Ko'rsatish
            </button>
          </div>
          <div class="players-layout-container" id="homePlayersLayout-${
            match.home
          }-${match.away}" style="display: none;">
            <!-- Formation selector -->
            <div class="formation-selector-container">
              <label for="formation-select-home-${match.home}-${
        match.away
      }" style="font-weight: bold; margin-right: 8px;">Sxema:</label>
              <select class="formation-select" id="formation-select-home-${
                match.home
              }-${match.away}" data-home-team="${match.home}" data-away-team="${
        match.away
      }" data-team-type="home">
                ${formations
                  .map(
                    (f) =>
                      `<option value="${f.name}" ${
                        getFormation(match.home, match.away, "home") === f.name
                          ? "selected"
                          : ""
                      }>${f.name}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <!-- Reserve o'yinchilar - sxema select tagidan pastda -->
            <div class="reserve-players-panel">
              <h5 class="panel-title">🔹 Reserve</h5>
              <div id="homeReservePlayers-${match.home}-${
        match.away
      }" class="reserve-players-container">
                ${renderReservePlayers(
                  homeTeam && homeTeam.tp ? homeTeam.tp : [],
                  match.home,
                  match.away,
                  "home"
                )}
              </div>
            </div>
            <!-- Starter o'yinchilar - to'g'ridan-to'g'ri field-container -->
            <div id="homeStarterPlayers-${match.home}-${
        match.away
      }" class="starter-players-field">
              ${renderStarterPlayers(
                homeTeam && homeTeam.tp ? homeTeam.tp : [],
                match.home,
                match.away,
                "home"
              )}
            </div>
          </div>
        </div>

        <!-- Mehmon jamoa o'yinchilari -->
        <div class="players-section">
          <div class="players-section-header">
            <h4>${match.away}</h4>
            <button type="button" class="toggle-players-btn" data-team-type="away" data-home-team="${
              match.home
            }" data-away-team="${
        match.away
      }" title="O'yinchilarni ko'rsatish/yashirish">
              👁️ Ko'rsatish
            </button>
          </div>
          <div class="players-layout-container" id="awayPlayersLayout-${
            match.home
          }-${match.away}" style="display: none;">
            <!-- Formation selector -->
            <div class="formation-selector-container">
              <label for="formation-select-away-${match.home}-${
        match.away
      }" style="font-weight: bold; margin-right: 8px;">Sxema:</label>
              <select class="formation-select" id="formation-select-away-${
                match.home
              }-${match.away}" data-home-team="${match.home}" data-away-team="${
        match.away
      }" data-team-type="away">
                ${formations
                  .map(
                    (f) =>
                      `<option value="${f.name}" ${
                        getFormation(match.home, match.away, "away") === f.name
                          ? "selected"
                          : ""
                      }>${f.name}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <!-- Reserve o'yinchilar - sxema select tagidan pastda -->
            <div class="reserve-players-panel">
              <h5 class="panel-title">🔹 Reserve</h5>
              <div id="awayReservePlayers-${match.home}-${
        match.away
      }" class="reserve-players-container">
                ${renderReservePlayers(
                  awayTeam && awayTeam.tp ? awayTeam.tp : [],
                  match.home,
                  match.away,
                  "away"
                )}
              </div>
            </div>
            <!-- Starter o'yinchilar - to'g'ridan-to'g'ri field-container -->
            <div id="awayStarterPlayers-${match.home}-${
        match.away
      }" class="starter-players-field">
              ${renderStarterPlayers(
                awayTeam && awayTeam.tp ? awayTeam.tp : [],
                match.home,
                match.away,
                "away"
              )}
            </div>
          </div>
        </div>
      </div>
    `;
      console.log("🔍 MatchDiv yaratildi, append qilinmoqda");
      try {
        updateForm.appendChild(matchDiv);
        console.log(
          "✅ MatchDiv append qilindi, updateForm childNodes:",
          updateForm.childNodes.length
        );
      } catch (error) {
        console.error("❌ MatchDiv append qilishda xatolik:", error);
      }

      // Sana validatsiyasini sozlash
      const matchDateInput = document.getElementById(
        `matchDateInput-${match.home}-${match.away}`
      );
      const matchDateError = document.getElementById(
        `matchDateError-${match.home}-${match.away}`
      );
      if (matchDateInput && matchDateError) {
        setupDateValidation(matchDateInput, matchDateError);
      }

      // Toggle players buttons event listenerlarni qo'shish
      const toggleButtons = matchDiv.querySelectorAll(".toggle-players-btn");
      toggleButtons.forEach((btn) => {
        btn.addEventListener("click", function () {
          const teamType = this.getAttribute("data-team-type");
          const homeTeam = this.getAttribute("data-home-team");
          const awayTeam = this.getAttribute("data-away-team");
          const playersLayoutId = `${teamType}PlayersLayout-${homeTeam}-${awayTeam}`;
          const playersContainer = document.getElementById(playersLayoutId);

          if (playersContainer) {
            const isVisible = playersContainer.style.display !== "none";
            playersContainer.style.display = isVisible ? "none" : "block";
            this.textContent = isVisible ? "👁️ Ko'rsatish" : "🙈 Yashirish";
          }
        });
      });

      // Player shirt numberlarini ko'rsatish (photo o'rniga)
      // Error handler endi kerak emas, chunki rasmlar o'rniga numberlar ko'rsatiladi

      // Starter click funksiyasini qo'shish
      setTimeout(() => {
        setupStarterClick(matchDiv, match.home, match.away);
      }, 100);

      // Referee select va input uchun event listenerlar
      setTimeout(() => {
        const refereeSelect = document.getElementById(
          `refereeSelect-${match.home}-${match.away}`
        );
        const refereeInput = document.getElementById(
          `refereeInput-${match.home}-${match.away}`
        );

        if (refereeSelect && refereeInput) {
          // Select dan tanlansa, input ga name yozish
          refereeSelect.addEventListener("change", function (e) {
            if (e.target.value) {
              const selectedOption = e.target.options[e.target.selectedIndex];
              const refereeName =
                selectedOption.getAttribute("data-name") || e.target.value;
              refereeInput.value = refereeName;
            } else {
              refereeInput.value = "";
            }
          });

          // Input ga yozilganda, select ni tozalash
          refereeInput.addEventListener("input", function (e) {
            if (e.target.value.trim()) {
              refereeSelect.value = "";
            }
          });
        }
      }, 100);

      // Unblock checkbox event listenerlarni qo'shish
      setTimeout(() => {
        const unblockCheckboxes =
          matchDiv.querySelectorAll(".unblock-checkbox");
        unblockCheckboxes.forEach((unblockCheckbox) => {
          unblockCheckbox.addEventListener("change", (e) => {
            const checkboxId = e.target.id;
            const playerId = checkboxId.split("-").pop();
            const prefix = checkboxId.replace("-unblock", "");

            // Agar unblock bosilgan bo'lsa, barcha inputlarni enabled qilish
            if (e.target.checked) {
              const goalsInput = document.getElementById(`${prefix}-goals`);
              const assistsInput = document.getElementById(`${prefix}-assists`);
              const yellowCheckbox = document.getElementById(
                `${prefix}-yellow`
              );
              const redCheckbox = document.getElementById(`${prefix}-red`);
              const injuryCheckbox = document.getElementById(
                `${prefix}-injury`
              );

              if (goalsInput) goalsInput.disabled = false;
              if (assistsInput) assistsInput.disabled = false;
              if (yellowCheckbox) yellowCheckbox.disabled = false;
              if (redCheckbox) redCheckbox.disabled = false;
              if (injuryCheckbox) injuryCheckbox.disabled = false;

              // Player row dan blocked class ni olib tashlash
              const playerRow = e.target.closest(".player-input-row");
              if (playerRow) {
                playerRow.classList.remove("player-blocked");
              }
            } else {
              // Agar unblock o'chirilgan bo'lsa, barcha inputlarni disabled qilish
              const goalsInput = document.getElementById(`${prefix}-goals`);
              const assistsInput = document.getElementById(`${prefix}-assists`);
              const yellowCheckbox = document.getElementById(
                `${prefix}-yellow`
              );
              const redCheckbox = document.getElementById(`${prefix}-red`);
              const injuryCheckbox = document.getElementById(
                `${prefix}-injury`
              );

              if (goalsInput) goalsInput.disabled = true;
              if (assistsInput) assistsInput.disabled = true;
              if (yellowCheckbox) yellowCheckbox.disabled = true;
              if (redCheckbox) redCheckbox.disabled = true;
              if (injuryCheckbox) injuryCheckbox.disabled = true;

              // Player row ga blocked class qo'shish
              const playerRow = e.target.closest(".player-input-row");
              if (playerRow) {
                playerRow.classList.add("player-blocked");
              }
            }
          });
        });

        // Goal input validation event listenerlarni qo'shish
        setupGoalValidation(match.home, match.away);

        // Starter zamena funksiyasini qo'shish (drag & drop)
        setupStarterSubstitution(match.home, match.away);

        // Player card inputlarini setup qilish
        setupPlayerCardInputs(match.home, match.away);
      }, 100);
    });
  });

// Goal validation funksiyasi - jamoalar hisobini tekshirish
function validatePlayerGoals(homeTeam, awayTeam) {
  // Jamoa hisoblarini olish
  const homeGoalsSelect = document.getElementById(
    `homeGoals-${homeTeam}-${awayTeam}`
  );
  const awayGoalsSelect = document.getElementById(
    `awayGoals-${homeTeam}-${awayTeam}`
  );

  if (!homeGoalsSelect || !awayGoalsSelect) {
    return { isValid: true, errors: [] };
  }

  const homeTeamScore = parseInt(homeGoalsSelect.value) || 0;
  const awayTeamScore = parseInt(awayGoalsSelect.value) || 0;

  const errors = [];
  let isValid = true;

  // Uy jamoa o'yinchilarining gollarini hisoblash
  const homeTeamObj = teams.find((t) => t.name === homeTeam);
  let homePlayerGoalsTotal = 0;
  const homePlayerGoalInputs = [];

  if (homeTeamObj && homeTeamObj.tp) {
    homeTeamObj.tp.forEach((player) => {
      const prefix = `homePlayer-${homeTeam}-${awayTeam}-${player.PlayerID}`;
      const goalsInput = document.getElementById(`${prefix}-goals`);
      if (goalsInput && !goalsInput.disabled) {
        const goals = parseInt(goalsInput.value) || 0;
        homePlayerGoalsTotal += goals;
        homePlayerGoalInputs.push({ input: goalsInput, goals, player });
      }
    });
  }

  // Mehmon jamoa o'yinchilarining gollarini hisoblash
  const awayTeamObj = teams.find((t) => t.name === awayTeam);
  let awayPlayerGoalsTotal = 0;
  const awayPlayerGoalInputs = [];

  if (awayTeamObj && awayTeamObj.tp) {
    awayTeamObj.tp.forEach((player) => {
      const prefix = `awayPlayer-${homeTeam}-${awayTeam}-${player.PlayerID}`;
      const goalsInput = document.getElementById(`${prefix}-goals`);
      if (goalsInput && !goalsInput.disabled) {
        const goals = parseInt(goalsInput.value) || 0;
        awayPlayerGoalsTotal += goals;
        awayPlayerGoalInputs.push({ input: goalsInput, goals, player });
      }
    });
  }

  // Uy jamoa validatsiyasi
  if (homePlayerGoalsTotal > homeTeamScore) {
    isValid = false;
    errors.push({
      team: "home",
      teamName: homeTeam,
      total: homePlayerGoalsTotal,
      score: homeTeamScore,
      inputs: homePlayerGoalInputs,
    });
  }

  // Mehmon jamoa validatsiyasi
  if (awayPlayerGoalsTotal > awayTeamScore) {
    isValid = false;
    errors.push({
      team: "away",
      teamName: awayTeam,
      total: awayPlayerGoalsTotal,
      score: awayTeamScore,
      inputs: awayPlayerGoalInputs,
    });
  }

  return { isValid, errors, homePlayerGoalsTotal, awayPlayerGoalsTotal };
}

// Assist validation funksiyasi - jamoalar hisobini tekshirish
function validatePlayerAssists(homeTeam, awayTeam) {
  // Jamoa hisoblarini olish
  const homeGoalsSelect = document.getElementById(
    `homeGoals-${homeTeam}-${awayTeam}`
  );
  const awayGoalsSelect = document.getElementById(
    `awayGoals-${homeTeam}-${awayTeam}`
  );

  if (!homeGoalsSelect || !awayGoalsSelect) {
    return { isValid: true, errors: [] };
  }

  const homeTeamScore = parseInt(homeGoalsSelect.value) || 0;
  const awayTeamScore = parseInt(awayGoalsSelect.value) || 0;

  const errors = [];
  let isValid = true;

  // Uy jamoa o'yinchilarining assistlarini hisoblash
  const homeTeamObj = teams.find((t) => t.name === homeTeam);
  let homePlayerAssistsTotal = 0;
  const homePlayerAssistInputs = [];

  if (homeTeamObj && homeTeamObj.tp) {
    homeTeamObj.tp.forEach((player) => {
      const prefix = `homePlayer-${homeTeam}-${awayTeam}-${player.PlayerID}`;
      const assistsInput = document.getElementById(`${prefix}-assists`);
      if (assistsInput && !assistsInput.disabled) {
        const assists = parseInt(assistsInput.value) || 0;
        homePlayerAssistsTotal += assists;
        homePlayerAssistInputs.push({ input: assistsInput, assists, player });
      }
    });
  }

  // Mehmon jamoa o'yinchilarining assistlarini hisoblash
  const awayTeamObj = teams.find((t) => t.name === awayTeam);
  let awayPlayerAssistsTotal = 0;
  const awayPlayerAssistInputs = [];

  if (awayTeamObj && awayTeamObj.tp) {
    awayTeamObj.tp.forEach((player) => {
      const prefix = `awayPlayer-${homeTeam}-${awayTeam}-${player.PlayerID}`;
      const assistsInput = document.getElementById(`${prefix}-assists`);
      if (assistsInput && !assistsInput.disabled) {
        const assists = parseInt(assistsInput.value) || 0;
        awayPlayerAssistsTotal += assists;
        awayPlayerAssistInputs.push({ input: assistsInput, assists, player });
      }
    });
  }

  // Uy jamoa validatsiyasi
  if (homePlayerAssistsTotal > homeTeamScore) {
    isValid = false;
    errors.push({
      team: "home",
      teamName: homeTeam,
      total: homePlayerAssistsTotal,
      score: homeTeamScore,
      inputs: homePlayerAssistInputs,
    });
  }

  // Mehmon jamoa validatsiyasi
  if (awayPlayerAssistsTotal > awayTeamScore) {
    isValid = false;
    errors.push({
      team: "away",
      teamName: awayTeam,
      total: awayPlayerAssistsTotal,
      score: awayTeamScore,
      inputs: awayPlayerAssistInputs,
    });
  }

  return { isValid, errors, homePlayerAssistsTotal, awayPlayerAssistsTotal };
}

// Goal input validation event listenerlarni sozlash
function setupGoalValidation(homeTeam, awayTeam) {
  // Barcha goal inputlar va team score selectlarni olish
  const homeGoalsSelect = document.getElementById(
    `homeGoals-${homeTeam}-${awayTeam}`
  );
  const awayGoalsSelect = document.getElementById(
    `awayGoals-${homeTeam}-${awayTeam}`
  );

  const homeTeamObj = teams.find((t) => t.name === homeTeam);
  const awayTeamObj = teams.find((t) => t.name === awayTeam);

  // Validation funksiyasi
  const validateAndHighlight = () => {
    // Avval barcha error classlarni olib tashlash
    const allGoalInputs = document.querySelectorAll(
      `[id*="${homeTeam}-${awayTeam}"][id*="-goals"]`
    );
    allGoalInputs.forEach((input) => {
      input.classList.remove("goal-input-error");
    });

    const allAssistInputs = document.querySelectorAll(
      `[id*="${homeTeam}-${awayTeam}"][id*="-assists"]`
    );
    allAssistInputs.forEach((input) => {
      input.classList.remove("goal-input-error");
    });

    // Gollar validatsiyasi
    const goalValidation = validatePlayerGoals(homeTeam, awayTeam);
    if (!goalValidation.isValid) {
      // Har bir error uchun barcha gol inputlarni qizil qilish
      goalValidation.errors.forEach((error) => {
        error.inputs.forEach(({ input }) => {
          input.classList.add("goal-input-error");
        });
      });
    }

    // Assistlar validatsiyasi
    const assistValidation = validatePlayerAssists(homeTeam, awayTeam);
    if (!assistValidation.isValid) {
      // Har bir error uchun barcha assist inputlarni qizil qilish
      assistValidation.errors.forEach((error) => {
        error.inputs.forEach(({ input }) => {
          input.classList.add("goal-input-error");
        });
      });
    }
  };

  // Team score selectlariga event listener qo'shish
  if (homeGoalsSelect) {
    homeGoalsSelect.addEventListener("change", validateAndHighlight);
  }
  if (awayGoalsSelect) {
    awayGoalsSelect.addEventListener("change", validateAndHighlight);
  }

  // Barcha player goal va assist inputlariga event listener qo'shish
  if (homeTeamObj && homeTeamObj.tp) {
    homeTeamObj.tp.forEach((player) => {
      const prefix = `homePlayer-${homeTeam}-${awayTeam}-${player.PlayerID}`;
      const goalsInput = document.getElementById(`${prefix}-goals`);
      const assistsInput = document.getElementById(`${prefix}-assists`);
      const yellowCheckbox = document.getElementById(`${prefix}-yellow`);
      const redCheckbox = document.getElementById(`${prefix}-red`);

      if (goalsInput) {
        goalsInput.addEventListener("change", validateAndHighlight);
      }
      if (assistsInput) {
        assistsInput.addEventListener("change", validateAndHighlight);
      }

      // Sariq va qizil kartochkalar o'rtasida o'zaro to'xtatish
      if (yellowCheckbox) {
        yellowCheckbox.addEventListener("change", (e) => {
          if (e.target.checked && redCheckbox) {
            redCheckbox.checked = false;
          }
        });
      }
      if (redCheckbox) {
        redCheckbox.addEventListener("change", (e) => {
          if (e.target.checked && yellowCheckbox) {
            yellowCheckbox.checked = false;
          }
        });
      }
    });
  }

  if (awayTeamObj && awayTeamObj.tp) {
    awayTeamObj.tp.forEach((player) => {
      const prefix = `awayPlayer-${homeTeam}-${awayTeam}-${player.PlayerID}`;
      const goalsInput = document.getElementById(`${prefix}-goals`);
      const assistsInput = document.getElementById(`${prefix}-assists`);
      const yellowCheckbox = document.getElementById(`${prefix}-yellow`);
      const redCheckbox = document.getElementById(`${prefix}-red`);

      if (goalsInput) {
        goalsInput.addEventListener("change", validateAndHighlight);
      }
      if (assistsInput) {
        assistsInput.addEventListener("change", validateAndHighlight);
      }

      // Sariq va qizil kartochkalar o'rtasida o'zaro to'xtatish
      if (yellowCheckbox) {
        yellowCheckbox.addEventListener("change", (e) => {
          if (e.target.checked && redCheckbox) {
            redCheckbox.checked = false;
          }
        });
      }
      if (redCheckbox) {
        redCheckbox.addEventListener("change", (e) => {
          if (e.target.checked && yellowCheckbox) {
            yellowCheckbox.checked = false;
          }
        });
      }
    });
  }
}

// Sxema selector event listenerlarni sozlash (select change event bilan)
function setupFormationSelectors(homeTeam, awayTeam) {
  const matchKey = `${homeTeam}-${awayTeam}`;

  // Agar allaqachon listenerlar qo'shilgan bo'lsa, qayta qo'shmaslik
  if (window[`formationListenersAdded_${matchKey}`]) {
    return;
  }

  // Home team select
  const homeSelect = document.getElementById(
    `formation-select-home-${homeTeam}-${awayTeam}`
  );
  if (homeSelect) {
    homeSelect.addEventListener("change", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const selectedFormation = e.target.value;
      changeFormation(homeTeam, awayTeam, "home", selectedFormation);
    });
  }

  // Away team select
  const awaySelect = document.getElementById(
    `formation-select-away-${homeTeam}-${awayTeam}`
  );
  if (awaySelect) {
    awaySelect.addEventListener("change", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const selectedFormation = e.target.value;
      changeFormation(homeTeam, awayTeam, "away", selectedFormation);
    });
  }

  // Flag qo'yish - listenerlar qo'shilgan
  window[`formationListenersAdded_${matchKey}`] = true;
}

// Starter zamena funksiyasi (drag & drop) - ikki tomonlama
function setupStarterSubstitution(homeTeam, awayTeam) {
  const matchKey = `${homeTeam}-${awayTeam}`;

  // Sxema selectorlarni sozlash
  setupFormationSelectors(homeTeam, awayTeam);

  // Barcha draggable o'yinchi kartalarini topish (starter va reserve)
  const draggablePlayers = document.querySelectorAll(
    `.player-card[data-home-team="${homeTeam}"][data-away-team="${awayTeam}"]:not([data-listener-added])`
  );

  // Barcha drop zone o'yinchi kartalarini topish (starter va reserve)
  const dropZones = document.querySelectorAll(
    `.player-card[data-home-team="${homeTeam}"][data-away-team="${awayTeam}"]:not([data-listener-added])`
  );

  // Starter containerlar va reserve containerlar
  const starterContainers = [
    document.getElementById(`homeStarterPlayers-${homeTeam}-${awayTeam}`),
    document.getElementById(`awayStarterPlayers-${homeTeam}-${awayTeam}`),
  ].filter(Boolean);

  const reserveContainers = [
    document.getElementById(`homeReservePlayers-${homeTeam}-${awayTeam}`),
    document.getElementById(`awayReservePlayers-${homeTeam}-${awayTeam}`),
  ].filter(Boolean);

  // Drag start event - barcha draggable o'yinchilar uchun
  draggablePlayers.forEach((playerCard) => {
    playerCard.setAttribute("data-listener-added", "true");

    playerCard.addEventListener("dragstart", (e) => {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData(
        "text/plain",
        JSON.stringify({
          playerID: playerCard.getAttribute("data-player-id"),
          teamType: playerCard.getAttribute("data-team-type"),
          isStarter:
            playerCard.getAttribute("data-original-starter") === "true",
        })
      );
      playerCard.style.opacity = "0.5";
      playerCard.classList.add("dragging");
    });

    playerCard.addEventListener("dragend", (e) => {
      playerCard.style.opacity = "1";
      playerCard.classList.remove("dragging");
      // Barcha drop zonelardan highlight olib tashlash
      document.querySelectorAll(".drop-zone-active").forEach((zone) => {
        zone.classList.remove("drop-zone-active");
      });
    });
  });

  // Drop zone eventlar - barcha o'yinchi kartalar va containerlar uchun
  dropZones.forEach((dropZone) => {
    dropZone.setAttribute("data-listener-added", "true");

    dropZone.addEventListener("dragover", (e) => {
      // Agar card drop zone ichida bo'lsa, player substitution drop eventini to'xtatish
      const cardDropZone = dropZone.querySelector(".card-drop-zone");
      if (cardDropZone && cardDropZone.contains(e.target)) {
        return; // Card drop zone o'zi boshqaradi
      }

      // Agar control item (goal, yellow, red) drag qilingan bo'lsa, player substitution drop eventini to'xtatish
      try {
        const dragData = JSON.parse(e.dataTransfer.getData("text/plain"));
        if (
          dragData.controlType &&
          ["goal", "yellow", "red"].includes(dragData.controlType)
        ) {
          return; // Faqat card drop zone ga drop qilish mumkin
        }
      } catch (error) {
        // Drag data yo'q yoki xatolik, davom etish
      }

      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      dropZone.classList.add("drop-zone-active");
    });

    dropZone.addEventListener("dragleave", (e) => {
      // Agar card drop zone ga o'tayotgan bo'lsa, drop-zone-active ni olib tashlamaslik
      const cardDropZone = dropZone.querySelector(".card-drop-zone");
      if (cardDropZone && cardDropZone.contains(e.relatedTarget)) {
        return;
      }
      dropZone.classList.remove("drop-zone-active");
    });

    dropZone.addEventListener("drop", (e) => {
      // Agar card drop zone ichida bo'lsa, player substitution drop eventini to'xtatish
      const cardDropZone = dropZone.querySelector(".card-drop-zone");
      if (cardDropZone && cardDropZone.contains(e.target)) {
        return; // Card drop zone o'zi boshqaradi
      }

      // Agar control item (goal, yellow, red) drag qilingan bo'lsa, player substitution drop eventini to'xtatish
      try {
        const dragData = JSON.parse(e.dataTransfer.getData("text/plain"));
        if (
          dragData.controlType &&
          ["goal", "yellow", "red"].includes(dragData.controlType)
        ) {
          return; // Faqat card drop zone ga drop qilish mumkin
        }
      } catch (error) {
        // Drag data yo'q yoki xatolik, davom etish
      }

      e.preventDefault();
      e.stopPropagation(); // Event bubbling ni to'xtatish - container eventlar ishlamasligi uchun
      dropZone.classList.remove("drop-zone-active");

      try {
        const dragData = JSON.parse(e.dataTransfer.getData("text/plain"));
        const draggedPlayerID = parseInt(dragData.playerID);
        const draggedTeamType = dragData.teamType;
        const draggedIsStarter = dragData.isStarter;

        // Drop qilingan joyni aniqlash
        let targetPlayerID = null;
        let targetIsStarter = null;
        let targetTeamType = null;

        // Faqat o'yinchi karta ustiga drop qilinganda zamena qilish
        if (dropZone.classList.contains("player-card")) {
          targetPlayerID = parseInt(dropZone.getAttribute("data-player-id"));
          targetIsStarter =
            dropZone.getAttribute("data-original-starter") === "true";
          targetTeamType = dropZone.getAttribute("data-team-type");

          // Agar bir xil o'yinchi bo'lsa, bekor qilish
          if (targetPlayerID === draggedPlayerID) {
            return;
          }

          // Agar bir xil team type bo'lmasa, bekor qilish (faqat bir xil jamoa ichida almashtirish mumkin)
          if (targetTeamType && draggedTeamType !== targetTeamType) {
            return;
          }

          // O'yinchi bilan o'yinchi almashtirish (zamena)
          // Agar target starter bo'lsa va dragged reserve bo'lsa yoki aksincha
          if (targetIsStarter !== draggedIsStarter) {
            const substitutionResult = performStarterSubstitution(
              homeTeam,
              awayTeam,
              draggedTeamType,
              targetIsStarter ? targetPlayerID : draggedPlayerID, // Starter player ID
              targetIsStarter ? draggedPlayerID : targetPlayerID // Reserve player ID
            );
            // Agar zamena muvaffaqiyatsiz bo'lsa (darvozabon xatosi), hech narsa qilmaymiz
            if (!substitutionResult) {
              return;
            }
          } else if (targetIsStarter && draggedIsStarter) {
            // Ikkala o'yinchi ham starter bo'lsa, maydon ichida joylashuvini almashtirish
            swapStarterPlayerPositions(
              homeTeam,
              awayTeam,
              draggedTeamType,
              draggedPlayerID,
              targetPlayerID
            );
          }
        }
        // Container ustiga drop qilishga ruxsat bermaymiz - faqat player card ustiga drop qilish mumkin
      } catch (error) {
        console.error("Drag drop xatolik:", error);
      }
    });
  });

  // Field containerlarni topish
  const fieldContainers = starterContainers
    .map((container) => container.querySelector(".field-container"))
    .filter(Boolean);

  // Containerlar uchun drop eventlar (starter containers va field containers)
  starterContainers.forEach((container) => {
    const containerId = container.id;
    const containerTeamType = containerId.startsWith("home") ? "home" : "away";

    // Field container ni topish
    const fieldContainer = container.querySelector(".field-container");
    const targetContainer = fieldContainer || container;

    targetContainer.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      targetContainer.classList.add("drop-zone-active");
    });

    targetContainer.addEventListener("dragleave", (e) => {
      targetContainer.classList.remove("drop-zone-active");
    });

    targetContainer.addEventListener("drop", (e) => {
      // Agar player card ustiga drop qilingan bo'lsa, container eventini bekor qilish
      const playerCard = e.target.closest(".player-card");
      if (playerCard) {
        return; // Player card drop event o'zi boshqaradi
      }

      // Container bo'sh qismiga drop qilishga ruxsat bermaymiz
      // Faqat player card ustiga drop qilish mumkin
      e.preventDefault();
      e.stopPropagation();
      targetContainer.classList.remove("drop-zone-active");
    });
  });

  // Field line containerlar uchun ham drop eventlar
  fieldContainers.forEach((fieldContainer) => {
    const fieldLines = fieldContainer.querySelectorAll(".field-line");
    fieldLines.forEach((fieldLine) => {
      fieldLine.addEventListener("dragover", (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        fieldLine.classList.add("drop-zone-active");
      });

      fieldLine.addEventListener("dragleave", (e) => {
        fieldLine.classList.remove("drop-zone-active");
      });

      fieldLine.addEventListener("drop", (e) => {
        // Agar player card ustiga drop qilingan bo'lsa, field line eventini bekor qilish
        const playerCard = e.target.closest(".player-card");
        if (playerCard) {
          return; // Player card drop event o'zi boshqaradi
        }

        // Field line bo'sh qismiga drop qilishga ruxsat bermaymiz
        // Faqat player card ustiga drop qilish mumkin
        e.preventDefault();
        e.stopPropagation();
        fieldLine.classList.remove("drop-zone-active");
      });
    });
  });

  reserveContainers.forEach((container) => {
    const containerId = container.id;
    const containerTeamType = containerId.startsWith("home") ? "home" : "away";

    container.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      container.classList.add("drop-zone-active");
    });

    container.addEventListener("dragleave", (e) => {
      container.classList.remove("drop-zone-active");
    });

    container.addEventListener("drop", (e) => {
      // Agar player card ustiga drop qilingan bo'lsa, container eventini bekor qilish
      const playerCard = e.target.closest(".player-card");
      if (playerCard) {
        return; // Player card drop event o'zi boshqaradi
      }

      // Container bo'sh qismiga drop qilishga ruxsat bermaymiz
      // Faqat player card ustiga drop qilish mumkin
      e.preventDefault();
      e.stopPropagation();
      container.classList.remove("drop-zone-active");
    });
  });
}

// Starterlar sonini hisoblash
function getStarterCount(team) {
  if (!team || !team.tp) return 0;
  return team.tp.filter((p) => p.starter === true).length;
}

// O'yinchi holatini o'zgartirish (starter <-> reserve)
function performPlayerStatusChange(
  homeTeam,
  awayTeam,
  teamType,
  playerID,
  newIsStarter
) {
  // Team object ni topish
  const team = teams.find(
    (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
  );

  if (!team || !team.tp) {
    console.error("Jamoa topilmadi");
    return false;
  }

  // O'yinchini topish
  const player = team.tp.find((p) => p.PlayerID === playerID);

  if (!player) {
    console.error("O'yinchi topilmadi");
    return false;
  }

  const oldIsStarter = player.starter === true;

  // Agar holat o'zgarmagan bo'lsa, hech narsa qilmaymiz
  if (oldIsStarter === newIsStarter) {
    return false;
  }

  // Agar starter qilmoqchi bo'lsak va allaqachon 11 ta yoki ko'proq starter bo'lsa
  if (newIsStarter) {
    const currentStarterCount = getStarterCount(team);
    console.log(
      `📊 Starterlar soni: ${currentStarterCount}/11 (${player.name} qo'shilmoqda)`
    );
    if (currentStarterCount >= 11) {
      // Avtomatik ravishda bitta starter ni reserve ga o'tkazish
      const starters = team.tp.filter(
        (p) => p.PlayerID !== playerID && p.starter === true
      );
      if (starters.length > 0) {
        // Birinchi topilgan starter ni reserve ga o'tkazish
        const playerToRemove = starters[0];
        playerToRemove.starter = false;
        console.log(
          `🔄 Avtomatik zamena: ${playerToRemove.name} reserve ga o'tkazildi (11 ta limit)`
        );

        // UI ni yangilash
        updatePlayerCardUI(
          homeTeam,
          awayTeam,
          teamType,
          playerToRemove.PlayerID,
          false
        );

        // Zamena qilingan o'yinchilarni saqlash
        const matchKey = `${homeTeam}-${awayTeam}`;
        if (!starterSubstitutions[matchKey]) {
          starterSubstitutions[matchKey] = {
            home: { added: [], removed: [] },
            away: { added: [], removed: [] },
          };
        }
        if (
          !starterSubstitutions[matchKey][teamType].removed.includes(
            playerToRemove.PlayerID
          )
        ) {
          starterSubstitutions[matchKey][teamType].removed.push(
            playerToRemove.PlayerID
          );
        }
      } else {
        console.warn("⚠️ 11 ta starter limit, lekin zamena qilish mumkin emas");
        return false;
      }
    }
  }

  // Holatni o'zgartirish
  player.starter = newIsStarter;

  console.log(
    `🔄 Holat o'zgardi: ${player.name} (starter: ${oldIsStarter} -> ${newIsStarter})`
  );

  // Zamena qilingan o'yinchilarni saqlash (winrate update uchun)
  const matchKey = `${homeTeam}-${awayTeam}`;
  if (!starterSubstitutions[matchKey]) {
    starterSubstitutions[matchKey] = {
      home: { added: [], removed: [] },
      away: { added: [], removed: [] },
    };
  }

  if (newIsStarter) {
    // Reserve -> Starter
    if (!starterSubstitutions[matchKey][teamType].added.includes(playerID)) {
      starterSubstitutions[matchKey][teamType].added.push(playerID);
      console.log(
        `⭐ O'yinchi starter qilindi (added): ${player.name} (${teamType}) - winrate yoziladi`
      );
    }
    // Agar oldin removed ro'yxatida bo'lsa, olib tashlash
    const removedIndex =
      starterSubstitutions[matchKey][teamType].removed.indexOf(playerID);
    if (removedIndex > -1) {
      starterSubstitutions[matchKey][teamType].removed.splice(removedIndex, 1);
    }
  } else {
    // Starter -> Reserve
    if (!starterSubstitutions[matchKey][teamType].removed.includes(playerID)) {
      starterSubstitutions[matchKey][teamType].removed.push(playerID);
      console.log(
        `🔄 O'yinchi reserve qilindi (removed): ${player.name} (${teamType}) - winrate yozilmaydi`
      );
    }
    // Agar oldin added ro'yxatida bo'lsa, olib tashlash
    const addedIndex =
      starterSubstitutions[matchKey][teamType].added.indexOf(playerID);
    if (addedIndex > -1) {
      starterSubstitutions[matchKey][teamType].added.splice(addedIndex, 1);
    }
  }

  // UI ni yangilash
  updatePlayerCardUI(homeTeam, awayTeam, teamType, playerID, newIsStarter);
  return true;
}

// Error message ko'rsatish funksiyasi
function showCardError(cardElement, message) {
  // Eski error messagelarni olib tashlash
  const existingError = cardElement.querySelector(".card-error-message");
  if (existingError) {
    existingError.remove();
  }

  // Qizil rang qo'shish
  cardElement.classList.add("card-error");

  // Error message yaratish
  const errorDiv = document.createElement("div");
  errorDiv.className = "card-error-message";
  errorDiv.textContent = message;
  cardElement.appendChild(errorDiv);

  // 3 soniyadan keyin error ni olib tashlash
  setTimeout(() => {
    cardElement.classList.remove("card-error");
    if (errorDiv.parentNode) {
      errorDiv.remove();
    }
  }, 3000);
}

// Starter zamena qilish funksiyasi
function performStarterSubstitution(
  homeTeam,
  awayTeam,
  teamType,
  starterPlayerID,
  reservePlayerID
) {
  // Team object ni topish
  const team = teams.find(
    (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
  );

  if (!team || !team.tp) {
    console.error("Jamoa topilmadi");
    return false;
  }

  // O'yinchilarni topish
  const starterPlayer = team.tp.find((p) => p.PlayerID === starterPlayerID);
  const reservePlayer = team.tp.find((p) => p.PlayerID === reservePlayerID);

  if (!starterPlayer || !reservePlayer) {
    console.error("O'yinchi topilmadi");
    return false;
  }

  // Darvozabon zamena qilish tekshiruvi
  const starterPos = normalizePosition(starterPlayer.position);
  const reservePos = normalizePosition(reservePlayer.position);

  // Agar starter darvozabon bo'lsa
  if (starterPos === "GK") {
    // Reserve ham darvozabon bo'lishi kerak
    if (reservePos !== "GK") {
      // Error message ko'rsatish
      const starterCard = document.querySelector(
        `.player-card[data-player-id="${starterPlayerID}"][data-team-type="${teamType}"]`
      );
      if (starterCard) {
        showCardError(
          starterCard,
          "⚠️ Darvozabon faqat darvozabon bilan zamena qilinadi!"
        );
      }
      return false;
    }
  }

  // Agar reserve darvozabon bo'lsa va starter darvozabon bo'lmasa
  if (reservePos === "GK" && starterPos !== "GK") {
    // Error message ko'rsatish
    const reserveCard = document.querySelector(
      `.player-card[data-player-id="${reservePlayerID}"][data-team-type="${teamType}"]`
    );
    if (reserveCard) {
      showCardError(
        reserveCard,
        "⚠️ Darvozabon faqat darvozabon bilan zamena qilinadi!"
      );
    }
    return false;
  }

  // Zamena qilish
  starterPlayer.starter = false;
  reservePlayer.starter = true;

  console.log(
    `🔄 Zamena: ${starterPlayer.name} (starter: false) <-> ${reservePlayer.name} (starter: true)`
  );

  // Zamena qilingan o'yinchilarni saqlash (winrate update uchun)
  const matchKey = `${homeTeam}-${awayTeam}`;
  if (!starterSubstitutions[matchKey]) {
    starterSubstitutions[matchKey] = {
      home: { added: [], removed: [] },
      away: { added: [], removed: [] },
    };
  }

  // Reserve o'yinchi zamena qilingan (starter: false -> starter: true) - winrate yoziladi
  if (
    !starterSubstitutions[matchKey][teamType].added.includes(reservePlayerID)
  ) {
    starterSubstitutions[matchKey][teamType].added.push(reservePlayerID);
    console.log(
      `⭐ Zamena qilingan o'yinchi (added) saqlandi: ${reservePlayer.name} (${teamType}) - winrate yoziladi`
    );
  }

  // Starter o'yinchi zamena qilingan (starter: true -> starter: false) - winrate yozilmaydi
  if (
    !starterSubstitutions[matchKey][teamType].removed.includes(starterPlayerID)
  ) {
    starterSubstitutions[matchKey][teamType].removed.push(starterPlayerID);
    console.log(
      `🔄 Zamena qilingan o'yinchi (removed) saqlandi: ${starterPlayer.name} (${teamType}) - winrate yozilmaydi`
    );
  }

  // UI ni yangilash - maydon sxemasini qayta render qilish
  const starterContainer = document.getElementById(
    `${teamType}StarterPlayers-${homeTeam}-${awayTeam}`
  );
  if (starterContainer) {
    const team = teams.find(
      (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
    );
    if (team && team.tp) {
      // Eski cardlardan data-listener-set atributini olib tashlash (agar mavjud bo'lsa)
      const oldCards = starterContainer.querySelectorAll(
        ".player-card[data-listener-set]"
      );
      oldCards.forEach((card) => card.removeAttribute("data-listener-set"));

      starterContainer.innerHTML = renderStarterPlayers(
        team.tp,
        homeTeam,
        awayTeam,
        teamType
      );
      // Event listenerlarni qayta sozlash
      setTimeout(() => {
        setupStarterSubstitution(homeTeam, awayTeam);
        setupPlayerCardInputs(homeTeam, awayTeam); // Floating panel uchun event listenerlarni qayta sozlash
      }, 50);
    }
  }

  // Reserve container ni ham yangilash
  const reserveContainer = document.getElementById(
    `${teamType}ReservePlayers-${homeTeam}-${awayTeam}`
  );
  if (reserveContainer) {
    const team = teams.find(
      (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
    );
    if (team && team.tp) {
      // Eski cardlardan data-listener-set atributini olib tashlash (agar mavjud bo'lsa)
      const oldCards = reserveContainer.querySelectorAll(
        ".player-card[data-listener-set]"
      );
      oldCards.forEach((card) => card.removeAttribute("data-listener-set"));

      reserveContainer.innerHTML = renderReservePlayers(
        team.tp,
        homeTeam,
        awayTeam,
        teamType
      );
      // Event listenerlarni qayta sozlash
      setTimeout(() => {
        setupStarterSubstitution(homeTeam, awayTeam);
        setupPlayerCardInputs(homeTeam, awayTeam); // Floating panel uchun event listenerlarni qayta sozlash
      }, 50);
    }
  }

  return true;
}

// Starter o'yinchilarni maydon ichida joylashuvini almashtirish
function swapStarterPlayerPositions(
  homeTeam,
  awayTeam,
  teamType,
  player1ID,
  player2ID
) {
  // Team object ni topish
  const team = teams.find(
    (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
  );

  if (!team || !team.tp) {
    console.error("Jamoa topilmadi");
    return false;
  }

  // O'yinchilarni topish
  const player1 = team.tp.find((p) => p.PlayerID === player1ID);
  const player2 = team.tp.find((p) => p.PlayerID === player2ID);

  if (!player1 || !player2) {
    console.error("O'yinchi topilmadi");
    return false;
  }

  // Ikkala o'yinchi ham starter bo'lishi kerak
  if (!player1.starter || !player2.starter) {
    console.error("Ikkala o'yinchi ham starter bo'lishi kerak");
    return false;
  }

  // DOM elementlarini topish
  const starterContainer = document.getElementById(
    `${teamType}StarterPlayers-${homeTeam}-${awayTeam}`
  );
  if (!starterContainer) {
    console.error("Starter container topilmadi");
    return false;
  }

  const player1Card = starterContainer.querySelector(
    `.player-card[data-player-id="${player1ID}"]`
  );
  const player2Card = starterContainer.querySelector(
    `.player-card[data-player-id="${player2ID}"]`
  );

  if (!player1Card || !player2Card) {
    console.error("O'yinchi kartalari topilmadi");
    return false;
  }

  // Field-line containerlarni topish
  const player1FieldLine = player1Card.closest(".field-line");
  const player2FieldLine = player2Card.closest(".field-line");

  if (!player1FieldLine || !player2FieldLine) {
    console.error("Field-line containerlari topilmadi");
    return false;
  }

  // Agar bir xil field-line ichida bo'lsa, faqat o'rnini almashtirish
  if (player1FieldLine === player2FieldLine) {
    // Bir xil chiziq ichida - faqat o'rnini almashtirish
    const nextSibling = player2Card.nextSibling;
    if (nextSibling === player1Card) {
      // player2 player1 dan keyin - player1 ni player2 dan oldinga ko'chirish
      player1FieldLine.insertBefore(player1Card, player2Card);
    } else {
      // player1 ni player2 dan keyin ko'chirish
      if (nextSibling) {
        player1FieldLine.insertBefore(player1Card, nextSibling);
      } else {
        player1FieldLine.appendChild(player1Card);
      }
    }
  } else {
    // Turli chiziqlarda - o'yinchilarni almashtirish
    // player1 ni player2 o'rniga
    const player2NextSibling = player2Card.nextSibling;
    player2FieldLine.insertBefore(player1Card, player2NextSibling);

    // player2 ni player1 o'rniga
    const player1NextSibling = player1Card.nextSibling;
    player1FieldLine.insertBefore(player2Card, player1NextSibling);
  }

  console.log(
    `🔄 Starter o'yinchilar joylashuvi almashtirildi: ${player1.name} <-> ${player2.name} (${teamType})`
  );

  // Event listenerlarni qayta sozlash (agar kerak bo'lsa)
  setTimeout(() => {
    setupStarterSubstitution(homeTeam, awayTeam);
    setupPlayerCardInputs(homeTeam, awayTeam);
  }, 50);

  return true;
}

// Player card UI ni yangilash
function updatePlayerCardUI(homeTeam, awayTeam, teamType, playerID, isStarter) {
  const prefix = `${teamType}Player-${homeTeam}-${awayTeam}-${playerID}`;

  // Eski card ni topish
  const oldCard = document.querySelector(
    `.player-card[data-player-id="${playerID}"][data-team-type="${teamType}"][data-home-team="${homeTeam}"][data-away-team="${awayTeam}"]`
  );

  if (!oldCard) {
    // Agar card topilmasa, eski funksiyani chaqirish
    updatePlayerRowUI(homeTeam, awayTeam, teamType, playerID, isStarter);
    return;
  }

  // Team object ni topish
  const team = teams.find(
    (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
  );
  const player = team?.tp?.find((p) => p.PlayerID === playerID);

  if (!player) return;

  // Yangi card HTML yaratish
  const newCardHTML = renderPlayerCard(
    player,
    homeTeam,
    awayTeam,
    teamType,
    isStarter
  );
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = newCardHTML;
  const newCard = tempDiv.firstElementChild;

  // Containerlarni aniqlash
  const starterContainer = document.getElementById(
    `${teamType}StarterPlayers-${homeTeam}-${awayTeam}`
  );
  const reserveContainer = document.getElementById(
    `${teamType}ReservePlayers-${homeTeam}-${awayTeam}`
  );

  // Eski card ni o'chirish
  oldCard.remove();

  // Yangi card ni to'g'ri containerga qo'shish
  if (isStarter) {
    // Starter containerga qo'shish - maydon sxemasini qayta render qilish
    if (starterContainer) {
      // Maydon sxemasini qayta render qilish
      const team = teams.find(
        (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
      );
      if (team && team.tp) {
        starterContainer.innerHTML = renderStarterPlayers(
          team.tp,
          homeTeam,
          awayTeam,
          teamType
        );
        // Event listenerlarni qayta sozlash
        setTimeout(() => {
          setupStarterSubstitution(homeTeam, awayTeam);
        }, 50);
      }
    }
  } else {
    // Reserve containerga qo'shish
    if (reserveContainer) {
      reserveContainer.appendChild(newCard);
    }
    // Starter container ni ham yangilash (agar bitta starter reserve ga o'tgan bo'lsa)
    if (starterContainer) {
      const team = teams.find(
        (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
      );
      if (team && team.tp) {
        starterContainer.innerHTML = renderStarterPlayers(
          team.tp,
          homeTeam,
          awayTeam,
          teamType
        );
        setTimeout(() => {
          setupStarterSubstitution(homeTeam, awayTeam);
        }, 50);
      }
    }
  }

  // Event listenerlarni qayta sozlash
  setTimeout(() => {
    setupStarterSubstitution(homeTeam, awayTeam);
  }, 50);
}

// Player row UI ni yangilash
function updatePlayerRowUI(homeTeam, awayTeam, teamType, playerID, isStarter) {
  const prefix = `${teamType}Player-${homeTeam}-${awayTeam}-${playerID}`;
  const playerRow = document.querySelector(
    `.player-input-row[data-player-id="${playerID}"][data-team-type="${teamType}"]`
  );

  if (!playerRow) return;

  // Starter badge ni yangilash
  const starterBadge = playerRow.querySelector(".starter-badge");
  if (starterBadge) {
    if (isStarter) {
      starterBadge.innerHTML = `⭐ Starter`;
      starterBadge.className = "starter-badge starter-draggable";
      starterBadge.setAttribute("draggable", "true");
      starterBadge.style.color = "green";
      starterBadge.style.fontSize = "16px";
      starterBadge.style.fontWeight = "bold";
      starterBadge.style.cursor = "grab";
      starterBadge.title =
        "Yulduzchani bosib turib, reserve o'yinchi ustiga joylashtiring";
      starterBadge.setAttribute("data-player-id", playerID);
      starterBadge.setAttribute("data-team-type", teamType);
      starterBadge.setAttribute("data-home-team", homeTeam);
      starterBadge.setAttribute("data-away-team", awayTeam);
      starterBadge.removeAttribute("data-listener-added");
      playerRow.classList.remove("player-reserve");
      playerRow.classList.add("player-starter");
    } else {
      starterBadge.innerHTML = `🔹 Reserve`;
      starterBadge.className = "starter-badge starter-drop-zone";
      starterBadge.removeAttribute("draggable");
      starterBadge.style.color = "gray";
      starterBadge.style.fontSize = "12px";
      starterBadge.style.fontWeight = "normal";
      starterBadge.style.cursor = "default";
      starterBadge.title = "";
      starterBadge.setAttribute("data-player-id", playerID);
      starterBadge.setAttribute("data-team-type", teamType);
      starterBadge.setAttribute("data-home-team", homeTeam);
      starterBadge.setAttribute("data-away-team", awayTeam);
      starterBadge.removeAttribute("data-listener-added");
      playerRow.classList.remove("player-starter");
      playerRow.classList.add("player-reserve");
    }
  }

  // Inputlarni enable/disable qilish
  const goalsInput = document.getElementById(`${prefix}-goals`);
  const assistsInput = document.getElementById(`${prefix}-assists`);
  const yellowCheckbox = document.getElementById(`${prefix}-yellow`);
  const redCheckbox = document.getElementById(`${prefix}-red`);
  const injuryCheckbox = document.getElementById(`${prefix}-injury`);

  if (isStarter) {
    // Starter bo'lsa, faqat blocked bo'lsa disabled
    const isBlocked = playerRow.classList.contains("player-blocked");
    if (goalsInput) goalsInput.disabled = isBlocked;
    if (assistsInput) assistsInput.disabled = isBlocked;
    if (yellowCheckbox) yellowCheckbox.disabled = isBlocked;
    if (redCheckbox) redCheckbox.disabled = isBlocked;
    if (injuryCheckbox) injuryCheckbox.disabled = isBlocked;
  } else {
    // Reserve bo'lsa, har doim disabled
    if (goalsInput) goalsInput.disabled = true;
    if (assistsInput) assistsInput.disabled = true;
    if (yellowCheckbox) yellowCheckbox.disabled = true;
    if (redCheckbox) redCheckbox.disabled = true;
    if (injuryCheckbox) injuryCheckbox.disabled = true;
  }

  // Event listenerlarni qayta sozlash (faqat yangi elementlar uchun)
  setTimeout(() => {
    setupStarterSubstitution(homeTeam, awayTeam);
  }, 50);
}

// Reserve o'yinchilarni render qilish (chap panel uchun)
function renderReservePlayers(players, homeTeam, awayTeam, teamType) {
  if (!players || !Array.isArray(players) || players.length === 0) {
    const teamName = teamType === "home" ? homeTeam : awayTeam;
    console.warn(
      `⚠️ ${teamName} uchun o'yinchilar mavjud emas yoki noto'g'ri format:`,
      {
        players,
        isArray: Array.isArray(players),
        length: players?.length,
      }
    );
    return `<p class='no-players-text'>${teamName} uchun o'yinchilar mavjud emas</p>`;
  }

  // Team object ni topish
  const team = teams.find(
    (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
  );

  if (!team) {
    const teamName = teamType === "home" ? homeTeam : awayTeam;
    console.error(`❌ ${teamName} jamoa topilmadi`);
    return `<p class='no-players-text'>${teamName} jamoa topilmadi</p>`;
  }

  // Faqat reserve o'yinchilarni filtrlash
  let reservePlayers = players.filter((player) => player.starter !== true);

  if (reservePlayers.length === 0) {
    return "<p class='no-players-text'>Reserve o'yinchilar yo'q</p>";
  }

  // Pozitsiyaga qarab tartiblash (FWD, MID, DEF, GK tartibida)
  const positionOrder = { FWD: 0, MID: 1, DEF: 2, GK: 3 };
  reservePlayers = reservePlayers.sort((a, b) => {
    const posA = normalizePosition(a.position);
    const posB = normalizePosition(b.position);
    if (positionOrder[posA] !== positionOrder[posB]) {
      return positionOrder[posA] - positionOrder[posB];
    }
    return a.name.localeCompare(b.name);
  });

  // Pozitsiyalar bo'yicha guruhlash
  const playersByPosition = {
    FWD: [],
    MID: [],
    DEF: [],
    GK: [],
  };

  reservePlayers.forEach((player) => {
    const pos = normalizePosition(player.position);
    playersByPosition[pos].push(player);
  });

  // Pozitsiya bo'yicha render qilish
  return `
    ${playersByPosition.FWD.map((player) =>
      renderPlayerCard(player, homeTeam, awayTeam, teamType, false)
    ).join("")}
    ${playersByPosition.MID.map((player) =>
      renderPlayerCard(player, homeTeam, awayTeam, teamType, false)
    ).join("")}
    ${playersByPosition.DEF.map((player) =>
      renderPlayerCard(player, homeTeam, awayTeam, teamType, false)
    ).join("")}
    ${playersByPosition.GK.map((player) =>
      renderPlayerCard(player, homeTeam, awayTeam, teamType, false)
    ).join("")}
  `;
}

// Pozitsiyani normalizatsiya qilish (GK, DEF, MID, FWD)
function normalizePosition(position) {
  if (!position) return "MID";
  const pos = position.toLowerCase();
  if (pos.includes("goalkeeper") || pos.includes("gk") || pos === "gk")
    return "GK";
  if (pos.includes("defender") || pos.includes("def") || pos === "def")
    return "DEF";
  if (
    pos.includes("forward") ||
    pos.includes("attacker") ||
    pos.includes("fwd") ||
    pos === "fwd"
  )
    return "FWD";
  if (pos.includes("midfielder") || pos.includes("mid") || pos === "mid")
    return "MID";
  return "MID"; // Default
}

// Starter o'yinchilarni pozitsiyaga qarab tartiblash
function sortPlayersByPosition(players) {
  const positionOrder = { GK: 0, DEF: 1, MID: 2, FWD: 3 };
  return players.sort((a, b) => {
    const posA = normalizePosition(a.position);
    const posB = normalizePosition(b.position);
    if (positionOrder[posA] !== positionOrder[posB]) {
      return positionOrder[posA] - positionOrder[posB];
    }
    return a.name.localeCompare(b.name);
  });
}

// Sxemani olish yoki default qo'yish
function getFormation(homeTeam, awayTeam, teamType) {
  const matchKey = `${homeTeam}-${awayTeam}`;
  if (!teamFormations[matchKey]) {
    teamFormations[matchKey] = { home: "1-4-4-2", away: "1-4-4-2" };
  }
  return teamFormations[matchKey][teamType] || "1-4-4-2";
}

// Sxema o'zgartirish timeoutlari (debounce uchun)
let formationChangeTimeouts = {};

// Sxemani o'zgartirish (select dan tanlangan sxema bilan)
function changeFormation(homeTeam, awayTeam, teamType, formationName) {
  const matchKey = `${homeTeam}-${awayTeam}`;
  const timeoutKey = `${matchKey}-${teamType}`;

  // Oldingi timeoutni bekor qilish (debounce)
  if (formationChangeTimeouts[timeoutKey]) {
    clearTimeout(formationChangeTimeouts[timeoutKey]);
  }

  // Qisqa kechikish bilan ishlash (tez tanlanganda qotib qolmaslik uchun)
  formationChangeTimeouts[timeoutKey] = setTimeout(() => {
    if (!teamFormations[matchKey]) {
      teamFormations[matchKey] = { home: "1-4-4-2", away: "1-4-4-2" };
    }

    // Tanlangan sxemani tekshirish
    const selectedFormation = formations.find((f) => f.name === formationName);
    if (!selectedFormation) {
      console.warn(`Formation "${formationName}" topilmadi`);
      delete formationChangeTimeouts[timeoutKey];
      return;
    }

    teamFormations[matchKey][teamType] = selectedFormation.name;

    // Select ni yangilash (agar boshqa joydan o'zgarganda)
    const formationSelect = document.getElementById(
      `formation-select-${teamType}-${homeTeam}-${awayTeam}`
    );
    if (formationSelect && formationSelect.value !== selectedFormation.name) {
      formationSelect.value = selectedFormation.name;
    }

    // Maydon sxemasini qayta render qilish (requestAnimationFrame bilan)
    const starterContainer = document.getElementById(
      `${teamType}StarterPlayers-${homeTeam}-${awayTeam}`
    );
    if (starterContainer) {
      const team = teams.find(
        (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
      );
      if (team && team.tp) {
        // requestAnimationFrame bilan DOM yangilanishini optimallashtirish
        requestAnimationFrame(() => {
          starterContainer.innerHTML = renderStarterPlayers(
            team.tp,
            homeTeam,
            awayTeam,
            teamType
          );
          // Event listenerlarni qayta sozlash
          requestAnimationFrame(() => {
            setupStarterSubstitution(homeTeam, awayTeam);
          });
        });
      }
    }

    delete formationChangeTimeouts[timeoutKey];
  }, 50); // 50ms debounce (select uchun kichikroq kechikish)
}

// O'yinchilarni sxema bo'yicha taqsimlash
function distributePlayersByFormation(playersByPosition, formationName) {
  let formation = formations.find((f) => f.name === formationName);
  if (!formation) {
    formation = formations[0]; // Default 1-4-4-2
  }

  const structure = formation.structure;
  const distributed = {
    GK: [],
    DEF: [],
    MID: [],
    CAM: [],
    FWD: [],
  };

  // GK - doim 1 ta
  distributed.GK = playersByPosition.GK.slice(0, 1);

  // DEF - sxema bo'yicha
  distributed.DEF = playersByPosition.DEF.slice(0, structure.DEF);

  // MID va CAM - sxema bo'yicha taqsimlash
  const allMidfielders = [...playersByPosition.MID];
  if (structure.CAM > 0) {
    // Hujumkor yarim himoyachilar (CAM) - eng yaxshi midfielderlar
    distributed.CAM = allMidfielders.slice(0, structure.CAM);
    distributed.MID = allMidfielders.slice(
      structure.CAM,
      structure.CAM + structure.MID
    );
  } else {
    distributed.MID = allMidfielders.slice(0, structure.MID);
  }

  // FWD - sxema bo'yicha
  distributed.FWD = playersByPosition.FWD.slice(0, structure.FWD);

  // Qolgan o'yinchilarni eng yaqin pozitsiyaga qo'shish
  const remainingDEF = playersByPosition.DEF.slice(structure.DEF);
  remainingDEF.forEach((p) => {
    if (distributed.MID.length < structure.MID) {
      distributed.MID.push(p);
    } else if (structure.CAM > 0 && distributed.CAM.length < structure.CAM) {
      distributed.CAM.push(p);
    } else {
      distributed.MID.push(p);
    }
  });

  const remainingMID = allMidfielders.slice(
    structure.CAM > 0 ? structure.CAM + structure.MID : structure.MID
  );
  remainingMID.forEach((p) => {
    if (distributed.FWD.length < structure.FWD) {
      distributed.FWD.push(p);
    } else if (structure.CAM > 0 && distributed.CAM.length < structure.CAM) {
      distributed.CAM.push(p);
    } else {
      distributed.MID.push(p);
    }
  });

  const remainingFWD = playersByPosition.FWD.slice(structure.FWD);
  remainingFWD.forEach((p) => {
    if (structure.CAM > 0 && distributed.CAM.length < structure.CAM) {
      distributed.CAM.push(p);
    } else if (distributed.MID.length < structure.MID) {
      distributed.MID.push(p);
    } else {
      distributed.MID.push(p);
    }
  });

  return distributed;
}

// Starter o'yinchilarni render qilish (maydon sxemasi bilan)
function renderStarterPlayers(players, homeTeam, awayTeam, teamType) {
  if (!players || !Array.isArray(players) || players.length === 0) {
    const teamName = teamType === "home" ? homeTeam : awayTeam;
    console.warn(
      `⚠️ ${teamName} uchun starter o'yinchilar mavjud emas yoki noto'g'ri format:`,
      {
        players,
        isArray: Array.isArray(players),
        length: players?.length,
      }
    );
    return `<p class='no-players-text'>${teamName} uchun starter o'yinchilar mavjud emas</p>`;
  }

  // Team object ni topish
  const team = teams.find(
    (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
  );

  if (!team) {
    const teamName = teamType === "home" ? homeTeam : awayTeam;
    console.error(`❌ ${teamName} jamoa topilmadi`);
    return `<p class='no-players-text'>${teamName} jamoa topilmadi</p>`;
  }

  // Faqat starter o'yinchilarni filtrlash
  let starterPlayers = players.filter((player) => player.starter === true);

  if (starterPlayers.length === 0) {
    return "<p class='no-players-text'>Starter o'yinchilar yo'q</p>";
  }

  // Pozitsiyaga qarab tartiblash
  starterPlayers = sortPlayersByPosition(starterPlayers);

  // Pozitsiyalar bo'yicha guruhlash
  const playersByPosition = {
    GK: [],
    DEF: [],
    MID: [],
    FWD: [],
  };

  starterPlayers.forEach((player) => {
    const pos = normalizePosition(player.position);
    playersByPosition[pos].push(player);
  });

  // Sxemani olish
  const formationName = getFormation(homeTeam, awayTeam, teamType);

  // O'yinchilarni sxema bo'yicha taqsimlash
  const distributed = distributePlayersByFormation(
    playersByPosition,
    formationName
  );

  // Maydon sxemasini render qilish - 5 chiziq (FWD yuqorida, GK pastda)
  return `
    <div class="field-container" data-home-team="${homeTeam}" data-away-team="${awayTeam}" data-team-type="${teamType}">
      <!-- FWD chiziq (yuqorida) -->
      <div class="field-line field-line-fwd">
        ${distributed.FWD.map((player) =>
          renderPlayerCard(player, homeTeam, awayTeam, teamType, true)
        ).join("")}
      </div>
      <!-- CAM chiziq (hujumkor yarim himoya) -->
      <div class="field-line field-line-cam">
        ${distributed.CAM.map((player) =>
          renderPlayerCard(player, homeTeam, awayTeam, teamType, true)
        ).join("")}
      </div>
      <!-- MID chiziq (yarim himoya) -->
      <div class="field-line field-line-mid">
        ${distributed.MID.map((player) =>
          renderPlayerCard(player, homeTeam, awayTeam, teamType, true)
        ).join("")}
      </div>
      <!-- DEF chiziq (himoya) -->
      <div class="field-line field-line-def">
        ${distributed.DEF.map((player) =>
          renderPlayerCard(player, homeTeam, awayTeam, teamType, true)
        ).join("")}
      </div>
      <!-- GK chiziq (pastda) -->
      <div class="field-line field-line-gk">
        ${distributed.GK.map((player) =>
          renderPlayerCard(player, homeTeam, awayTeam, teamType, true)
        ).join("")}
      </div>
    </div>
  `;
}

// O'yinchi kartasini render qilish (umumiy funksiya)
function renderPlayerCard(player, homeTeam, awayTeam, teamType, isStarter) {
  const prefix = `${teamType}Player-${homeTeam}-${awayTeam}-${player.PlayerID}`;

  // Team object ni topish
  const team = teams.find(
    (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
  );

  // To'g'ri blocked tekshiruvi
  const nextMatch =
    player.nextMatch !== undefined && player.nextMatch !== null
      ? player.nextMatch
      : true;
  const injury = player.injury === true;

  const hasRedCardInLastMatch = team
    ? checkRedCardInLastMatch(team, player.PlayerID)
    : false;

  const isBlocked = !nextMatch || injury || hasRedCardInLastMatch;
  const disabledAttr = isBlocked ? "disabled" : "";

  // Blocked sababini aniqlash
  let blockedReason = "";
  if (injury) {
    blockedReason = "Jarohat";
  } else if (hasRedCardInLastMatch) {
    blockedReason = "Qizil kartochka";
  } else if (!nextMatch) {
    blockedReason = "Maydonga tushmaydi";
  }

  const showUnblockCheckbox = injury && isBlocked;

  // Reserve o'yinchilar uchun ham inputlar enabled bo'lishi kerak (faqat blocked bo'lsa disabled)
  // Starter o'yinchilar uchun ham xuddi shunday
  const finalDisabledAttr = isBlocked ? "disabled" : "";

  // Draggable va drop-zone classlari - ikkala tomon ham draggable
  const dragClass = "player-draggable";
  const draggableAttr = 'draggable="true"';

  return `
    <div class="player-card ${dragClass} ${
    isStarter ? "player-starter-card" : "player-reserve-card"
  } ${isBlocked ? "player-blocked" : ""}" 
         data-player-id="${player.PlayerID}" 
         data-team-type="${teamType}" 
         data-original-starter="${isStarter}"
         ${draggableAttr}
         data-home-team="${homeTeam}"
         data-away-team="${awayTeam}">
      <!-- Control imojlar - yuqori o'ng burchak -->
      <div class="player-control-badges" id="${prefix}-control-badges"></div>
      <!-- Player shirt number - card markazida, teamType ga qarab rang -->
      <div class="player-shirt-number player-shirt-number-${teamType}">${
    player.shirtNumber || ""
  }</div>
      <!-- Player name - absolute bilan carddan pastda -->
      <strong class="player-name">${player.name}</strong>
      <!-- Player stats inputs - card tagida flex (starter va reserve uchun) -->
      <div class="player-card-stats-bottom" style="display: none;">
        <select id="${prefix}-goals" class="stat-input-goal" ${finalDisabledAttr}>
          ${[...Array(11).keys()]
            .map((i) => `<option value="${i}">${i}</option>`)
            .join("")}
        </select>
        <select id="${prefix}-assists" class="stat-input-assist" ${finalDisabledAttr}>
          ${[...Array(11).keys()]
            .map((i) => `<option value="${i}">${i}</option>`)
            .join("")}
        </select>
        <input type="checkbox" id="${prefix}-yellow" class="stat-checkbox-yellow" ${finalDisabledAttr}>
        <input type="checkbox" id="${prefix}-red" class="stat-checkbox-red" ${finalDisabledAttr}>
        <input type="checkbox" id="${prefix}-injury" class="stat-checkbox-injury" ${finalDisabledAttr}>
      </div>
    </div>
  `;
}

// O'yinchilar inputlarini render qilish (eski funksiya - backward compatibility uchun)
function renderPlayerInputs(players, homeTeam, awayTeam, teamType) {
  if (!players || players.length === 0) {
    return "<p>O'yinchilar mavjud emas</p>";
  }

  // Team object ni topish
  const team = teams.find(
    (t) => t.name === (teamType === "home" ? homeTeam : awayTeam)
  );

  return players
    .map((player) => {
      const prefix = `${teamType}Player-${homeTeam}-${awayTeam}-${player.PlayerID}`;

      // To'g'ri blocked tekshiruvi (undefined va null holatlarni ham hisobga olish)
      const nextMatch =
        player.nextMatch !== undefined && player.nextMatch !== null
          ? player.nextMatch
          : true;
      const injury = player.injury === true;

      // lastFiveMatch da qizil kartochka tekshiruvi (boolean format)
      const hasRedCardInLastMatch = team
        ? checkRedCardInLastMatch(team, player.PlayerID)
        : false;

      const isBlocked = !nextMatch || injury || hasRedCardInLastMatch;
      const disabledAttr = isBlocked ? "disabled" : "";

      // Blocked sababini aniqlash
      let blockedReason = "";
      if (injury) {
        blockedReason = "Jarohat";
      } else if (hasRedCardInLastMatch) {
        blockedReason = "Qizil kartochka";
      } else if (!nextMatch) {
        blockedReason = "Maydonga tushmaydi";
      }

      // Faqat jarohat sababli block bo'lgan o'yinchilar uchun unblock checkbox ko'rsatiladi
      // Card sababli block bo'lgan o'yinchilar avtomatik unblock qilinadi, shuning uchun checkbox kerak emas
      const showUnblockCheckbox = injury && isBlocked;

      // Starter status
      const isStarter = player.starter === true;

      // Starter: false bo'lgan o'yinchilar uchun inputlar disabled bo'lishi kerak (default holatda)
      const starterDisabledAttr = !isStarter ? "disabled" : "";
      const finalDisabledAttr = isBlocked ? "disabled" : starterDisabledAttr;

      // Starter badge
      const starterBadge = isStarter
        ? `<span class="starter-badge starter-draggable" data-player-id="${player.PlayerID}" data-team-type="${teamType}" data-home-team="${homeTeam}" data-away-team="${awayTeam}" data-original-starter="true" style="color: green; font-size: 16px; margin-left: 10px; font-weight: bold; cursor: pointer; user-select: none;" title="Starter o'yinchi - bosib tanlang, keyin reserve o'yinchi ustiga bosing">⭐ Starter</span>`
        : `<span class="starter-badge starter-drop-zone" data-player-id="${player.PlayerID}" data-team-type="${teamType}" data-home-team="${homeTeam}" data-away-team="${awayTeam}" data-original-starter="false" style="color: gray; font-size: 12px; margin-left: 10px; cursor: pointer;" title="Reserve o'yinchi - starter tanlangan bo'lsa, bosib starts ko'chiring">🔹 Reserve</span>`;

      return `
      <div class="player-input-row ${isBlocked ? "player-blocked" : ""} ${
        isStarter ? "player-starter" : "player-reserve"
      }" data-player-id="${
        player.PlayerID
      }" data-team-type="${teamType}" data-original-starter="${isStarter}">
        <div class="player-info">
          <div class="player-shirt-number-small">${
            player.shirtNumber || ""
          }</div>
          <span><strong>${player.name}</strong></span>
          ${starterBadge}
          ${
            isBlocked
              ? `<span class="blocked-badge" style="color: red; font-size: 12px; margin-left: 10px;">⚠️ ${blockedReason}</span>`
              : ""
          }
        </div>
        <div class="player-stats-inputs">
          <div class="stat-input-group">
            <label>Gollar:</label>
            <select id="${prefix}-goals" class="stat-input goal-select-mobile" ${finalDisabledAttr}>
              ${[...Array(11).keys()]
                .map((i) => `<option value="${i}">${i}</option>`)
                .join("")}
            </select>
          </div>
          <div class="stat-input-group">
            <label>Assistlar:</label>
            <select id="${prefix}-assists" class="stat-input goal-select-mobile" ${finalDisabledAttr}>
              ${[...Array(11).keys()]
                .map((i) => `<option value="${i}">${i}</option>`)
                .join("")}
            </select>
          </div>
          <div class="stat-input-group">
            <label>Sariq:</label>
            <input type="checkbox" id="${prefix}-yellow" class="stat-checkbox" ${finalDisabledAttr}>
          </div>
          <div class="stat-input-group">
            <label>Qizil:</label>
            <input type="checkbox" id="${prefix}-red" class="stat-checkbox" ${finalDisabledAttr}>
          </div>
          <div class="stat-input-group">
            <label>Jarohat:</label>
            <input type="checkbox" id="${prefix}-injury" class="stat-checkbox" ${finalDisabledAttr}>
          </div>
          ${
            showUnblockCheckbox
              ? `
          <div class="stat-input-group" style="margin-left: 10px;">
            <label style="color: green; font-weight: bold;">Unblock:</label>
            <input type="checkbox" id="${prefix}-unblock" class="stat-checkbox unblock-checkbox">
          </div>
          `
              : ""
          }
        </div>
      </div>
    `;
    })
    .join("");
}

// ================= STARTER CLICK FUNKSIYASI =================
let selectedStarterPlayer = null; // Tanlangan starter o'yinchi

function setupStarterClick(matchDiv, homeTeam, awayTeam) {
  const matchKey = `${homeTeam}-${awayTeam}`;

  // Birinchi starts egalarini saqlash (modal ochilganda starter: true bo'lgan o'yinchilar)
  if (!starterSubstitutions[matchKey]) {
    starterSubstitutions[matchKey] = {
      home: { added: [], removed: [], originalStarters: [] },
      away: { added: [], removed: [], originalStarters: [] },
    };

    // Birinchi starts egalarini saqlash
    const homePlayers = matchDiv.querySelectorAll(
      `[data-team-type="home"][data-original-starter="true"]`
    );
    const awayPlayers = matchDiv.querySelectorAll(
      `[data-team-type="away"][data-original-starter="true"]`
    );

    homePlayers.forEach((playerRow) => {
      const playerId = parseInt(playerRow.getAttribute("data-player-id"));
      starterSubstitutions[matchKey].home.originalStarters.push(playerId);
    });

    awayPlayers.forEach((playerRow) => {
      const playerId = parseInt(playerRow.getAttribute("data-player-id"));
      starterSubstitutions[matchKey].away.originalStarters.push(playerId);
    });
  }

  // Barcha o'yinchi rowlarni topish
  const allPlayerRows = matchDiv.querySelectorAll(".player-input-row");

  allPlayerRows.forEach((playerRow) => {
    const playerId = parseInt(playerRow.getAttribute("data-player-id"));
    const teamType = playerRow.getAttribute("data-team-type");
    const isStarter =
      playerRow.getAttribute("data-original-starter") === "true";

    // Click event listener
    playerRow.addEventListener("click", function (e) {
      // Agar input yoki checkbox ustiga bosilgan bo'lsa, click ni e'tiborsiz qoldirish
      if (
        e.target.tagName === "INPUT" ||
        e.target.tagName === "SELECT" ||
        e.target.tagName === "LABEL" ||
        e.target.closest("select") ||
        e.target.closest("input[type='checkbox']")
      ) {
        return;
      }

      if (isStarter) {
        // Starter o'yinchi tanlandi
        // Avvalgi tanlangan o'yinchini tozalash
        if (
          selectedStarterPlayer &&
          selectedStarterPlayer.matchKey === matchKey
        ) {
          const prevRow = matchDiv.querySelector(
            `[data-player-id="${selectedStarterPlayer.playerId}"][data-team-type="${selectedStarterPlayer.teamType}"]`
          );
          if (prevRow) {
            prevRow.style.backgroundColor = "";
            prevRow.style.border = "";
            // Strelkani olib tashlash
            const prevArrow = prevRow.querySelector(".starter-arrow");
            if (prevArrow) prevArrow.remove();
          }
        }

        // Yangi tanlangan o'yinchi
        selectedStarterPlayer = { playerId, teamType, matchKey };
        playerRow.style.backgroundColor = "#fff3e0";
        playerRow.style.border = "2px solid #ff9800";

        // Qizil strelka qo'shish (pastga qaragan) - tanlangan holat
        let arrow = playerRow.querySelector(".starter-arrow");
        if (!arrow) {
          arrow = document.createElement("span");
          arrow.className = "starter-arrow starter-arrow-red";
          arrow.innerHTML = "🔻";
          arrow.style.cssText =
            "position: absolute; right: 10px; top: 50%; transform: translateY(-50%); font-size: 20px; color: #f44336; z-index: 10; pointer-events: none;";
          playerRow.style.position = "relative";
          const playerInfo = playerRow.querySelector(".player-info");
          if (playerInfo) {
            playerInfo.style.position = "relative";
            playerInfo.appendChild(arrow);
          }
        }
      } else if (
        selectedStarterPlayer &&
        selectedStarterPlayer.teamType === teamType &&
        selectedStarterPlayer.matchKey === matchKey
      ) {
        // Reserve o'yinchi ustiga bosildi va starter tanlangan
        const selectedPlayerId = selectedStarterPlayer.playerId;

        if (selectedPlayerId === playerId) return; // O'ziga ko'chirish mumkin emas

        // Starter o'yinchi va target o'yinchi rowlarni topish
        const selectedPlayerRow = matchDiv.querySelector(
          `[data-player-id="${selectedPlayerId}"][data-team-type="${teamType}"]`
        );

        if (!selectedPlayerRow || !playerRow) return;

        // Starter badgelarni almashtirish
        const selectedBadge =
          selectedPlayerRow.querySelector(".starter-draggable");
        const targetBadge = playerRow.querySelector(".starter-drop-zone");

        if (!selectedBadge || !targetBadge) return;

        // Badgelarni yangilash
        selectedBadge.classList.remove("starter-draggable");
        selectedBadge.classList.add("starter-drop-zone");
        selectedBadge.setAttribute("data-original-starter", "false");
        selectedBadge.style.color = "gray";
        selectedBadge.style.fontSize = "12px";
        selectedBadge.style.cursor = "pointer";
        selectedBadge.textContent = "🔹 Reserve";

        targetBadge.classList.remove("starter-drop-zone");
        targetBadge.classList.add("starter-draggable");
        targetBadge.setAttribute("data-original-starter", "true");
        targetBadge.style.color = "green";
        targetBadge.style.fontSize = "16px";
        targetBadge.style.fontWeight = "bold";
        targetBadge.style.cursor = "pointer";
        targetBadge.textContent = "⭐ Starter";

        // Row classlarni yangilash
        selectedPlayerRow.classList.remove("player-starter");
        selectedPlayerRow.classList.add("player-reserve");
        selectedPlayerRow.setAttribute("data-original-starter", "false");
        selectedPlayerRow.style.backgroundColor = "#ffebee";
        selectedPlayerRow.style.border = "2px solid #f44336";

        playerRow.classList.remove("player-reserve");
        playerRow.classList.add("player-starter");
        playerRow.setAttribute("data-original-starter", "true");
        playerRow.style.backgroundColor = "#e8f5e9";
        playerRow.style.border = "2px solid #4caf50";

        // Strelkalarni qo'shish
        // Chiqgan o'yinchi (qizil strelka - pastga)
        let redArrow = selectedPlayerRow.querySelector(".starter-arrow");
        if (!redArrow) {
          redArrow = document.createElement("span");
          redArrow.className = "starter-arrow starter-arrow-red";
          redArrow.innerHTML = "🔻";
          redArrow.style.cssText =
            "position: absolute; right: 10px; top: 50%; transform: translateY(-50%); font-size: 20px; color: #f44336; z-index: 10; pointer-events: none;";
          selectedPlayerRow.style.position = "relative";
          const selectedPlayerInfo =
            selectedPlayerRow.querySelector(".player-info");
          if (selectedPlayerInfo) {
            selectedPlayerInfo.style.position = "relative";
            selectedPlayerInfo.appendChild(redArrow);
          }
        }

        // Kirgan o'yinchi (yashil strelka - yuqoriga)
        let greenArrow = playerRow.querySelector(".starter-arrow");
        if (!greenArrow) {
          greenArrow = document.createElement("span");
          greenArrow.className = "starter-arrow starter-arrow-green";
          greenArrow.innerHTML = "🔺";
          greenArrow.style.cssText =
            "position: absolute; right: 10px; top: 50%; transform: translateY(-50%); font-size: 20px; color: #4caf50; z-index: 10; pointer-events: none;";
          playerRow.style.position = "relative";
          const targetPlayerInfo = playerRow.querySelector(".player-info");
          if (targetPlayerInfo) {
            targetPlayerInfo.style.position = "relative";
            targetPlayerInfo.appendChild(greenArrow);
          }
        }

        // Inputlarni enable/disable qilish
        const selectedInputs = selectedPlayerRow.querySelectorAll(
          ".stat-input, .stat-checkbox"
        );
        selectedInputs.forEach((input) => {
          input.disabled = true;
        });

        const targetInputs = playerRow.querySelectorAll(
          ".stat-input, .stat-checkbox"
        );
        targetInputs.forEach((input) => {
          if (
            !input
              .closest(".player-input-row")
              .classList.contains("player-blocked")
          ) {
            input.disabled = false;
          }
        });

        // starterSubstitutions obyektini yangilash
        const substitutions = starterSubstitutions[matchKey][teamType];

        // Eski starter removed ga qo'shish (agar original starter bo'lsa)
        if (substitutions.originalStarters.includes(selectedPlayerId)) {
          if (!substitutions.removed.includes(selectedPlayerId)) {
            substitutions.removed.push(selectedPlayerId);
          }
        }

        // Yangi starter added ga qo'shish (agar original reserve bo'lsa)
        if (!substitutions.originalStarters.includes(playerId)) {
          if (!substitutions.added.includes(playerId)) {
            substitutions.added.push(playerId);
          }
        }

        // Yangi starter added dan o'chirish (agar oldin removed bo'lgan bo'lsa)
        const removedIndex = substitutions.removed.indexOf(playerId);
        if (removedIndex > -1) {
          substitutions.removed.splice(removedIndex, 1);
        }

        // Eski starter added dan o'chirish (agar oldin added bo'lgan bo'lsa)
        const addedIndex = substitutions.added.indexOf(selectedPlayerId);
        if (addedIndex > -1) {
          substitutions.added.splice(addedIndex, 1);
        }

        // Tanlangan o'yinchini tozalash
        selectedStarterPlayer = null;

        // Event listenerlarni qayta qo'shish
        setupStarterClick(matchDiv, homeTeam, awayTeam);
      }
    });
  });
}

// Modalni yopish
document.getElementById("closeModal").addEventListener("click", () => {
  document.getElementById("updateScoreModal").style.display = "none"; // Modalni yopish
  closePlayerStatsFloatingPanel(); // Floating panelni ham yopish
});

// Saqlash tugmasini tekshirish
document
  .getElementById("updateScoreSubmitBtn")
  .addEventListener("click", (event) => {
    event.preventDefault(); // Formani yuborishni to'xtatish
    document
      .getElementById("updateScoreForm")
      .dispatchEvent(new Event("submit"));
  });

// Local teams data ni yangilash
function updateLocalTeamsData(matchData) {
  const homeTeam = teams.find((t) => t.name === matchData.homeTeam);
  const awayTeam = teams.find((t) => t.name === matchData.awayTeam);

  if (!homeTeam || !awayTeam) return;

  // Joriy sana
  const today = new Date();
  const matchDate = `${today.getDate().toString().padStart(2, "0")}.${(
    today.getMonth() + 1
  )
    .toString()
    .padStart(2, "0")}.${today.getFullYear()}`;

  // Helper function to get total rounds for a league
  const getTotalRoundsForLeague = (league) => {
    const rounds = {
      "premier-liga": 38,
      "la-liga": 38,
      "serie-a": 38,
      bundesliga: 34,
      "ligue-1": 34,
    };
    return rounds[league] || 38;
  };

  // Get league from team
  const getLeagueFromTeam = (team) => {
    if (team.league) return team.league;
    if (team.logo) {
      const match = team.logo.match(/\.\/([^\/]+)\//);
      if (match) return match[1];
    }
    return "unknown";
  };

  // Round ni olish (mavjud round + 1)
  const currentRound = Math.max(homeTeam.round || 0, awayTeam.round || 0);
  const newRound = currentRound + 1;

  // Result hisoblash
  let homeResult = "draw";
  let awayResult = "draw";
  if (matchData.homeGoals > matchData.awayGoals) {
    homeResult = "win";
    awayResult = "loss";
  } else if (matchData.homeGoals < matchData.awayGoals) {
    homeResult = "loss";
    awayResult = "win";
  }

  // Yangi o'yin ma'lumotlari
  const newMatch = {
    matchDay: newRound,
    matchDate: matchDate,
    home: matchData.homeTeam,
    away: matchData.awayTeam,
    result: homeResult,
    homeGol: matchData.homeGoals,
    awayGol: matchData.awayGoals,
    homeTeamID: homeTeam.id,
    awayTeamID: awayTeam.id,
    homeGoalScorers: matchData.homeGoalScorers || [],
    awayGoalScorers: matchData.awayGoalScorers || [],
    homeAssists: matchData.homeAssists || [],
    awayAssists: matchData.awayAssists || [],
    homeYellowCards: matchData.homeYellowCards || [],
    awayYellowCards: matchData.awayYellowCards || [],
    homeRedCards: matchData.homeRedCards || [],
    awayRedCards: matchData.awayRedCards || [],
    homeInjuries: matchData.homeInjuries || [],
    awayInjuries: matchData.awayInjuries || [],
  };

  // lastFiveMatch ga qo'shish (birinchi o'ringa)
  if (!homeTeam.l5m) homeTeam.l5m = [];
  if (!awayTeam.l5m) awayTeam.l5m = [];

  homeTeam.l5m.unshift(newMatch);
  awayTeam.l5m.unshift(newMatch);

  // Barcha matchlar saqlanib boradi, faqat ko'rsatishda oxirgi 5 tasi olinadi

  // Home team stats yangilash (uy o'yini)
  if (!homeTeam.h)
    homeTeam.h = {
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
    };
  homeTeam.h.played += 1;
  homeTeam.h.goalsFor += matchData.homeGoals;
  homeTeam.h.goalsAgainst += matchData.awayGoals;
  homeTeam.h.goalDifference = homeTeam.h.goalsFor - homeTeam.h.goalsAgainst;

  if (homeResult === "win") {
    homeTeam.h.wins += 1;
    homeTeam.points = (homeTeam.points || 0) + 3;
  } else if (homeResult === "draw") {
    homeTeam.h.draws += 1;
    homeTeam.points = (homeTeam.points || 0) + 1;
  } else {
    homeTeam.h.losses += 1;
  }

  // Away team stats yangilash (mehmon o'yini)
  if (!awayTeam.a)
    awayTeam.a = {
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
    };
  awayTeam.a.played += 1;
  awayTeam.a.goalsFor += matchData.awayGoals;
  awayTeam.a.goalsAgainst += matchData.homeGoals;
  awayTeam.a.goalDifference = awayTeam.a.goalsFor - awayTeam.a.goalsAgainst;

  if (awayResult === "win") {
    awayTeam.a.wins += 1;
    awayTeam.points = (awayTeam.points || 0) + 3;
  } else if (awayResult === "draw") {
    awayTeam.a.draws += 1;
    awayTeam.points = (awayTeam.points || 0) + 1;
  } else {
    awayTeam.a.losses += 1;
  }

  // Round yangilash va roundsLeft hisoblash
  homeTeam.round = newRound;
  awayTeam.round = newRound;
  const homeLeague = getLeagueFromTeam(homeTeam);
  const awayLeague = getLeagueFromTeam(awayTeam);
  const homeTotalRounds = getTotalRoundsForLeague(homeLeague);
  const awayTotalRounds = getTotalRoundsForLeague(awayLeague);
  homeTeam.roundsLeft = homeTotalRounds - newRound;
  awayTeam.roundsLeft = awayTotalRounds - newRound;

  // TopPlayers statistikalarini yangilash
  updatePlayersStats(homeTeam, matchData, "home");
  updatePlayersStats(awayTeam, matchData, "away");

  // Position yangilash (points bo'yicha sort qilib)
  updatePositions();
}

// O'yinchilar statistikalarini yangilash
function updatePlayersStats(team, matchData, teamType) {
  if (!team.tp) return;

  const goalScorers =
    teamType === "home" ? matchData.homeGoalScorers : matchData.awayGoalScorers;
  const assists =
    teamType === "home" ? matchData.homeAssists : matchData.awayAssists;
  const yellowCards =
    teamType === "home" ? matchData.homeYellowCards : matchData.awayYellowCards;
  const redCards =
    teamType === "home" ? matchData.homeRedCards : matchData.awayRedCards;
  const injuries =
    teamType === "home" ? matchData.homeInjuries : matchData.awayInjuries;

  team.tp.forEach((player) => {
    // Gollar
    const playerGoals = goalScorers.filter(
      (g) => g.playerID === player.PlayerID
    ).length;
    if (playerGoals > 0) {
      player.gols = (player.gols || 0) + playerGoals;
    }

    // Assistlar
    const playerAssists = assists.filter(
      (a) => a.playerID === player.PlayerID
    ).length;
    if (playerAssists > 0) {
      player.assists = (player.assists || 0) + playerAssists;
    }

    // Sariq kartochka
    const hasYellow = yellowCards.some((y) => y.playerID === player.PlayerID);
    if (hasYellow) {
      player.yellowCards = (player.yellowCards || 0) + 1;
      // Agar 2 ta sariq bo'lsa, keyingi o'yinda maydonga tushmaydi
      if (player.yellowCards >= 2) {
        player.nextMatch = false;
      }
    }

    // Qizil kartochka
    const hasRed = redCards.some((r) => r.playerID === player.PlayerID);
    if (hasRed) {
      player.redCards = (player.redCards || 0) + 1;
      player.nextMatch = false; // Qizil olgan o'yinchi keyingi o'yinda maydonga tushmaydi
    }

    // Jarohat
    const hasInjury = injuries.some((i) => i.playerID === player.PlayerID);
    if (hasInjury) {
      player.injury = true;
    }
  });
}

// Ketma-ket 2 ta sariq kartochka tekshiruvi
function checkConsecutiveYellowCards(team, playerID) {
  if (!team || !team.l5m || team.l5m.length < 2) {
    return false;
  }

  // Oxirgi 2 ta o'yinni tekshirish
  const lastTwoMatches = team.l5m.slice(0, 2);

  for (let i = 0; i < lastTwoMatches.length; i++) {
    const match = lastTwoMatches[i];
    const isHomeTeam = match.home === team.name;
    const yellowCards = isHomeTeam
      ? match.homeYellowCards || []
      : match.awayYellowCards || [];

    const hasYellow = yellowCards.some(
      (y) => y.playerID === playerID && y.yellowCard === true
    );
    if (!hasYellow) {
      return false; // Ketma-ket emas
    }
  }

  return true; // Ketma-ket 2 ta sariq kartochka
}

// lastFiveMatch da qizil kartochka tekshiruvi
function checkRedCardInLastMatch(team, playerID) {
  if (!team || !team.l5m || team.l5m.length === 0) {
    return false;
  }

  // Oxirgi o'yinni tekshirish
  const lastMatch = team.l5m[0];
  const isHomeTeam = lastMatch.home === team.name;
  const redCards = isHomeTeam
    ? lastMatch.homeRedCards || []
    : lastMatch.awayRedCards || [];

  return redCards.some((r) => r.playerID === playerID && r.redCard === true);
}

// Position yangilash (points bo'yicha)
function updatePositions() {
  const sortedTeams = [...teams].sort((a, b) => {
    // Avval points bo'yicha
    if ((b.points || 0) !== (a.points || 0)) {
      return (b.points || 0) - (a.points || 0);
    }
    // Keyin goal difference bo'yicha
    const aGD = (a.h?.gd || 0) + (a.a?.gd || 0);
    const bGD = (b.h?.gd || 0) + (b.a?.gd || 0);
    return bGD - aGD;
  });

  sortedTeams.forEach((team, index) => {
    const originalTeam = teams.find((t) => t.id === team.id);
    if (originalTeam) {
      originalTeam.position = index + 1;
    }
  });
}

// Statlarni yangilash funksiyasi (eski funksiya - compatibility uchun)
function updateTeamStats(homeTeam, awayTeam, homeGoals, awayGoals) {
  // Bu funksiya allaqachon updateLocalTeamsData da bajarilgan
  // Faqat dropdown ni yangilash
  renderDropdown("teamSelect", "teamDropdown");
}

// ================= ISHODSHOTS MODAL =================
// IshodShots modalini ochish
function openIshodShotsModal() {
  if (matches.length === 0) {
    showErrorMessage("⚠️ Iltimos, avval kamida bitta match qo'shing!");
    const ishodShotsCheckbox = document.getElementById("ishodShotsCheckbox");
    if (ishodShotsCheckbox) {
      ishodShotsCheckbox.checked = false;
    }
    return;
  }

  const modal = document.getElementById("ishodShotsModal");
  const container = document.getElementById("ishodShotsMatchesContainer");

  if (!modal || !container) return;

  container.innerHTML = "";

  // Har bir match uchun outcomes'larni ko'rsatish
  matches.forEach((match, index) => {
    const matchKey = `${match.home}-${match.away}`;
    const stats = calculateMatchStatistics(match);

    if (!stats) {
      console.warn("Stats topilmadi:", match);
      return;
    }

    // Barcha mumkin bo'lgan outcomes'larni generatsiya qilish
    const allOutcomes = generateAllOutcomesForMatch(match, stats);

    // Avvalgi tanlangan outcomes'larni yuklash
    const savedOutcomes = selectedOutcomes[matchKey] || {
      homePool: [],
      awayPool: [],
    };

    // Match container yaratish
    const matchDiv = document.createElement("div");
    matchDiv.className = "ishod-shots-match-container";
    matchDiv.style.cssText =
      "margin-bottom: 30px; padding: 20px; background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);";

    // Tanlangan outcomes'larni ko'rsatish
    const selectedHomeCount = savedOutcomes.homePool.length;
    const selectedAwayCount = savedOutcomes.awayPool.length;

    matchDiv.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 2px solid #e0e0e0;">
        <img src="${
          match.homeLogo
        }" style="width: 40px; height: 40px; object-fit: contain;">
        <strong style="font-size: 18px;">${match.home}</strong>
        <span style="color: #666;">vs</span>
        <strong style="font-size: 18px;">${match.away}</strong>
        <img src="${
          match.awayLogo
        }" style="width: 40px; height: 40px; object-fit: contain;">
      </div>
      
      <div class="outcomes-grid-container" style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
        <!-- Uy jamoa outcomes -->
        <div class="outcomes-column">
          <h3 style="margin: 0 0 15px 0; color: #4caf50; font-size: 16px;">
            🏠 Uy jamoa outcomes 
            ${
              selectedHomeCount > 0
                ? `<span style="background: #4caf50; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; margin-left: 8px;">${selectedHomeCount} tanlangan</span>`
                : ""
            }
          </h3>
          ${
            selectedHomeCount > 0
              ? `
            <div id="selectedHomeOutcomes-${index}" style="margin-bottom: 15px; padding: 12px; background: #e8f5e9; border-radius: 8px; border-left: 3px solid #4caf50;">
              <div style="font-size: 13px; color: #2e7d32; margin-bottom: 10px; font-weight: 600;">✅ Tanlangan outcomes (${selectedHomeCount}):</div>
              <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                ${savedOutcomes.homePool
                  .map(
                    (outcome) => `
                  <span style="background: #4caf50; color: white; padding: 6px 12px; border-radius: 6px; font-size: 13px; opacity: 1; display: inline-block; font-weight: 500; box-shadow: 0 2px 4px rgba(76, 175, 80, 0.3);">${outcome}</span>
                `
                  )
                  .join("")}
              </div>
            </div>
          `
              : ""
          }
          <div id="homeOutcomes-${index}" class="outcomes-list" style="display: flex; flex-direction: column; gap: 8px;">
            <!-- Outcomes bu yerda render qilinadi -->
          </div>
        </div>
        
        <!-- Mehmon jamoa outcomes -->
        <div class="outcomes-column">
          <h3 style="margin: 0 0 15px 0; color: #2196F3; font-size: 16px;">
            🏟 Mehmon jamoa outcomes
            ${
              selectedAwayCount > 0
                ? `<span style="background: #2196F3; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; margin-left: 8px;">${selectedAwayCount} tanlangan</span>`
                : ""
            }
          </h3>
          ${
            selectedAwayCount > 0
              ? `
            <div id="selectedAwayOutcomes-${index}" style="margin-bottom: 15px; padding: 12px; background: #e3f2fd; border-radius: 8px; border-left: 3px solid #2196F3;">
              <div style="font-size: 13px; color: #1565c0; margin-bottom: 10px; font-weight: 600;">✅ Tanlangan outcomes (${selectedAwayCount}):</div>
              <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                ${savedOutcomes.awayPool
                  .map(
                    (outcome) => `
                  <span style="background: #2196F3; color: white; padding: 6px 12px; border-radius: 6px; font-size: 13px; opacity: 1; display: inline-block; font-weight: 500; box-shadow: 0 2px 4px rgba(33, 150, 243, 0.3);">${outcome}</span>
                `
                  )
                  .join("")}
              </div>
            </div>
          `
              : ""
          }
          <div id="awayOutcomes-${index}" class="outcomes-list" style="display: flex; flex-direction: column; gap: 8px;">
            <!-- Outcomes bu yerda render qilinadi -->
          </div>
        </div>
      </div>
    `;

    container.appendChild(matchDiv);

    // Uy jamoa outcomes'larni render qilish
    const homeOutcomesContainer = matchDiv.querySelector(
      `#homeOutcomes-${index}`
    );
    allOutcomes.homePool.forEach((outcome) => {
      const isSelected = savedOutcomes.homePool.includes(outcome);
      const outcomeBtn = createOutcomeButton(
        outcome,
        isSelected,
        "home",
        index,
        matchKey
      );
      homeOutcomesContainer.appendChild(outcomeBtn);
    });

    // Mehmon jamoa outcomes'larni render qilish
    const awayOutcomesContainer = matchDiv.querySelector(
      `#awayOutcomes-${index}`
    );
    allOutcomes.awayPool.forEach((outcome) => {
      const isSelected = savedOutcomes.awayPool.includes(outcome);
      const outcomeBtn = createOutcomeButton(
        outcome,
        isSelected,
        "away",
        index,
        matchKey
      );
      awayOutcomesContainer.appendChild(outcomeBtn);
    });
  });

  modal.style.display = "block";
}

// Outcome button yaratish
function createOutcomeButton(
  outcome,
  isSelected,
  poolType,
  matchIndex,
  matchKey
) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `outcome-button ${isSelected ? "selected" : ""}`;
  button.dataset.outcome = outcome;
  button.dataset.poolType = poolType;
  button.dataset.matchKey = matchKey;

  // Button ichida text va galichka
  button.innerHTML = isSelected
    ? `<span style="display: flex; align-items: center; gap: 8px;"><span style="color: #4caf50; font-size: 16px;">✅</span><span style="color: #333;">${outcome}</span></span>`
    : outcome;

  // Birinchi bosilganda qora, keyin yashil
  // isSelected false bo'lsa - qora (default)
  // isSelected true bo'lsa - yashil (selected)
  button.style.cssText = `
    padding: 12px 16px;
    background: ${isSelected ? "#f5f5f5" : "#f5f5f5"};
    color: ${isSelected ? "#333" : "#333"};
    border: 2px solid ${isSelected ? "#4caf50" : "#ddd"};
    border-radius: 8px;
    cursor: pointer;
    font-size: 14px;
    font-weight: ${isSelected ? "600" : "400"};
    text-align: left;
    transition: all 0.2s;
  `;

  button.addEventListener("click", (e) => {
    e.stopPropagation(); // Modal o'chib ketishini oldini olish
    toggleOutcomeSelection(button, matchKey, poolType);
  });

  button.addEventListener("mouseenter", () => {
    if (!isSelected) {
      button.style.background = "#e8f5e9";
      button.style.borderColor = "#4caf50";
    }
  });

  button.addEventListener("mouseleave", () => {
    if (!isSelected) {
      button.style.background = "#f5f5f5";
      button.style.borderColor = "#ddd";
    }
  });

  return button;
}

// Outcome tanlash/yechish
function toggleOutcomeSelection(button, matchKey, poolType) {
  const outcome = button.dataset.outcome;
  const isSelected = button.classList.contains("selected");

  if (!selectedOutcomes[matchKey]) {
    selectedOutcomes[matchKey] = { homePool: [], awayPool: [] };
  }

  if (isSelected) {
    // Tanlovni olib tashlash - galichka olib tashlash
    button.classList.remove("selected");
    button.style.background = "#f5f5f5";
    button.style.color = "#333";
    button.style.borderColor = "#ddd";
    button.style.fontWeight = "400";
    button.innerHTML = outcome; // Galichka olib tashlash

    if (poolType === "home") {
      selectedOutcomes[matchKey].homePool = selectedOutcomes[
        matchKey
      ].homePool.filter((o) => o !== outcome);
    } else {
      selectedOutcomes[matchKey].awayPool = selectedOutcomes[
        matchKey
      ].awayPool.filter((o) => o !== outcome);
    }
  } else {
    // Tanlash - galichka qo'shish, yozuv rangi qora bo'lib qoladi
    button.classList.add("selected");
    button.style.background = "#f5f5f5";
    button.style.color = "#333";
    button.style.borderColor = "#4caf50";
    button.style.fontWeight = "600";
    button.style.opacity = "1";
    button.innerHTML = `<span style="display: flex; align-items: center; gap: 8px;"><span style="color: #4caf50; font-size: 16px;">✅</span><span style="color: #333;">${outcome}</span></span>`;

    if (poolType === "home") {
      if (!selectedOutcomes[matchKey].homePool.includes(outcome)) {
        selectedOutcomes[matchKey].homePool.push(outcome);
      }
    } else {
      if (!selectedOutcomes[matchKey].awayPool.includes(outcome)) {
        selectedOutcomes[matchKey].awayPool.push(outcome);
      }
    }
  }

  // Tanlangan outcomes'larni yangilash
  updateSelectedOutcomesDisplay(matchKey, poolType);
}

// Tanlangan outcomes'larni ko'rsatishni yangilash
function updateSelectedOutcomesDisplay(matchKey, poolType) {
  const matchIndex = matches.findIndex(
    (m) => `${m.home}-${m.away}` === matchKey
  );
  if (matchIndex === -1) return;

  const savedOutcomes = selectedOutcomes[matchKey] || {
    homePool: [],
    awayPool: [],
  };

  // Uy jamoa outcomes yangilash
  const selectedHomeContainer = document.getElementById(
    `selectedHomeOutcomes-${matchIndex}`
  );
  if (selectedHomeContainer) {
    if (savedOutcomes.homePool.length > 0) {
      const count = savedOutcomes.homePool.length;
      selectedHomeContainer.innerHTML = `
        <div style="font-size: 13px; color: #2e7d32; margin-bottom: 10px; font-weight: 600;">✅ Tanlangan outcomes (${count}):</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          ${savedOutcomes.homePool
            .map(
              (outcome) => `
            <span style="background: #4caf50; color: white; padding: 6px 12px; border-radius: 6px; font-size: 13px; opacity: 1; display: inline-block; font-weight: 500; box-shadow: 0 2px 4px rgba(76, 175, 80, 0.3);">${outcome}</span>
          `
            )
            .join("")}
        </div>
      `;
      selectedHomeContainer.style.background = "#e8f5e9";
      selectedHomeContainer.style.display = "block";
    } else {
      selectedHomeContainer.style.display = "none";
    }
  }

  // Mehmon jamoa outcomes yangilash
  const selectedAwayContainer = document.getElementById(
    `selectedAwayOutcomes-${matchIndex}`
  );
  if (selectedAwayContainer) {
    if (savedOutcomes.awayPool.length > 0) {
      const count = savedOutcomes.awayPool.length;
      selectedAwayContainer.innerHTML = `
        <div style="font-size: 13px; color: #1565c0; margin-bottom: 10px; font-weight: 600;">✅ Tanlangan outcomes (${count}):</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          ${savedOutcomes.awayPool
            .map(
              (outcome) => `
            <span style="background: #2196F3; color: white; padding: 6px 12px; border-radius: 6px; font-size: 13px; opacity: 1; display: inline-block; font-weight: 500; box-shadow: 0 2px 4px rgba(33, 150, 243, 0.3);">${outcome}</span>
          `
            )
            .join("")}
        </div>
      `;
      selectedAwayContainer.style.background = "#e3f2fd";
      selectedAwayContainer.style.display = "block";
    } else {
      selectedAwayContainer.style.display = "none";
    }
  }

  // Header'dagi counter yangilash
  const homeOutcomesContainer = document.getElementById(
    `homeOutcomes-${matchIndex}`
  );
  if (homeOutcomesContainer) {
    const homeHeader = homeOutcomesContainer.parentElement?.querySelector("h3");
    if (homeHeader) {
      const count = savedOutcomes.homePool.length;
      if (count > 0) {
        homeHeader.innerHTML = `🏠 Uy jamoa outcomes <span style="background: #4caf50; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; margin-left: 8px;">${count} tanlangan</span>`;
      } else {
        homeHeader.innerHTML = `🏠 Uy jamoa outcomes`;
      }
    }
  }

  const awayOutcomesContainer = document.getElementById(
    `awayOutcomes-${matchIndex}`
  );
  if (awayOutcomesContainer) {
    const awayHeader = awayOutcomesContainer.parentElement?.querySelector("h3");
    if (awayHeader) {
      const count = savedOutcomes.awayPool.length;
      if (count > 0) {
        awayHeader.innerHTML = `🏟 Mehmon jamoa outcomes <span style="background: #2196F3; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; margin-left: 8px;">${count} tanlangan</span>`;
      } else {
        awayHeader.innerHTML = `🏟 Mehmon jamoa outcomes`;
      }
    }
  }
}

// Barcha outcomes'larni generatsiya qilish (tanlash uchun)
function generateAllOutcomesForMatch(match, stats) {
  const homePool = [];
  const awayPool = [];

  // Get exact score predictions
  const homeMostLikely = stats.homeGoalProbabilities?.reduce((max, current) =>
    current.probability > max.probability ? current : max
  ) || { goals: Math.round(stats.homeAvgGoals || 1.0) };

  const awayMostLikely = stats.awayGoalProbabilities?.reduce((max, current) =>
    current.probability > max.probability ? current : max
  ) || { goals: Math.round(stats.awayAvgGoals || 1.0) };

  const homeGoalsExpected = homeMostLikely.goals;
  const awayGoalsExpected = awayMostLikely.goals;
  const homeAvgGoals = stats.homeAvgGoals || homeGoalsExpected;
  const awayAvgGoals = stats.awayAvgGoals || awayGoalsExpected;

  // Calculate probabilities
  const homeWinProb =
    homeGoalsExpected > awayGoalsExpected
      ? 0.6
      : homeGoalsExpected === awayGoalsExpected
      ? 0.3
      : 0.1;
  const awayWinProb =
    awayGoalsExpected > homeGoalsExpected
      ? 0.6
      : awayGoalsExpected === homeGoalsExpected
      ? 0.3
      : 0.1;
  const drawProb = homeGoalsExpected === awayGoalsExpected ? 0.4 : 0.1;
  const bttsYesProb =
    homeGoalsExpected > 0 && awayGoalsExpected > 0 ? 0.7 : 0.3;
  const homeToScoreProb = homeGoalsExpected > 0 ? 0.85 : 0.15;
  const awayToScoreProb = awayGoalsExpected > 0 ? 0.85 : 0.15;
  const homeOver15Prob = calculateTeamOverGoalsProb(homeAvgGoals, 1.5);
  const awayOver15Prob = calculateTeamOverGoalsProb(awayAvgGoals, 1.5);
  const homeFirstHalfWinProb =
    homeGoalsExpected > awayGoalsExpected
      ? homeWinProb * 0.5
      : homeWinProb * 0.3;
  const awayFirstHalfWinProb =
    awayGoalsExpected > homeGoalsExpected
      ? awayWinProb * 0.5
      : awayWinProb * 0.3;
  const homeHandicap05Prob = calculateHandicapProbability(
    homeAvgGoals,
    awayAvgGoals,
    0.5,
    true
  );
  const homeHandicap1Prob = calculateHandicapProbability(
    homeAvgGoals,
    awayAvgGoals,
    1.0,
    true
  );
  const awayHandicap05Prob = calculateHandicapProbability(
    homeAvgGoals,
    awayAvgGoals,
    0.5,
    false
  );
  const awayHandicap1Prob = calculateHandicapProbability(
    homeAvgGoals,
    awayAvgGoals,
    1.0,
    false
  );
  const totalGoals = homeGoalsExpected + awayGoalsExpected;
  const over25Prob = totalGoals >= 3 ? 0.6 : 0.4;
  const under25Prob = totalGoals < 3 ? 0.6 : 0.4;

  // Get cards and corners
  const homeTeam = teams.find((t) => t.name === match.home);
  const awayTeam = teams.find((t) => t.name === match.away);
  const homeYellowCardsAvg = calculateAverageCards(homeTeam, true);
  const awayYellowCardsAvg = calculateAverageCards(awayTeam, true);
  const homeRedCardsAvg = calculateAverageCards(homeTeam, false);
  const awayRedCardsAvg = calculateAverageCards(awayTeam, false);
  const homeCornersAvg = calculateAverageCorners(homeTeam);
  const awayCornersAvg = calculateAverageCorners(awayTeam);

  // 🏠 Home Pool outcomes (Uy jamoa - G'1)
  homePool.push("G'1");
  homePool.push("Total 0,5 K");
  homePool.push("Total 2,5 K");
  homePool.push("Total 2,5 O");
  homePool.push("Total 3,5 O");
  homePool.push("Taymlar birida G'1");
  homePool.push("Taymlar birida X");
  homePool.push("Ketma-ket 2 Gol HA");
  homePool.push("Ketma-ket 2 Gol : Yo'q");
  homePool.push("1-taym T 0,5K");
  homePool.push("2-taym T 0,5K");
  homePool.push("Asosiy o'yin 12");
  homePool.push("Asosiy o'yin 1x");
  homePool.push("1-taym 1x");
  homePool.push("2-taym 1x");
  homePool.push("1-taym 12");
  homePool.push("2-taym 12");
  homePool.push("Asosiy O'yin Penalty:Yo'q");
  homePool.push("Dubl :Yo'q");

  // 🏟 Away Pool outcomes (Mehmon jamoa - G'2)
  awayPool.push("G'2");
  awayPool.push("Total 0,5 K");
  awayPool.push("Total 2,5 K");
  awayPool.push("Total 2,5 O");
  awayPool.push("Total 3,5 O");
  awayPool.push("Taymlar birida G'2");
  awayPool.push("Taymlar birida X");
  awayPool.push("Ketma-ket 2 Gol HA");
  awayPool.push("Ketma-ket 2 Gol : Yo'q");
  awayPool.push("1-taym T 0,5K");
  awayPool.push("2-taym T 0,5K");
  awayPool.push("Asosiy o'yin 12");
  awayPool.push("Asosiy o'yin 2x");
  awayPool.push("1-taym 2x");
  awayPool.push("2-taym 2x");
  awayPool.push("1-taym 12");
  awayPool.push("2-taym 12");
  awayPool.push("Asosiy O'yin Penalty:Yo'q");
  awayPool.push("Dubl :Yo'q");

  return { homePool, awayPool };
}

// Tanlangan outcomes'larni saqlash
function saveSelectedOutcomes() {
  // Tanlangan outcomes'larni tekshirish
  let hasSelection = false;
  for (const matchKey in selectedOutcomes) {
    if (
      selectedOutcomes[matchKey].homePool.length > 0 ||
      selectedOutcomes[matchKey].awayPool.length > 0
    ) {
      hasSelection = true;
      break;
    }
  }

  if (!hasSelection) {
    showErrorMessage("⚠️ Iltimos, kamida bitta match uchun outcomes tanlang!");
    return;
  }

  // Modalni yopish
  closeIshodShotsModalFunc();

  console.log("Tanlangan outcomes:", selectedOutcomes);
  showSuccessMessage("Outcomes muvaffaqiyatli saqlandi!");
}

// Modalni yopish
function closeIshodShotsModalFunc() {
  const modal = document.getElementById("ishodShotsModal");
  if (modal) {
    modal.style.display = "none";
  }
}

// ================= EXACT SCORE MODAL =================
// Exact Score modalini ochish
function openExactScoreModal() {
  if (matches.length === 0) {
    showErrorMessage("⚠️ Iltimos, avval kamida bitta match qo'shing!");
    const exactScoreCheckbox = document.getElementById("exactScoreCheckbox");
    if (exactScoreCheckbox) {
      exactScoreCheckbox.checked = false;
    }
    return;
  }

  const modal = document.getElementById("exactScoreModal");
  const container = document.getElementById("exactScoreMatchesContainer");

  if (!modal || !container) return;

  container.innerHTML = "";

  // Barcha mumkin bo'lgan exact scores (7-0 dan 0-7 gacha)
  const allScores = [];
  for (let home = 0; home <= 7; home++) {
    for (let away = 0; away <= 7; away++) {
      allScores.push(`${home}:${away}`);
    }
  }

  // Har bir match uchun exact scores'larni ko'rsatish
  matches.forEach((match, index) => {
    const matchKey = `${match.home}-${match.away}`;
    const savedScores = selectedExactScores[matchKey] || [];

    // Match container yaratish
    const matchDiv = document.createElement("div");
    matchDiv.className = "exact-score-match-container";
    matchDiv.style.cssText =
      "margin-bottom: 30px; padding: 20px; background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);";

    const selectedCount = savedScores.length;
    matchDiv.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 2px solid #e0e0e0;">
        <img src="${
          match.homeLogo
        }" style="width: 40px; height: 40px; object-fit: contain;">
        <strong style="font-size: 18px;">${match.home}</strong>
        <span style="color: #666;">vs</span>
        <strong style="font-size: 18px;">${match.away}</strong>
        <img src="${
          match.awayLogo
        }" style="width: 40px; height: 40px; object-fit: contain;">
        ${
          selectedCount > 0
            ? `<span style="background: #4caf50; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; margin-left: 8px;">${selectedCount} tanlangan</span>`
            : ""
        }
      </div>
      
      ${
        selectedCount > 0
          ? `
        <div id="selectedExactScores-${index}" style="margin-bottom: 15px; padding: 12px; background: #e8f5e9; border-radius: 8px; border-left: 3px solid #4caf50;">
          <div style="font-size: 13px; color: #2e7d32; margin-bottom: 10px; font-weight: 600;">✅ Tanlangan exact scores (${selectedCount}):</div>
          <div style="display: flex; flex-wrap: wrap; gap: 8px;">
            ${savedScores
              .map(
                (score) => `
              <span style="background: #4caf50; color: white; padding: 6px 12px; border-radius: 6px; font-size: 13px; opacity: 1; display: inline-block; font-weight: 500; box-shadow: 0 2px 4px rgba(76, 175, 80, 0.3);">${score}</span>
            `
              )
              .join("")}
          </div>
        </div>
      `
          : ""
      }
      
      <div style="display: grid; grid-template-columns: repeat(8, 1fr); gap: 8px;">
        ${allScores
          .map((score) => {
            const isSelected = savedScores.includes(score);
            return `
            <button 
              class="exact-score-button ${isSelected ? "selected" : ""}"
              data-score="${score}"
              data-match-key="${matchKey}"
              data-match-index="${index}"
              style="
                padding: 10px;
                background: ${isSelected ? "#f5f5f5" : "#f5f5f5"};
                color: ${isSelected ? "#333" : "#333"};
                border: 2px solid ${isSelected ? "#4caf50" : "#ddd"};
                border-radius: 6px;
                cursor: pointer;
                font-size: 13px;
                font-weight: ${isSelected ? "600" : "400"};
                transition: all 0.2s;
              "
            >
              ${
                isSelected
                  ? `<span style="display: flex; align-items: center; justify-content: center; gap: 4px;"><span style="color: #4caf50; font-size: 14px;">✅</span><span>${score}</span></span>`
                  : score
              }
            </button>
          `;
          })
          .join("")}
      </div>
    `;

    container.appendChild(matchDiv);

    // Button event listeners
    const buttons = matchDiv.querySelectorAll(".exact-score-button");
    buttons.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleExactScoreSelection(btn, matchKey);
      });
    });
  });

  modal.style.display = "block";
}

// Exact Score tanlash/yechish
function toggleExactScoreSelection(button, matchKey) {
  const score = button.dataset.score;
  const isSelected = button.classList.contains("selected");

  if (!selectedExactScores[matchKey]) {
    selectedExactScores[matchKey] = [];
  }

  if (isSelected) {
    // Tanlovni olib tashlash
    button.classList.remove("selected");
    button.style.borderColor = "#ddd";
    button.style.fontWeight = "400";
    button.innerHTML = score;
    selectedExactScores[matchKey] = selectedExactScores[matchKey].filter(
      (s) => s !== score
    );
  } else {
    // Tanlash
    button.classList.add("selected");
    button.style.borderColor = "#4caf50";
    button.style.fontWeight = "600";
    button.innerHTML = `<span style="display: flex; align-items: center; justify-content: center; gap: 4px;"><span style="color: #4caf50; font-size: 14px;">✅</span><span>${score}</span></span>`;
    if (!selectedExactScores[matchKey].includes(score)) {
      selectedExactScores[matchKey].push(score);
    }
  }

  // Tanlangan exact scores'larni yangilash
  updateSelectedExactScoresDisplay(matchKey);
}

// Tanlangan exact scores'larni ko'rsatishni yangilash
function updateSelectedExactScoresDisplay(matchKey) {
  const matchIndex = matches.findIndex(
    (m) => `${m.home}-${m.away}` === matchKey
  );
  if (matchIndex === -1) return;

  const savedScores = selectedExactScores[matchKey] || [];
  const selectedContainer = document.getElementById(
    `selectedExactScores-${matchIndex}`
  );

  if (selectedContainer) {
    if (savedScores.length > 0) {
      const count = savedScores.length;
      selectedContainer.innerHTML = `
        <div style="font-size: 13px; color: #2e7d32; margin-bottom: 10px; font-weight: 600;">✅ Tanlangan exact scores (${count}):</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          ${savedScores
            .map(
              (score) => `
            <span style="background: #4caf50; color: white; padding: 6px 12px; border-radius: 6px; font-size: 13px; opacity: 1; display: inline-block; font-weight: 500; box-shadow: 0 2px 4px rgba(76, 175, 80, 0.3);">${score}</span>
          `
            )
            .join("")}
        </div>
      `;
      selectedContainer.style.display = "block";
    } else {
      selectedContainer.style.display = "none";
    }
  }

  // Header'dagi counter yangilash
  const matchDiv = document
    .querySelector(`[data-match-key="${matchKey}"]`)
    ?.closest(".exact-score-match-container");
  if (matchDiv) {
    const header = matchDiv.querySelector("div:first-child");
    if (header) {
      const count = savedScores.length;
      const match = matches[matchIndex];
      header.innerHTML = `
        <img src="${
          match.homeLogo
        }" style="width: 40px; height: 40px; object-fit: contain;">
        <strong style="font-size: 18px;">${match.home}</strong>
        <span style="color: #666;">vs</span>
        <strong style="font-size: 18px;">${match.away}</strong>
        <img src="${
          match.awayLogo
        }" style="width: 40px; height: 40px; object-fit: contain;">
        ${
          count > 0
            ? `<span style="background: #4caf50; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; margin-left: 8px;">${count} tanlangan</span>`
            : ""
        }
      `;
    }
  }
}

// Tanlangan exact scores'larni saqlash
function saveSelectedExactScores() {
  // Tanlangan exact scores'larni tekshirish
  let hasSelection = false;
  for (const matchKey in selectedExactScores) {
    if (selectedExactScores[matchKey].length > 0) {
      hasSelection = true;
      break;
    }
  }

  if (!hasSelection) {
    showErrorMessage(
      "⚠️ Iltimos, kamida bitta match uchun exact scores tanlang!"
    );
    return;
  }

  // Modalni yopish
  closeExactScoreModalFunc();

  console.log("Tanlangan exact scores:", selectedExactScores);
  showSuccessMessage("Exact scores muvaffaqiyatli saqlandi!");
}

// Exact Score Modalni yopish
function closeExactScoreModalFunc() {
  const modal = document.getElementById("exactScoreModal");
  if (modal) {
    modal.style.display = "none";
  }
}

// ================= EXPRESS SEARCH BY MOST LIKELY GOALS =================
// ================= EXPRESS SEARCH BY MOST LIKELY GOALS =================
// Eski tester modal funksiyalari olib tashlandi - endi searchExpressByMostLikelyGoals ishlatiladi

// ================= EXPRESS SEARCH BY MOST LIKELY GOALS =================
// TesterBtn orqali selectlardan olingan gollarni expresslardan qidirish
function searchExpressByMostLikelyGoals() {
  // Matchlar bo'lmasa, xabar ko'rsatish
  if (matches.length === 0) {
    showErrorMessage("⚠️ Iltimos, avval matchlarni tanlang!");
    return;
  }

  // Expresslar generatsiya qilinmagan bo'lsa, xabar ko'rsatish
  if (!window.allCouponsData || window.allCouponsData.length === 0) {
    showErrorMessage(
      "⚠️ Hech qanday express generatsiya qilinmagan. Iltimos, avval Generator tugmasini bosing!"
    );
    return;
  }

  // Har bir match uchun selectlardan gollarni olish
  const selectedScores = [];
  const matchItems = document.querySelectorAll(".match-item");

  if (matchItems.length !== matches.length) {
    showErrorMessage("⚠️ Matchlar ro'yxati bilan UI mos kelmayapti!");
    return;
  }

  for (let index = 0; index < matchItems.length; index++) {
    const matchItem = matchItems[index];
    const homeGoalsSelect = matchItem.querySelector(".homeGoalsSelect");
    const awayGoalsSelect = matchItem.querySelector(".awayGoalsSelect");

    if (!homeGoalsSelect || !awayGoalsSelect) {
      showErrorMessage(
        `⚠️ Match ${index + 1} uchun select elementlari topilmadi!`
      );
      return;
    }

    const homeScore = parseInt(homeGoalsSelect.value) || 0;
    const awayScore = parseInt(awayGoalsSelect.value) || 0;

    selectedScores.push({
      home: homeScore,
      away: awayScore,
      matchIndex: index,
      match: matches[index],
    });
  }

  if (selectedScores.length === 0 || selectedScores.length !== matches.length) {
    showErrorMessage("⚠️ Gollarni olishda xatolik yuz berdi!");
    return;
  }

  // Expresslardan qidirish
  let foundExpress = null;

  for (let i = 0; i < window.allCouponsData.length; i++) {
    const { coupon, index: expressNumber } = window.allCouponsData[i];

    // Agar coupon uzunligi matchlar soniga mos kelmasa, o'tkazib yuborish
    if (coupon.length !== selectedScores.length) {
      continue;
    }

    let isMatch = true;

    // Har bir match uchun tekshirish
    for (let j = 0; j < selectedScores.length; j++) {
      const score = selectedScores[j];
      const couponMatch = coupon[j];

      if (!couponMatch) {
        isMatch = false;
        break;
      }

      // Pool outcome bo'lsa, tekshirishni o'tkazib yuborish
      if (couponMatch.isPool && couponMatch.outcome) {
        isMatch = false;
        break;
      }

      // Exact score tekshirish
      const couponHome =
        couponMatch.home !== undefined
          ? couponMatch.home
          : couponMatch[0] !== undefined
          ? couponMatch[0]
          : null;
      const couponAway =
        couponMatch.away !== undefined
          ? couponMatch.away
          : couponMatch[1] !== undefined
          ? couponMatch[1]
          : null;

      if (
        couponHome === null ||
        couponAway === null ||
        couponHome !== score.home ||
        couponAway !== score.away
      ) {
        isMatch = false;
        break;
      }
    }

    if (isMatch) {
      foundExpress = expressNumber;
      break;
    }
  }

  // Natijani ko'rsatish
  if (foundExpress) {
    const scoresText = selectedScores
      .map(
        (score) =>
          `${score.match.home} ${score.home}-${score.away} ${score.match.away}`
      )
      .join(", ");

    showSuccessMessage(
      `✅ Moslik topildi! Express ${foundExpress}\nTanlangan hisoblar: ${scoresText}`
    );

    // Express elementini check qilish va highlight qilish
    const allCoupons = document.querySelectorAll(".coupon");
    allCoupons.forEach((couponEl) => {
      const header = couponEl.querySelector(".coupon-header h3");
      if (header && header.textContent.trim() === `Express ${foundExpress}`) {
        // Scroll qilish
        couponEl.scrollIntoView({ behavior: "smooth", block: "center" });

        // Checkboxni topish va check qilish
        const checkbox = couponEl.querySelector(".coupon-select-checkbox");
        if (checkbox && !checkbox.checked) {
          // Checkboxni check qilish
          checkbox.checked = true;

          // Change event ni trigger qilish
          // setupCouponSelectionListeners bu eventni eshitadi va:
          // - coupon-selected class qo'shadi
          // - saveSelectedCoupon ni chaqiradi
          const changeEvent = new Event("change", { bubbles: true });
          checkbox.dispatchEvent(changeEvent);
        } else if (checkbox && checkbox.checked) {
          // Agar allaqachon checked bo'lsa, faqat class qo'shish
          couponEl.classList.add("coupon-selected");
        }

        // Highlight animatsiyasi (vaqtinchalik)
        const originalBoxShadow = couponEl.style.boxShadow;
        const originalBorder = couponEl.style.border;

        couponEl.style.boxShadow = "0 0 30px rgba(76, 175, 80, 0.6)";
        couponEl.style.border = "3px solid #4caf50";
        couponEl.style.transition = "all 0.4s ease";

        // 2 soniyadan so'ng highlight animatsiyasini olib tashlash (lekin check holati qoladi)
        setTimeout(() => {
          couponEl.style.boxShadow = "";
          couponEl.style.border = "";
        }, 2000);

        return;
      }
    });
  } else {
    const scoresText = selectedScores
      .map(
        (score) =>
          `${score.match.home} ${score.home}-${score.away} ${score.match.away}`
      )
      .join(", ");

    showErrorMessage(
      `⚠️ Moslik topilmadi!\nTanlangan hisoblar: ${scoresText}\nIltimos, boshqa hisoblarni kiriting yoki expresslarni qayta generatsiya qiling.`
    );
  }
}

// Tester button event listener
function initializeTesterButton() {
  const testerBtn = document.getElementById("testerBtn");

  if (testerBtn) {
    testerBtn.addEventListener("click", searchExpressByMostLikelyGoals);
  }
}

// Initialize tester button when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeTesterButton);
} else {
  initializeTesterButton();
}

// ================= TESTER BUTTON ANIMATION =================
// Tester button wiggle animation every 5 minutes
function startTesterButtonAnimation() {
  const testerBtn = document.getElementById("testerBtn");
  if (!testerBtn) return;

  // Remove any existing animation
  testerBtn.style.animation = "none";

  // Trigger reflow
  void testerBtn.offsetWidth;

  // Apply wiggle animation
  testerBtn.style.animation = "testerButtonWiggle 0.8s ease-in-out";

  // After animation completes, reset to idle
  setTimeout(() => {
    testerBtn.style.animation = "testerButtonIdle 0.5s ease-in-out";
  }, 800);
}

// Start animation every 5 minutes (300000 milliseconds)
setInterval(startTesterButtonAnimation, 300000);

// Also trigger animation on page load after 5 minutes
setTimeout(startTesterButtonAnimation, 300000);

// ================= PLAYER CARD INPUTS SETUP =================
function setupPlayerCardInputs(homeTeam, awayTeam) {
  console.log(
    `[DEBUG] setupPlayerCardInputs called - homeTeam: ${homeTeam}, awayTeam: ${awayTeam}`
  );

  // Barcha player cardlarni topish
  const playerCards = document.querySelectorAll(
    `.player-card[data-home-team="${homeTeam}"][data-away-team="${awayTeam}"]`
  );

  console.log(`[DEBUG] Found ${playerCards.length} player cards`);

  playerCards.forEach((playerCard) => {
    const playerID = parseInt(playerCard.getAttribute("data-player-id"));
    const teamType = playerCard.getAttribute("data-team-type");
    const isStarter =
      playerCard.getAttribute("data-original-starter") === "true";
    const prefix = `${teamType}Player-${homeTeam}-${awayTeam}-${playerID}`;

    // Agar event listenerlar allaqachon qo'shilgan bo'lsa, o'tkazib yuborish
    if (playerCard.hasAttribute("data-listener-set")) {
      console.log(
        `[DEBUG] Event listeners already set for PlayerID: ${playerID}, skipping...`
      );
      return;
    }

    // Event listenerlar qo'shilganini belgilash
    playerCard.setAttribute("data-listener-set", "true");

    // Input elementlarni topish
    const goalsInput = document.getElementById(`${prefix}-goals`);
    const assistsInput = document.getElementById(`${prefix}-assists`);
    const yellowCheckbox = document.getElementById(`${prefix}-yellow`);
    const redCheckbox = document.getElementById(`${prefix}-red`);
    const injuryCheckbox = document.getElementById(`${prefix}-injury`);
    const substituteOutCheckbox = document.getElementById(
      `${prefix}-substitute-out`
    );

    // Goals input
    if (goalsInput) {
      goalsInput.addEventListener("change", () => {
        updateStatBadges(prefix, "goal", parseInt(goalsInput.value) || 0);
      });
    }

    // Assists input
    if (assistsInput) {
      assistsInput.addEventListener("change", () => {
        updateStatBadges(prefix, "assist", parseInt(assistsInput.value) || 0);
      });
    }

    // Yellow checkbox
    if (yellowCheckbox) {
      yellowCheckbox.addEventListener("change", () => {
        updateStatBadges(prefix, "yellow", yellowCheckbox.checked ? 1 : 0);
      });
    }

    // Red checkbox
    if (redCheckbox) {
      redCheckbox.addEventListener("change", () => {
        updateStatBadges(prefix, "red", redCheckbox.checked ? 1 : 0);
      });
    }

    // Injury checkbox
    if (injuryCheckbox) {
      injuryCheckbox.addEventListener("change", () => {
        updateStatBadges(prefix, "injury", injuryCheckbox.checked ? 1 : 0);
      });
    }

    // Card click handler - toggle stats visibility (starter va reserve cardlar uchun)
    // Mousedown/mouseup orqali click eventni aniqlash - drag bilan conflict bo'lmasligi uchun
    const statsBottom = playerCard.querySelector(".player-card-stats-bottom");
    if (statsBottom) {
      // Stats-bottom yashirish (player card ichida emas)
      statsBottom.style.display = "none";

      let mouseDownX = 0;
      let mouseDownY = 0;
      let mouseDownTime = 0;
      let isDragging = false; // Drag jarayonida flag
      let dragEndTime = 0; // Drag end vaqti

      // Drag eventlarni kuzatish
      playerCard.addEventListener("dragstart", (e) => {
        console.log(
          `[DEBUG] dragstart - PlayerID: ${playerID}, isDragging: true`
        );
        isDragging = true;
      });

      playerCard.addEventListener("dragend", (e) => {
        console.log(
          `[DEBUG] dragend - PlayerID: ${playerID}, isDragging: false`
        );
        isDragging = false;
        dragEndTime = Date.now();
        // Drag-end dan keyin mousedown/mouseup eventlarini qayta tiklash uchun qisqa timeout
        setTimeout(() => {
          console.log(
            `[DEBUG] dragend timeout - PlayerID: ${playerID}, resetting flags`
          );
          isDragging = false;
        }, 100);
      });

      playerCard.addEventListener("mousedown", (e) => {
        // Don't handle if clicking on inputs/checkboxes themselves or their container
        if (e.target.closest(".player-card-stats-bottom")) {
          console.log(
            `[DEBUG] mousedown - PlayerID: ${playerID}, ignored (stats-bottom)`
          );
          return;
        }

        // Agar hozirgi vaqtda drag jarayonida bo'lsa, mousedown ni e'tiborsiz qoldirish
        // Lekin drag-end dan keyin mousedown ni qabul qilish kerak
        const timeSinceDragEnd = Date.now() - dragEndTime;
        if (
          (isDragging || playerCard.classList.contains("dragging")) &&
          timeSinceDragEnd < 100
        ) {
          console.log(
            `[DEBUG] mousedown - PlayerID: ${playerID}, ignored (isDragging: ${isDragging}, hasDraggingClass: ${playerCard.classList.contains(
              "dragging"
            )}, timeSinceDragEnd: ${timeSinceDragEnd}ms)`
          );
          return;
        }

        mouseDownX = e.clientX;
        mouseDownY = e.clientY;
        mouseDownTime = Date.now();
        console.log(
          `[DEBUG] mousedown - PlayerID: ${playerID}, captured at (${mouseDownX}, ${mouseDownY}), time: ${mouseDownTime}`
        );
      });

      playerCard.addEventListener("mouseup", (e) => {
        // Don't handle if clicking on inputs/checkboxes themselves or their container
        if (e.target.closest(".player-card-stats-bottom")) {
          console.log(
            `[DEBUG] mouseup - PlayerID: ${playerID}, ignored (stats-bottom)`
          );
          return;
        }

        // Agar hozirgi vaqtda drag jarayonida bo'lsa, click eventni bekor qilish
        if (isDragging || playerCard.classList.contains("dragging")) {
          console.log(
            `[DEBUG] mouseup - PlayerID: ${playerID}, ignored (isDragging: ${isDragging}, hasDraggingClass: ${playerCard.classList.contains(
              "dragging"
            )})`
          );
          return;
        }

        // Agar drag-end dan keyin juda qisqa vaqt o'tgan bo'lsa (50ms), click eventni bekor qilish
        // Bu drag-drop qilgandan keyin darhol click qilishni oldini oladi
        const timeSinceDragEnd = Date.now() - dragEndTime;
        if (timeSinceDragEnd < 50 && dragEndTime > 0) {
          console.log(
            `[DEBUG] mouseup - PlayerID: ${playerID}, ignored (timeSinceDragEnd: ${timeSinceDragEnd}ms < 50ms)`
          );
          return;
        }

        const mouseUpX = e.clientX;
        const mouseUpY = e.clientY;
        const mouseUpTime = Date.now();

        // Agar mouseDownTime 0 bo'lsa (ya'ni mousedown event ishlamagan), hozirgi vaqtni ishlatish
        // Bu drag-drop qilgandan keyin birinchi click uchun kerak
        if (mouseDownTime === 0) {
          console.log(
            `[DEBUG] mouseup - PlayerID: ${playerID}, mouseDownTime is 0, using current time`
          );
          mouseDownTime = mouseUpTime;
          mouseDownX = mouseUpX;
          mouseDownY = mouseUpY;
        }

        const distance = Math.sqrt(
          Math.pow(mouseUpX - mouseDownX, 2) +
            Math.pow(mouseUpY - mouseDownY, 2)
        );
        const timeDiff = mouseUpTime - mouseDownTime;

        console.log(
          `[DEBUG] mouseup - PlayerID: ${playerID}, distance: ${distance.toFixed(
            2
          )}px, timeDiff: ${timeDiff}ms, mouseDownTime: ${mouseDownTime}, mouseUpTime: ${mouseUpTime}`
        );

        // Agar masofa kichik (< 5px) va vaqt qisqa (< 300ms), u holda click hisoblash
        if (distance < 5 && timeDiff < 300) {
          console.log(
            `[DEBUG] mouseup - PlayerID: ${playerID}, CLICK DETECTED! Opening floating panel...`
          );
          e.stopPropagation();
          e.preventDefault();

          // Floating panelni ko'rsatish
          showPlayerStatsFloatingPanel(
            playerCard,
            prefix,
            homeTeam,
            awayTeam,
            teamType
          );
        } else {
          console.log(
            `[DEBUG] mouseup - PlayerID: ${playerID}, NOT a click (distance: ${distance.toFixed(
              2
            )}px >= 5px OR timeDiff: ${timeDiff}ms >= 300ms)`
          );
        }
      });

      // Touch events uchun ham qo'llab-quvvatlash
      playerCard.addEventListener("touchstart", (e) => {
        if (e.target.closest(".player-card-stats-bottom")) {
          return;
        }

        // Agar hozirgi vaqtda drag jarayonida bo'lsa
        if (isDragging || playerCard.classList.contains("dragging")) {
          return;
        }

        const touch = e.touches[0];
        mouseDownX = touch.clientX;
        mouseDownY = touch.clientY;
        mouseDownTime = Date.now();
        console.log(
          `[DEBUG] touchstart - PlayerID: ${playerID}, captured at (${mouseDownX}, ${mouseDownY})`
        );
      });

      playerCard.addEventListener("touchend", (e) => {
        if (e.target.closest(".player-card-stats-bottom")) {
          return;
        }

        // Agar hozirgi vaqtda drag jarayonida bo'lsa
        if (isDragging || playerCard.classList.contains("dragging")) {
          console.log(
            `[DEBUG] touchend - PlayerID: ${playerID}, ignored (isDragging: ${isDragging})`
          );
          return;
        }

        // Agar drag-end dan keyin juda qisqa vaqt o'tgan bo'lsa (50ms)
        const timeSinceDragEnd = Date.now() - dragEndTime;
        if (timeSinceDragEnd < 50 && dragEndTime > 0) {
          console.log(
            `[DEBUG] touchend - PlayerID: ${playerID}, ignored (timeSinceDragEnd: ${timeSinceDragEnd}ms < 50ms)`
          );
          return;
        }

        const touch = e.changedTouches[0];
        const mouseUpX = touch.clientX;
        const mouseUpY = touch.clientY;
        const mouseUpTime = Date.now();
        const distance = Math.sqrt(
          Math.pow(mouseUpX - mouseDownX, 2) +
            Math.pow(mouseUpY - mouseDownY, 2)
        );
        const timeDiff = mouseUpTime - mouseDownTime;

        console.log(
          `[DEBUG] touchend - PlayerID: ${playerID}, distance: ${distance.toFixed(
            2
          )}px, timeDiff: ${timeDiff}ms`
        );

        if (distance < 10 && timeDiff < 300) {
          console.log(
            `[DEBUG] touchend - PlayerID: ${playerID}, TOUCH CLICK DETECTED! Opening floating panel...`
          );
          e.preventDefault();
          e.stopPropagation();

          // Floating panelni ko'rsatish
          showPlayerStatsFloatingPanel(
            playerCard,
            prefix,
            homeTeam,
            awayTeam,
            teamType
          );
        }
      });
    }

    // Substitute out checkbox - o'yinchini kitishga o'tkazish
    if (substituteOutCheckbox) {
      substituteOutCheckbox.addEventListener("change", () => {
        if (substituteOutCheckbox.checked) {
          // O'yinchini kitishga o'tkazish
          substitutePlayerOut(homeTeam, awayTeam, teamType, playerID);
        }
      });
    }

    // Dastlabki qiymatlarni yuklash
    if (goalsInput)
      updateStatBadges(prefix, "goal", parseInt(goalsInput.value) || 0);
    if (assistsInput)
      updateStatBadges(prefix, "assist", parseInt(assistsInput.value) || 0);
    if (yellowCheckbox)
      updateStatBadges(prefix, "yellow", yellowCheckbox.checked ? 1 : 0);
    if (redCheckbox)
      updateStatBadges(prefix, "red", redCheckbox.checked ? 1 : 0);
    if (injuryCheckbox)
      updateStatBadges(prefix, "injury", injuryCheckbox.checked ? 1 : 0);

    // Control badges hover funksiyasini qo'shish
    setupControlBadgesHover(playerCard, prefix);
  });
}

// Control badges hover funksiyasi
function setupControlBadgesHover(playerCard, prefix) {
  const badgesContainer = document.getElementById(`${prefix}-control-badges`);
  if (!badgesContainer) return;

  const controlBadges = badgesContainer.querySelectorAll(".control-badge");
  controlBadges.forEach((badge) => {
    badge.addEventListener("mouseenter", () => {
      badge.classList.add("badge-hover");
    });

    badge.addEventListener("mouseleave", () => {
      badge.classList.remove("badge-hover");
    });
  });
}

// Floating panelni ko'rsatish - starter player uchun
function showPlayerStatsFloatingPanel(
  playerCard,
  prefix,
  homeTeam,
  awayTeam,
  teamType
) {
  console.log(
    `[DEBUG] showPlayerStatsFloatingPanel called - PlayerID: ${prefix}, homeTeam: ${homeTeam}, awayTeam: ${awayTeam}, teamType: ${teamType}`
  );

  // Eski panelni olib tashlash
  const existingPanel = document.getElementById("playerStatsFloatingPanel");
  if (existingPanel) {
    console.log(`[DEBUG] Removing existing floating panel`);
    existingPanel.remove();
  }

  // Player ma'lumotlarini olish (player card yoki player input row uchun)
  const playerNameEl =
    playerCard.querySelector(".player-name") ||
    playerCard.querySelector(".player-info strong") ||
    playerCard.querySelector("strong");
  const playerName = playerNameEl
    ? playerNameEl.textContent.trim()
    : "O'yinchi";
  console.log(`[DEBUG] Player name: ${playerName}`);

  // Panel yaratish
  const panel = document.createElement("div");
  panel.id = "playerStatsFloatingPanel";
  panel.className = "player-stats-floating-panel active";

  // Input elementlarni topish
  const goalsInput = document.getElementById(`${prefix}-goals`);
  const assistsInput = document.getElementById(`${prefix}-assists`);
  const yellowCheckbox = document.getElementById(`${prefix}-yellow`);
  const redCheckbox = document.getElementById(`${prefix}-red`);
  const injuryCheckbox = document.getElementById(`${prefix}-injury`);

  console.log(`[DEBUG] Input elements found:`, {
    goalsInput: !!goalsInput,
    assistsInput: !!assistsInput,
    yellowCheckbox: !!yellowCheckbox,
    redCheckbox: !!redCheckbox,
    injuryCheckbox: !!injuryCheckbox,
  });

  panel.innerHTML = `
    <button class="close-panel" onclick="closePlayerStatsFloatingPanel()">✕</button>
    <div class="panel-header">${playerName}</div>
    
    <div class="stat-input-group">
      <label>⚽</label>
      <select id="${prefix}-goals-floating" class="stat-input-goal-floating">
        ${[...Array(11).keys()]
          .map(
            (i) =>
              `<option value="${i}" ${
                goalsInput && parseInt(goalsInput.value) === i ? "selected" : ""
              }>${i}</option>`
          )
          .join("")}
      </select>
    </div>
    
    <div class="stat-input-group">
      <label>🎯</label>
      <select id="${prefix}-assists-floating" class="stat-input-assist-floating">
        ${[...Array(11).keys()]
          .map(
            (i) =>
              `<option value="${i}" ${
                assistsInput && parseInt(assistsInput.value) === i
                  ? "selected"
                  : ""
              }>${i}</option>`
          )
          .join("")}
      </select>
    </div>
    
    <div class="stat-input-group">
      <label class="checkbox-label">
        <input type="checkbox" id="${prefix}-yellow-floating" class="stat-checkbox-yellow-floating" ${
    yellowCheckbox && yellowCheckbox.checked ? "checked" : ""
  }>
        <span>🟨</span>
      </label>
    </div>
    
    <div class="stat-input-group">
      <label class="checkbox-label">
        <input type="checkbox" id="${prefix}-red-floating" class="stat-checkbox-red-floating" ${
    redCheckbox && redCheckbox.checked ? "checked" : ""
  }>
        <span>🟥</span>
      </label>
    </div>
    
    <div class="stat-input-group">
      <label class="checkbox-label">
        <input type="checkbox" id="${prefix}-injury-floating" class="stat-checkbox-injury-floating" ${
    injuryCheckbox && injuryCheckbox.checked ? "checked" : ""
  }>
        <span>🏥</span>
      </label>
    </div>
  `;

  // Modal-content ga qo'shish
  const modalContent = document.querySelector(
    "#updateScoreModal .modal-content"
  );
  console.log(`[DEBUG] Modal content found: ${!!modalContent}`);

  // Body ga qo'shish (modal ichida emas, viewport nisbatan fixed position uchun)
  const modal = document.getElementById("updateScoreModal");
  console.log(`[DEBUG] Modal found: ${!!modal}`);

  if (modal) {
    // Body ga qo'shish, lekin modal ichida ko'rinishi uchun
    document.body.appendChild(panel);
    console.log(`[DEBUG] Panel appended to body. Panel element:`, panel);
    console.log(`[DEBUG] Panel classes: ${panel.className}`);

    // Bir oz keyin computed style'larni tekshirish
    setTimeout(() => {
      const computedStyle = window.getComputedStyle(panel);
      const rect = panel.getBoundingClientRect();
      console.log(`[DEBUG] Panel computed display: ${computedStyle.display}`);
      console.log(
        `[DEBUG] Panel computed visibility: ${computedStyle.visibility}`
      );
      console.log(`[DEBUG] Panel computed z-index: ${computedStyle.zIndex}`);
      console.log(`[DEBUG] Panel computed position: ${computedStyle.position}`);
      console.log(
        `[DEBUG] Panel computed top: ${computedStyle.top}, right: ${computedStyle.right}`
      );
      console.log(`[DEBUG] Panel offsetParent: ${panel.offsetParent}`);
      console.log(
        `[DEBUG] Panel offsetWidth: ${panel.offsetWidth}, offsetHeight: ${panel.offsetHeight}`
      );
      console.log(`[DEBUG] Panel rect:`, {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        left: rect.left,
      });
      console.log(
        `[DEBUG] Viewport size: ${window.innerWidth}x${window.innerHeight}`
      );
      console.log(
        `[DEBUG] Panel is visible: ${rect.width > 0 && rect.height > 0}`
      );

      // Agar panel ko'rinmasa, force reflow va style yangilash
      if (
        computedStyle.display === "none" ||
        rect.width === 0 ||
        rect.height === 0
      ) {
        console.error(
          `[DEBUG] ERROR: Panel is not visible! Forcing display...`
        );
        panel.style.display = "flex";
        panel.style.visibility = "visible";
        panel.style.opacity = "1";
        panel.style.zIndex = "10000";
        // Force reflow
        panel.offsetHeight;
      }
    }, 100);

    // Floating inputlar bilan asosiy inputlarni sinxronlashtirish
    setupFloatingPanelSync(prefix, homeTeam, awayTeam, teamType);
  } else {
    console.error(
      `[DEBUG] ERROR: Modal not found! Cannot show floating panel.`
    );
  }
}

// Floating panelni yopish
function closePlayerStatsFloatingPanel() {
  const panel = document.getElementById("playerStatsFloatingPanel");
  if (panel) {
    panel.remove();
  }
}

// Floating panel inputlarini asosiy inputlar bilan sinxronlashtirish
function setupFloatingPanelSync(prefix, homeTeam, awayTeam, teamType) {
  // Goals
  const goalsFloating = document.getElementById(`${prefix}-goals-floating`);
  const goalsMain = document.getElementById(`${prefix}-goals`);
  if (goalsFloating && goalsMain) {
    goalsFloating.addEventListener("change", () => {
      goalsMain.value = goalsFloating.value;
      updateStatBadges(prefix, "goal", parseInt(goalsFloating.value) || 0);
    });
  }

  // Assists
  const assistsFloating = document.getElementById(`${prefix}-assists-floating`);
  const assistsMain = document.getElementById(`${prefix}-assists`);
  if (assistsFloating && assistsMain) {
    assistsFloating.addEventListener("change", () => {
      assistsMain.value = assistsFloating.value;
      updateStatBadges(prefix, "assist", parseInt(assistsFloating.value) || 0);
    });
  }

  // Yellow
  const yellowFloating = document.getElementById(`${prefix}-yellow-floating`);
  const yellowMain = document.getElementById(`${prefix}-yellow`);
  if (yellowFloating && yellowMain) {
    yellowFloating.addEventListener("change", () => {
      yellowMain.checked = yellowFloating.checked;
      updateStatBadges(prefix, "yellow", yellowFloating.checked ? 1 : 0);
    });
  }

  // Red
  const redFloating = document.getElementById(`${prefix}-red-floating`);
  const redMain = document.getElementById(`${prefix}-red`);
  if (redFloating && redMain) {
    redFloating.addEventListener("change", () => {
      redMain.checked = redFloating.checked;
      updateStatBadges(prefix, "red", redFloating.checked ? 1 : 0);
    });
  }

  // Injury
  const injuryFloating = document.getElementById(`${prefix}-injury-floating`);
  const injuryMain = document.getElementById(`${prefix}-injury`);
  if (injuryFloating && injuryMain) {
    injuryFloating.addEventListener("change", () => {
      injuryMain.checked = injuryFloating.checked;
      updateStatBadges(prefix, "injury", injuryFloating.checked ? 1 : 0);
    });
  }
}

// O'yinchini kitishga o'tkazish
function substitutePlayerOut(homeTeam, awayTeam, teamType, playerID) {
  // O'yinchi kartasini topish
  const playerCard = document.querySelector(
    `.player-card[data-player-id="${playerID}"][data-team-type="${teamType}"][data-home-team="${homeTeam}"][data-away-team="${awayTeam}"]`
  );

  if (!playerCard) return;

  // O'yinchi starter bo'lsa, reserve ga o'tkazish
  const isStarter = playerCard.getAttribute("data-original-starter") === "true";

  if (isStarter) {
    // Starter o'yinchini reserve ga o'tkazish
    performPlayerStatusChange(homeTeam, awayTeam, teamType, playerID, false);
    console.log(
      `🚪 O'yinchi ${playerID} kitishga o'tkazildi (starter -> reserve)`
    );
  }
}

// Control ni playerga qo'llash
function applyControlToPlayer(
  prefix,
  controlType,
  playerID,
  homeTeam,
  awayTeam,
  teamType
) {
  // Player stats obyektini yaratish yoki olish
  const matchKey = `${homeTeam}-${awayTeam}`;
  if (!playerStats[matchKey]) {
    playerStats[matchKey] = {};
  }
  if (!playerStats[matchKey][teamType]) {
    playerStats[matchKey][teamType] = {};
  }
  if (!playerStats[matchKey][teamType][playerID]) {
    playerStats[matchKey][teamType][playerID] = {
      goals: 0,
      assists: 0,
      yellow: false,
      red: false,
      injury: false,
    };
  }

  const stats = playerStats[matchKey][teamType][playerID];

  switch (controlType) {
    case "goal":
      stats.goals += 1;
      console.log(`⚽ Gol qo'shildi: Player ${playerID}, Jami: ${stats.goals}`);
      break;
    case "assist":
      stats.assists += 1;
      console.log(
        `🎯 Assist qo'shildi: Player ${playerID}, Jami: ${stats.assists}`
      );
      break;
    case "yellow":
      stats.yellow = true;
      console.log(`🟨 Sariq kartochka: Player ${playerID}`);
      break;
    case "red":
      stats.red = true;
      console.log(`🟥 Qizil kartochka: Player ${playerID}`);
      break;
    case "injury":
      stats.injury = true;
      console.log(`🏥 Jarohat: Player ${playerID}`);
      break;
  }

  // Control badges ni yangilash
  updateControlBadges(prefix, stats);
}

// Player stats obyekti - control imojlar orqali boshqariladi
const playerStats = {};

// Stat badges ni yangilash (input/checkboxlar orqali)
function updateStatBadges(prefix, statType, value) {
  const badgesContainer = document.getElementById(`${prefix}-control-badges`);
  if (!badgesContainer) return;

  // Mavjud badge'larni olib tashlash
  const existingBadges = badgesContainer.querySelectorAll(
    `.control-badge[data-stat-type="${statType}"]`
  );
  existingBadges.forEach((badge) => badge.remove());

  // Yangi badge'lar qo'shish
  if (value > 0) {
    const count = statType === "goal" || statType === "assist" ? value : 1;
    const emoji = {
      goal: "⚽",
      assist: "🎯",
      yellow: "🟨",
      red: "🟥",
      injury: "🏥",
    }[statType];

    for (let i = 0; i < count; i++) {
      const badge = document.createElement("span");
      badge.className = `control-badge control-badge-${statType}`;
      badge.textContent = emoji;
      badge.setAttribute("data-stat-type", statType);
      badge.setAttribute("data-index", i);
      badge.addEventListener("click", () => {
        removeStatBadge(prefix, statType, i);
      });
      badgesContainer.appendChild(badge);
    }
  }
}

// Control badges ni yangilash
function updateControlBadges(prefix, stats) {
  const badgesContainer = document.getElementById(`${prefix}-control-badges`);
  if (!badgesContainer) return;

  badgesContainer.innerHTML = "";

  // Gol imojlari
  for (let i = 0; i < stats.goals; i++) {
    const badge = document.createElement("span");
    badge.className = "control-badge control-badge-goal";
    badge.textContent = "⚽";
    badge.setAttribute("data-stat-type", "goal");
    badge.setAttribute("data-index", i);
    badge.addEventListener("click", () => {
      removeControlBadge(prefix, "goal", i);
    });
    badgesContainer.appendChild(badge);
  }

  // Assist imojlari
  for (let i = 0; i < stats.assists; i++) {
    const badge = document.createElement("span");
    badge.className = "control-badge control-badge-assist";
    badge.textContent = "🎯";
    badge.setAttribute("data-stat-type", "assist");
    badge.setAttribute("data-index", i);
    badge.addEventListener("click", () => {
      removeControlBadge(prefix, "assist", i);
    });
    badgesContainer.appendChild(badge);
  }

  // Sariq kartochka
  if (stats.yellow) {
    const badge = document.createElement("span");
    badge.className = "control-badge control-badge-yellow";
    badge.textContent = "🟨";
    badge.setAttribute("data-stat-type", "yellow");
    badge.addEventListener("click", () => {
      removeControlBadge(prefix, "yellow", 0);
    });
    badgesContainer.appendChild(badge);
  }

  // Qizil kartochka
  if (stats.red) {
    const badge = document.createElement("span");
    badge.className = "control-badge control-badge-red";
    badge.textContent = "🟥";
    badge.setAttribute("data-stat-type", "red");
    badge.addEventListener("click", () => {
      removeControlBadge(prefix, "red", 0);
    });
    badgesContainer.appendChild(badge);
  }

  // Jarohat
  if (stats.injury) {
    const badge = document.createElement("span");
    badge.className = "control-badge control-badge-injury";
    badge.textContent = "🏥";
    badge.setAttribute("data-stat-type", "injury");
    badge.addEventListener("click", () => {
      removeControlBadge(prefix, "injury", 0);
    });
    badgesContainer.appendChild(badge);
  }
}

// Control badge'ni olib tashlash
function removeControlBadge(prefix, statType, index) {
  const playerCard = document
    .querySelector(`[id^="${prefix}"]`)
    ?.closest(".player-card");
  if (!playerCard) return;

  const playerID = parseInt(playerCard.getAttribute("data-player-id"));
  const teamType = playerCard.getAttribute("data-team-type");
  const homeTeam = playerCard.getAttribute("data-home-team");
  const awayTeam = playerCard.getAttribute("data-away-team");
  const matchKey = `${homeTeam}-${awayTeam}`;

  if (!playerStats[matchKey]?.[teamType]?.[playerID]) return;

  const stats = playerStats[matchKey][teamType][playerID];

  switch (statType) {
    case "goal":
      stats.goals = Math.max(0, stats.goals - 1);
      console.log(`⚽ Gol olib tashlandi, Jami: ${stats.goals}`);
      break;
    case "assist":
      stats.assists = Math.max(0, stats.assists - 1);
      console.log(`🎯 Assist olib tashlandi, Jami: ${stats.assists}`);
      break;
    case "yellow":
      stats.yellow = false;
      console.log(`🟨 Sariq kartochka olib tashlandi`);
      break;
    case "red":
      stats.red = false;
      console.log(`🟥 Qizil kartochka olib tashlandi`);
      break;
    case "injury":
      stats.injury = false;
      console.log(`🏥 Jarohat olib tashlandi`);
      break;
  }

  updateControlBadges(prefix, stats);
}

// Stat badge'ni olib tashlash
function removeStatBadge(prefix, statType, index) {
  const goalsInput = document.getElementById(`${prefix}-goals`);
  const assistsInput = document.getElementById(`${prefix}-assists`);
  const yellowCheckbox = document.getElementById(`${prefix}-yellow`);
  const redCheckbox = document.getElementById(`${prefix}-red`);
  const injuryCheckbox = document.getElementById(`${prefix}-injury`);

  switch (statType) {
    case "goal":
      if (goalsInput) {
        const currentValue = parseInt(goalsInput.value) || 0;
        goalsInput.value = Math.max(currentValue - 1, 0);
        goalsInput.dispatchEvent(new Event("change"));
        updateStatBadges(prefix, "goal", parseInt(goalsInput.value));
        console.log(`⚽ Gol olib tashlandi, Jami: ${goalsInput.value}`);
      }
      break;
    case "assist":
      if (assistsInput) {
        const currentValue = parseInt(assistsInput.value) || 0;
        assistsInput.value = Math.max(currentValue - 1, 0);
        assistsInput.dispatchEvent(new Event("change"));
        updateStatBadges(prefix, "assist", parseInt(assistsInput.value));
        console.log(`🎯 Assist olib tashlandi, Jami: ${assistsInput.value}`);
      }
      break;
    case "yellow":
      if (yellowCheckbox) {
        yellowCheckbox.checked = false;
        yellowCheckbox.dispatchEvent(new Event("change"));
        updateStatBadges(prefix, "yellow", 0);
        console.log(`🟨 Sariq kartochka olib tashlandi`);
      }
      break;
    case "red":
      if (redCheckbox) {
        redCheckbox.checked = false;
        redCheckbox.dispatchEvent(new Event("change"));
        updateStatBadges(prefix, "red", 0);
        console.log(`🟥 Qizil kartochka olib tashlandi`);
      }
      break;
    case "injury":
      if (injuryCheckbox) {
        injuryCheckbox.checked = false;
        injuryCheckbox.dispatchEvent(new Event("change"));
        updateStatBadges(prefix, "injury", 0);
        console.log(`🏥 Jarohat olib tashlandi`);
      }
      break;
  }
}

// Player card hover funksiyasi
function setupPlayerCardHover(playerCard, prefix) {
  const statContainers = playerCard.querySelectorAll(".stat-display-container");

  statContainers.forEach((container) => {
    const statType = container.getAttribute("data-stat-type");
    const badgesContainer = container.querySelector(".stat-badges");

    if (!badgesContainer) return;

    // Hover qilganda x ko'rsatish
    container.addEventListener("mouseenter", () => {
      const badges = badgesContainer.querySelectorAll(".stat-badge");
      badges.forEach((badge) => {
        badge.classList.add("badge-hover");
        badge.innerHTML = "❌";
      });
    });

    container.addEventListener("mouseleave", () => {
      const badges = badgesContainer.querySelectorAll(".stat-badge");
      badges.forEach((badge) => {
        badge.classList.remove("badge-hover");
        const statType = container.getAttribute("data-stat-type");
        const emoji = {
          goal: "⚽",
          assist: "🎯",
          yellow: "🟨",
          red: "🟥",
          injury: "🏥",
        }[statType];
        badge.innerHTML = emoji;
      });
    });
  });

  // Input change eventlarni qo'shish
  const goalsInput = document.getElementById(`${prefix}-goals`);
  const assistsInput = document.getElementById(`${prefix}-assists`);
  const yellowCheckbox = document.getElementById(`${prefix}-yellow`);
  const redCheckbox = document.getElementById(`${prefix}-red`);
  const injuryCheckbox = document.getElementById(`${prefix}-injury`);

  if (goalsInput) {
    goalsInput.addEventListener("change", () => {
      updateStatBadges(prefix, "goal", parseInt(goalsInput.value) || 0);
    });
  }

  if (assistsInput) {
    assistsInput.addEventListener("change", () => {
      updateStatBadges(prefix, "assist", parseInt(assistsInput.value) || 0);
    });
  }

  if (yellowCheckbox) {
    yellowCheckbox.addEventListener("change", () => {
      updateStatBadges(prefix, "yellow", yellowCheckbox.checked ? 1 : 0);
    });
  }

  if (redCheckbox) {
    redCheckbox.addEventListener("change", () => {
      updateStatBadges(prefix, "red", redCheckbox.checked ? 1 : 0);
    });
  }

  if (injuryCheckbox) {
    injuryCheckbox.addEventListener("change", () => {
      updateStatBadges(prefix, "injury", injuryCheckbox.checked ? 1 : 0);
    });
  }

  // Dastlabki qiymatlarni yuklash
  if (goalsInput)
    updateStatBadges(prefix, "goal", parseInt(goalsInput.value) || 0);
  if (assistsInput)
    updateStatBadges(prefix, "assist", parseInt(assistsInput.value) || 0);
  if (yellowCheckbox)
    updateStatBadges(prefix, "yellow", yellowCheckbox.checked ? 1 : 0);
  if (redCheckbox) updateStatBadges(prefix, "red", redCheckbox.checked ? 1 : 0);
  if (injuryCheckbox)
    updateStatBadges(prefix, "injury", injuryCheckbox.checked ? 1 : 0);
}

// ================= UPDATE PLAYERS & DELETE PLAYERS FUNCTIONALITY =================
let selectedTeamForPlayers = null;
let selectedPlayersForDelete = [];
let newPlayersToAdd = [];
let playerStarterChanges = {}; // { playerID: { original: true/false, new: true/false } }
let playerUpdates = {}; // { playerID: { name: string, shirtNumber: number } }
let originalPlayersData = []; // Original player data for comparison

// Load teams into select dropdown with logos and league grouping
async function loadTeamsForPlayerUpdate() {
  try {
    console.log("🔄 Jamoalarni yuklash boshlandi...");

    const select = document.getElementById("teamSelectForPlayers");
    if (!select) {
      console.error("❌ teamSelectForPlayers topilmadi!");
      showErrorMessage("❌ Select element topilmadi!");
      return;
    }
    console.log("✅ Select element topildi:", select);

    const response = await fetch("/api/teams");
    if (!response.ok) {
      console.error(
        "❌ API javob xatosi:",
        response.status,
        response.statusText
      );
      showErrorMessage(
        `❌ API xatolik: ${response.status} ${response.statusText}`
      );
      throw new Error("Teams yuklanmadi");
    }
    const teamsData = await response.json();
    console.log("✅ API dan kelgan ma'lumot:", teamsData);

    // Agar teamsData array bo'lmasa, array ichidagi teams ni olish
    const teams = Array.isArray(teamsData)
      ? teamsData
      : teamsData.teams || teamsData.data || [];
    console.log("📋 Jamoalar soni:", teams.length);

    if (teams.length === 0) {
      console.warn("⚠️ Jamoalar massivi bo'sh!");
      showErrorMessage("⚠️ Jamoalar topilmadi!");
      return;
    }

    select.innerHTML = '<option value="">Jamoani tanlang...</option>';

    // Liga bo'yicha guruhlash
    const getLeagueFromTeam = (team) => {
      if (team.league) return team.league;
      if (team.logo) {
        const match = team.logo.match(/\.\/([^\/]+)\//);
        if (match) return match[1];
      }
      return "unknown";
    };

    const teamsByLeague = {};
    teams.forEach((team) => {
      const league = getLeagueFromTeam(team);
      if (!teamsByLeague[league]) {
        teamsByLeague[league] = [];
      }
      teamsByLeague[league].push(team);
    });
    console.log("📊 Liga bo'yicha jamoalar:", Object.keys(teamsByLeague));

    // Liga nomlarini formatlash
    const formatLeagueName = (league) => {
      const leagueNames = {
        "premier-liga": "Premier Liga",
        "la-liga": "La Liga",
        "serie-a": "Serie A",
        bundesliga: "Bundesliga",
        "ligue-1": "Ligue 1",
        "primer-liga": "Premier Liga",
      };
      return (
        leagueNames[league] ||
        league
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ")
      );
    };

    // Har bir liga uchun
    Object.keys(teamsByLeague).forEach((league) => {
      const leagueTeams = teamsByLeague[league];
      const leagueName = formatLeagueName(league);

      // Liga nomi (option sifatida - optgroup yoki disabled option)
      const leagueOption = document.createElement("option");
      leagueOption.value = "";
      leagueOption.disabled = true;
      leagueOption.style.fontWeight = "bold";
      leagueOption.style.backgroundColor = "#f0f0f0";
      leagueOption.textContent = `━━━ ${leagueName.toUpperCase()} ━━━`;
      select.appendChild(leagueOption);

      // Liga jamoalari
      leagueTeams.forEach((team) => {
        const option = document.createElement("option");
        option.value = team.id;
        option.dataset.logo = team.logo || "";
        option.dataset.league = league;
        // Option text: faqat jamoa nomi (liga nomi olib tashlandi)
        option.textContent = team.name;
        select.appendChild(option);
      });
    });

    console.log(
      "✅ Jamoalar select ga yuklandi. Jami optionlar:",
      select.options.length
    );

    // Select'ning to'g'ri yuklanganini tekshirish
    if (select.options.length <= 1) {
      console.warn(
        "⚠️ Select'ga jamoalar yuklanmadi! Optionlar soni:",
        select.options.length
      );
      showErrorMessage("⚠️ Select'ga jamoalar yuklanmadi!");
    } else {
      console.log("✅ Select muvaffaqiyatli yuklandi!");
    }
  } catch (error) {
    console.error("❌ Teams yuklashda xatolik:", error);
    console.error("❌ Xatolik tafsilotlari:", error.message, error.stack);
    showErrorMessage(
      "❌ Jamoalarni yuklashda xatolik yuz berdi: " + error.message
    );
  }
}

// Load players for selected team
async function loadPlayersForTeam(teamId) {
  try {
    const response = await fetch(`/api/getService?teamId=${teamId}`);
    if (!response.ok) {
      const errorText = await response.text();
      console.error("API xatolik:", response.status, errorText);
      throw new Error(`Players yuklanmadi: ${response.status} ${errorText}`);
    }
    const data = await response.json();

    const playersList = document.getElementById("playersCheckboxList");
    playersList.innerHTML = "";

    if (!data.players || data.players.length === 0) {
      playersList.innerHTML =
        "<p style='color: #666; padding: 20px;'>Bu jamoada o'yinchilar topilmadi.</p>";
      return;
    }

    // Save original players data
    originalPlayersData = data.players.map((p) => ({ ...p }));
    playerStarterChanges = {};

    // Count initial starters
    const initialStarters = data.players.filter(
      (p) => p.starter === true
    ).length;
    console.log(`[STARTER] Initial starters count: ${initialStarters}`);

    // Pozitsiyaga ko'ra guruhlash funksiyasi
    const getPlayerPositionGroup = (position) => {
      if (!position) return "other";
      const pos = position.toLowerCase();
      if (
        pos.includes("goalkeeper") ||
        pos.includes("keeper") ||
        pos.includes("gk")
      ) {
        return "goalkeeper";
      }
      if (pos.includes("defender") || pos.includes("def")) {
        return "defender";
      }
      if (pos.includes("midfielder") || pos.includes("mid")) {
        return "midfielder";
      }
      if (
        pos.includes("forward") ||
        pos.includes("striker") ||
        pos.includes("attacker")
      ) {
        return "forward";
      }
      return "other";
    };

    // Pozitsiyaga mos emoji funksiyasi
    const getPositionEmoji = (position) => {
      if (!position) return "";
      const pos = position.toLowerCase();
      if (
        pos.includes("forward") ||
        pos.includes("striker") ||
        pos.includes("attacker")
      )
        return "⚽";
      if (pos.includes("midfielder") || pos.includes("mid")) return "🎯";
      if (pos.includes("defender") || pos.includes("def")) return "🛡️";
      if (
        pos.includes("goalkeeper") ||
        pos.includes("keeper") ||
        pos.includes("gk")
      )
        return "🥅";
      return "";
    };

    // Playerlarni pozitsiyaga ko'ra guruhlash
    const playersByPosition = {
      goalkeeper: [],
      defender: [],
      midfielder: [],
      forward: [],
      other: [],
    };

    data.players.forEach((player) => {
      const group = getPlayerPositionGroup(player.position);
      playersByPosition[group].push(player);
    });

    // Guruh nomlari va emojilari
    const positionGroups = [
      { key: "goalkeeper", name: "Goalkeepers", emoji: "🥅" },
      { key: "defender", name: "Defenders", emoji: "🛡️" },
      { key: "midfielder", name: "Midfielders", emoji: "🎯" },
      { key: "forward", name: "Forwards", emoji: "⚽" },
      { key: "other", name: "Other", emoji: "👤" },
    ];

    // Har bir guruh uchun sarlavha va playerlarni render qilish
    positionGroups.forEach((group, groupIndex) => {
      const groupPlayers = playersByPosition[group.key];
      if (groupPlayers.length === 0) return; // Bo'sh guruhlarni ko'rsatma

      // Guruh container (har bir guruh uchun alohida)
      const groupContainer = document.createElement("div");
      groupContainer.className = "player-group-container";
      groupContainer.style.cssText = `
        margin-bottom: 30px;
        padding-bottom: 20px;
        border-bottom: 3px solid #e0e0e0;
      `;

      // Oxirgi guruh uchun border olib tashlash
      if (
        groupIndex === positionGroups.length - 1 ||
        positionGroups
          .slice(groupIndex + 1)
          .every((g) => playersByPosition[g.key].length === 0)
      ) {
        groupContainer.style.borderBottom = "none";
        groupContainer.style.paddingBottom = "0";
      }

      // Guruh sarlavhasi
      const groupHeader = document.createElement("h2");
      groupHeader.style.cssText = `
        font-size: 22px;
        font-weight: 700;
        color: #333;
        margin: 0 0 20px 0;
        padding: 15px 20px;
        background: linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%);
        border-radius: 10px;
        border-left: 5px solid #4caf50;
        display: flex;
        align-items: center;
        gap: 10px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      `;
      groupHeader.innerHTML = `
        <span style="font-size: 28px;">${group.emoji}</span>
        <span>${group.name}</span>
        <span style="font-size: 14px; font-weight: 400; color: #666; margin-left: auto; background: #fff; padding: 4px 12px; border-radius: 20px;">
          ${groupPlayers.length} player${groupPlayers.length !== 1 ? "s" : ""}
        </span>
      `;
      groupContainer.appendChild(groupHeader);

      // Guruh playerlari uchun container
      const groupPlayersContainer = document.createElement("div");
      groupPlayersContainer.style.cssText = `
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
        gap: 10px;
      `;

      // Guruh playerlarini render qilish
      groupPlayers.forEach((player) => {
        const playerDiv = document.createElement("div");
        playerDiv.className = "player-checkbox-item";
        playerDiv.dataset.playerId = player.PlayerID;
        const isStarter = player.starter === true;
        const isEditing = playerUpdates[player.PlayerID]?.editing || false;
        const updatedName =
          playerUpdates[player.PlayerID]?.name !== undefined
            ? playerUpdates[player.PlayerID].name
            : player.name;
        const updatedShirtNumber =
          playerUpdates[player.PlayerID]?.shirtNumber !== undefined
            ? playerUpdates[player.PlayerID].shirtNumber
            : player.shirtNumber;

        const positionEmoji = getPositionEmoji(player.position);

        playerDiv.style.cssText = `padding: 12px; border: 2px solid ${
          isStarter ? "#4caf50" : "#ddd"
        }; border-radius: 8px; background: ${
          isStarter ? "#f1f8f4" : "#f9f9f9"
        }; cursor: pointer; transition: all 0.2s; position: relative;`;

        if (isEditing) {
          // Edit mode
          playerDiv.innerHTML = `
          ${
            positionEmoji
              ? `<span style="position: absolute; top: 4px; right: 4px; font-size: 16px; opacity: 0.7;">${positionEmoji}</span>`
              : ""
          }
          <div style="display: flex; align-items: flex-start; gap: 10px; width: 100%;">
            <input type="checkbox" class="player-checkbox" value="${
              player.PlayerID
            }" style="width: 18px; height: 18px; cursor: pointer; margin-top: 4px;">
            <div style="flex: 1;">
              <div style="margin-bottom: 8px;">
                <label style="display: block; font-size: 11px; color: #666; margin-bottom: 4px; font-weight: 600;">Ism</label>
                <input type="text" class="edit-player-name" value="${
                  updatedName || ""
                }" 
                  style="width: 100%; padding: 6px; border: 2px solid #2196F3; border-radius: 4px; font-size: 14px; font-weight: 600;">
              </div>
              <div style="margin-bottom: 8px;">
                <label style="display: block; font-size: 11px; color: #666; margin-bottom: 4px; font-weight: 600;">Shirt Number</label>
                <input type="number" class="edit-player-shirt" value="${
                  updatedShirtNumber || ""
                }" min="1" max="99"
                  style="width: 100%; padding: 6px; border: 2px solid #2196F3; border-radius: 4px; font-size: 14px;">
              </div>
              <div style="font-size: 11px; color: #888; margin-top: 4px;">
                ID: ${player.PlayerID} | Pos: ${player.position || "N/A"} | 
                Goals: ${player.goals || 0} | Assists: ${player.assists || 0}
              </div>
              <div style="display: flex; gap: 8px; margin-top: 8px;">
                <button class="save-player-edit-btn" data-player-id="${
                  player.PlayerID
                }" 
                  style="padding: 6px 12px; background: #4caf50; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: 600;">
                  ✅ Saqlash
                </button>
                <button class="cancel-player-edit-btn" data-player-id="${
                  player.PlayerID
                }"
                  style="padding: 6px 12px; background: #f44336; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: 600;">
                  ❌ Bekor
                </button>
              </div>
            </div>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 4px; margin-left: 10px;">
              <label style="font-size: 11px; color: #666; font-weight: 600;">Starter</label>
              <label class="starter-switch" style="position: relative; display: inline-block; width: 50px; height: 26px; cursor: pointer;">
                <input type="checkbox" class="starter-toggle" data-player-id="${
                  player.PlayerID
                }" ${
            isStarter ? "checked" : ""
          } style="opacity: 0; width: 0; height: 0;">
                <span class="starter-slider" style="position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: ${
                  isStarter ? "#4caf50" : "#ccc"
                }; transition: .4s; border-radius: 26px;">
                  <span class="starter-slider-thumb" style="position: absolute; content: ''; height: 20px; width: 20px; left: ${
                    isStarter ? "24px" : "3px"
                  }; bottom: 3px; background-color: white; transition: .4s; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.2);"></span>
                </span>
              </label>
            </div>
          </div>
        `;
        } else {
          // View mode
          playerDiv.innerHTML = `
          ${
            positionEmoji
              ? `<span style="position: absolute; top: 4px; right: 4px; font-size: 16px; opacity: 0.7;">${positionEmoji}</span>`
              : ""
          }
          <div style="display: flex; align-items: center; gap: 10px; width: 100%;">
            <input type="checkbox" class="player-checkbox" value="${
              player.PlayerID
            }" style="width: 18px; height: 18px; cursor: pointer;">
            <div style="flex: 1;">
              <div style="font-weight: 600; margin-bottom: 4px; display: flex; align-items: center; gap: 8px;">
                <span class="player-name-display">${updatedName || "N/A"}</span>
                ${
                  isStarter
                    ? '<span style="background: #4caf50; color: white; padding: 2px 6px; border-radius: 4px; font-size: 10px;">STARTER</span>'
                    : ""
                }
                ${
                  updatedName !== player.name ||
                  updatedShirtNumber !== player.shirtNumber
                    ? '<span style="background: #ff9800; color: white; padding: 2px 6px; border-radius: 4px; font-size: 10px;">✏️ O\'zgartirildi</span>'
                    : ""
                }
              </div>
              <div style="font-size: 12px; color: #666;">
                ID: ${player.PlayerID} | Pos: ${player.position || "N/A"} | 
                Goals: ${player.goals || 0} | Assists: ${player.assists || 0} | 
                Shirt: <span class="player-shirt-display">${
                  updatedShirtNumber || "N/A"
                }</span>
              </div>
              <div style="font-size: 11px; color: #888; margin-top: 4px;">
                Injury: ${player.injury ? "Yes" : "No"} | Winrate: ${
            player.winrate || 50
          }% | 
                NextMatch: ${player.nextMatch ? "Yes" : "No"}
              </div>
            </div>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 4px; margin-left: 10px;">
              <button class="edit-player-btn" data-player-id="${
                player.PlayerID
              }" 
                style="padding: 4px 8px; background: #2196F3; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 10px; margin-bottom: 4px;"
                title="O'zgartirish">
                ✏️ Edit
              </button>
              <label style="font-size: 11px; color: #666; font-weight: 600;">Starter</label>
              <label class="starter-switch" style="position: relative; display: inline-block; width: 50px; height: 26px; cursor: pointer;">
                <input type="checkbox" class="starter-toggle" data-player-id="${
                  player.PlayerID
                }" ${
            isStarter ? "checked" : ""
          } style="opacity: 0; width: 0; height: 0;">
                <span class="starter-slider" style="position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: ${
                  isStarter ? "#4caf50" : "#ccc"
                }; transition: .4s; border-radius: 26px;">
                  <span class="starter-slider-thumb" style="position: absolute; content: ''; height: 20px; width: 20px; left: ${
                    isStarter ? "24px" : "3px"
                  }; bottom: 3px; background-color: white; transition: .4s; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.2);"></span>
                </span>
              </label>
            </div>
          </div>
        `;
        }

        playerDiv.addEventListener("click", (e) => {
          // Don't toggle checkbox if clicking on switch, edit button, or input fields
          if (e.target.closest(".starter-switch")) return;
          if (e.target.closest(".edit-player-btn")) return;
          if (e.target.closest(".save-player-edit-btn")) return;
          if (e.target.closest(".cancel-player-edit-btn")) return;
          if (e.target.closest("input[type='text']")) return;
          if (e.target.closest("input[type='number']")) return;
          if (e.target.type !== "checkbox" && e.target.type !== "button") {
            const checkbox = playerDiv.querySelector(".player-checkbox");
            checkbox.checked = !checkbox.checked;
            updateSelectedPlayers();
          }
        });

        const checkbox = playerDiv.querySelector(".player-checkbox");
        checkbox.addEventListener("change", updateSelectedPlayers);

        // Starter switch event
        const starterToggle = playerDiv.querySelector(".starter-toggle");
        if (starterToggle) {
          starterToggle.addEventListener("change", (e) => {
            handleStarterToggle(player.PlayerID, e.target.checked);
          });
        }

        // Edit button event
        const editBtn = playerDiv.querySelector(".edit-player-btn");
        if (editBtn) {
          editBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            startEditingPlayer(player.PlayerID);
          });
        }

        // Save edit button event
        const saveBtn = playerDiv.querySelector(".save-player-edit-btn");
        if (saveBtn) {
          saveBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            savePlayerEdit(player.PlayerID);
          });
        }

        // Cancel edit button event
        const cancelBtn = playerDiv.querySelector(".cancel-player-edit-btn");
        if (cancelBtn) {
          cancelBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            cancelPlayerEdit(player.PlayerID);
          });
        }

        groupPlayersContainer.appendChild(playerDiv);
      });

      // Guruh container'ni asosiy list'ga qo'shish
      groupContainer.appendChild(groupPlayersContainer);
      playersList.appendChild(groupContainer);
    }); // positionGroups.forEach yopilishi

    document.getElementById("playersListContainer").style.display = "block";

    // Update starter count display
    updateStarterCount();
  } catch (error) {
    console.error("Players yuklashda xatolik:", error);
    showErrorMessage("❌ O'yinchilarni yuklashda xatolik yuz berdi");
  }
}

// Update selected players display
function updateSelectedPlayers() {
  const checkboxes = document.querySelectorAll(".player-checkbox:checked");
  selectedPlayersForDelete = Array.from(checkboxes)
    .map((cb) => {
      const id = parseInt(cb.value);
      if (isNaN(id)) {
        console.warn(`[WARNING] Noto'g'ri PlayerID: ${cb.value}`);
        return null;
      }
      return id;
    })
    .filter((id) => id !== null);

  const selectedContainer = document.getElementById("selectedPlayersContainer");
  const selectedList = document.getElementById("selectedPlayersList");
  const deleteBtn = document.getElementById("deleteSelectedPlayersBtn");

  if (selectedPlayersForDelete.length === 0) {
    selectedContainer.style.display = "none";
    deleteBtn.style.display = "none";
    return;
  }

  selectedContainer.style.display = "block";
  deleteBtn.style.display = "block";
  selectedList.innerHTML = "";

  selectedPlayersForDelete.forEach((playerId) => {
    const checkbox = document.querySelector(
      `.player-checkbox[value="${playerId}"]`
    );
    if (checkbox) {
      const playerDiv = checkbox.closest(".player-checkbox-item");
      const playerName = playerDiv.querySelector(
        "div[style*='font-weight: 600']"
      ).textContent;

      const selectedDiv = document.createElement("div");
      selectedDiv.style.cssText =
        "padding: 8px 12px; background: #fff3cd; border: 2px solid #ffc107; border-radius: 6px; display: flex; align-items: center; gap: 8px;";
      selectedDiv.innerHTML = `
        <input type="checkbox" checked class="selected-player-checkbox" value="${playerId}" style="width: 16px; height: 16px;">
        <span style="font-weight: 500;">${playerName}</span>
        <span style="font-size: 12px; color: #666;">ID: ${playerId}</span>
      `;

      const selectedCheckbox = selectedDiv.querySelector(
        ".selected-player-checkbox"
      );
      selectedCheckbox.addEventListener("change", (e) => {
        const mainCheckbox = document.querySelector(
          `.player-checkbox[value="${playerId}"]`
        );
        if (mainCheckbox) mainCheckbox.checked = e.target.checked;
        updateSelectedPlayers();
      });

      selectedList.appendChild(selectedDiv);
    }
  });

  // Update starter count when selection changes (deleted players shouldn't count)
  updateStarterCount();
}

// Start editing player
function startEditingPlayer(playerID) {
  const player = originalPlayersData.find((p) => p.PlayerID === playerID);
  if (!player) return;

  // Initialize player update if not exists
  if (!playerUpdates[playerID]) {
    playerUpdates[playerID] = {
      name: player.name,
      shirtNumber: player.shirtNumber,
      editing: true,
    };
  } else {
    playerUpdates[playerID].editing = true;
  }

  // Re-render the player card
  loadPlayersForTeam(selectedTeamForPlayers);
}

// Save player edit
function savePlayerEdit(playerID) {
  const playerDiv = document.querySelector(`[data-player-id="${playerID}"]`);
  if (!playerDiv) return;

  const nameInput = playerDiv.querySelector(".edit-player-name");
  const shirtInput = playerDiv.querySelector(".edit-player-shirt");

  if (!nameInput || !shirtInput) return;

  const newName = nameInput.value.trim();
  const newShirtNumber = parseInt(shirtInput.value);

  if (!newName) {
    showErrorMessage("⚠️ Ism bo'sh bo'lishi mumkin emas!", true);
    return;
  }

  if (isNaN(newShirtNumber) || newShirtNumber < 1 || newShirtNumber > 99) {
    showErrorMessage("⚠️ Shirt number 1-99 oralig'ida bo'lishi kerak!", true);
    return;
  }

  // Save the update
  const player = originalPlayersData.find((p) => p.PlayerID === playerID);
  if (player) {
    playerUpdates[playerID] = {
      name: newName,
      shirtNumber: newShirtNumber,
      editing: false,
    };
  }

  // Re-render the player card
  loadPlayersForTeam(selectedTeamForPlayers);
}

// Cancel player edit
function cancelPlayerEdit(playerID) {
  const player = originalPlayersData.find((p) => p.PlayerID === playerID);
  if (!player) return;

  // Remove the update or reset editing flag
  if (playerUpdates[playerID]) {
    // If there were previous changes, keep them but exit edit mode
    if (
      playerUpdates[playerID].name === player.name &&
      playerUpdates[playerID].shirtNumber === player.shirtNumber
    ) {
      // No changes, remove the update
      delete playerUpdates[playerID];
    } else {
      // Keep changes but exit edit mode
      playerUpdates[playerID].editing = false;
    }
  }

  // Re-render the player card
  loadPlayersForTeam(selectedTeamForPlayers);
}

// Add new player form
function addNewPlayerForm() {
  const newPlayersList = document.getElementById("newPlayersList");
  const playerFormId = `newPlayer_${Date.now()}`;

  const playerForm = document.createElement("div");
  playerForm.id = playerFormId;
  playerForm.className = "new-player-form";
  playerForm.style.cssText =
    "padding: 15px; border: 2px solid #2196F3; border-radius: 8px; background: #e3f2fd; margin-bottom: 15px;";
  playerForm.innerHTML = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; margin-bottom: 10px;">
      <div>
        <label style="display: block; margin-bottom: 4px; font-weight: 600; font-size: 12px;">Ism *</label>
        <input type="text" class="new-player-name" placeholder="O'yinchi ismi" required style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
      </div>
      <div>
        <label style="display: block; margin-bottom: 4px; font-weight: 600; font-size: 12px;">Pozitsiya *</label>
        <select class="new-player-position" required style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
          <option value="">Tanlang...</option>
          <option value="goalkeeper">Goalkeeper</option>
          <option value="defender">Defender</option>
          <option value="midfielder">Midfielder</option>
          <option value="forward">Forward</option>
        </select>
      </div>
      <div>
        <label style="display: block; margin-bottom: 4px; font-weight: 600; font-size: 12px;">Shirt Number *</label>
        <input type="number" class="new-player-shirt" placeholder="Raqam" required min="1" max="99" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
      </div>
      <div style="display: flex; align-items: center; gap: 8px; margin-top: 20px;">
        <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-weight: 600; font-size: 12px;">
          <input type="checkbox" class="new-player-starter" style="width: 18px; height: 18px; cursor: pointer;">
          <span>Starter</span>
        </label>
      </div>
    </div>
    <div style="display: flex; justify-content: flex-end; gap: 8px;">
      <button type="button" class="remove-new-player-btn" style="padding: 6px 12px; background: #f44336; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">
        ❌ O'chirish
      </button>
    </div>
  `;

  const removeBtn = playerForm.querySelector(".remove-new-player-btn");
  removeBtn.addEventListener("click", () => {
    playerForm.remove();
    updateStarterCount(); // Update count when form is removed
  });

  // Add event listener to starter checkbox
  const starterCheckbox = playerForm.querySelector(".new-player-starter");
  if (starterCheckbox) {
    starterCheckbox.addEventListener("change", () => {
      updateStarterCount(); // Update count when starter status changes
    });
  }

  newPlayersList.appendChild(playerForm);
}

// Handle starter toggle (no automatic changes, just save the change)
function handleStarterToggle(playerID, newStarterValue) {
  const player = originalPlayersData.find((p) => p.PlayerID === playerID);
  if (!player) return;

  const originalStarter = player.starter === true;

  // Save the change (no validation here, validation happens on update)
  playerStarterChanges[playerID] = {
    original: originalStarter,
    new: newStarterValue,
  };

  // Update UI
  updateStarterSwitchUI(playerID, newStarterValue);

  // Update starter count display
  updateStarterCount();
}

// Update starter switch UI
function updateStarterSwitchUI(playerID, isStarter) {
  const playerDiv = document.querySelector(`[data-player-id="${playerID}"]`);
  if (!playerDiv) return;

  const slider = playerDiv.querySelector(".starter-slider");
  const thumb = playerDiv.querySelector(".starter-slider-thumb");

  if (slider && thumb) {
    slider.style.backgroundColor = isStarter ? "#4caf50" : "#ccc";
    thumb.style.left = isStarter ? "24px" : "3px";
  }

  // Update border color
  playerDiv.style.borderColor = isStarter ? "#4caf50" : "#ddd";
  playerDiv.style.background = isStarter ? "#f1f8f4" : "#f9f9f9";

  // Update starter badge
  const nameDiv = playerDiv.querySelector('div[style*="font-weight: 600"]');
  if (nameDiv) {
    if (isStarter) {
      if (!nameDiv.querySelector('span[style*="STARTER"]')) {
        const badge = document.createElement("span");
        badge.style.cssText =
          "background: #4caf50; color: white; padding: 2px 6px; border-radius: 4px; font-size: 10px;";
        badge.textContent = "STARTER";
        nameDiv.appendChild(badge);
      }
    } else {
      const badge = nameDiv.querySelector('span[style*="STARTER"]');
      if (badge) badge.remove();
    }
  }
}

// Update starter count display
function updateStarterCount() {
  let currentStarters = 0;

  // Count existing players (excluding those marked for deletion)
  originalPlayersData.forEach((p) => {
    // Skip players that are marked for deletion
    if (selectedPlayersForDelete.includes(p.PlayerID)) {
      return;
    }
    const change = playerStarterChanges[p.PlayerID];
    const currentValue = change ? change.new : p.starter === true;
    if (currentValue) currentStarters++;
  });

  // Count new players that are marked as starters
  const newPlayers = collectNewPlayers();
  newPlayers.forEach((newPlayer) => {
    if (newPlayer.starter === true) {
      currentStarters++;
    }
  });

  // Update count in UI if element exists
  let countElement = document.getElementById("starterCountDisplay");
  if (!countElement) {
    const playersContainer = document.getElementById("playersListContainer");
    if (playersContainer) {
      countElement = document.createElement("div");
      countElement.id = "starterCountDisplay";
      countElement.style.cssText =
        "margin-bottom: 15px; padding: 10px; background: #e3f2fd; border-radius: 8px; font-weight: 600; color: #1976d2;";
      playersContainer.insertBefore(
        countElement,
        playersContainer.querySelector("h3").nextSibling
      );
    }
  }

  if (countElement) {
    const status =
      currentStarters === 11 ? "✅" : currentStarters < 11 ? "⚠️" : "❌";
    countElement.textContent = `${status} Starterlar: ${currentStarters}/11`;
    countElement.style.color =
      currentStarters === 11
        ? "#4caf50"
        : currentStarters < 11
        ? "#ff9800"
        : "#f44336";
  }
}

// Collect new players data
function collectNewPlayers() {
  const forms = document.querySelectorAll(".new-player-form");
  newPlayersToAdd = [];

  forms.forEach((form) => {
    const name = form.querySelector(".new-player-name")?.value.trim();
    const position = form.querySelector(".new-player-position")?.value;
    const shirtNumber = parseInt(
      form.querySelector(".new-player-shirt")?.value
    );
    const starter = form.querySelector(".new-player-starter")?.checked || false;

    if (name && position && shirtNumber) {
      newPlayersToAdd.push({
        name,
        position,
        shirtNumber,
        goals: 0,
        assists: 0,
        injury: false,
        winrate: 50,
        nextMatch: true,
        starter: starter,
      });
    }
  });

  return newPlayersToAdd;
}

// Delete selected players
async function deleteSelectedPlayers() {
  if (!selectedTeamForPlayers) {
    showErrorMessage("⚠️ Iltimos, avval jamoani tanlang", true);
    return;
  }

  if (selectedPlayersForDelete.length === 0) {
    showErrorMessage("⚠️ O'chirish uchun o'yinchilarni tanlang", true);
    return;
  }

  // Tasdiqlash modalini ko'rsatish
  const confirmModal = document.getElementById("deletePlayerConfirmModal");
  const confirmMessage = document.getElementById("deleteConfirmMessage");
  const confirmBtn = document.getElementById("confirmDeleteBtn");
  const cancelBtn = document.getElementById("cancelDeleteBtn");

  if (!confirmModal || !confirmMessage || !confirmBtn || !cancelBtn) {
    console.error("Delete confirmation modal elementlari topilmadi!");
    // Fallback to confirm
    if (
      !confirm(
        `${selectedPlayersForDelete.length} ta o'yinchi o'chiriladi. Davom etasizmi?`
      )
    ) {
      return;
    }
  } else {
    // Modal xabarini to'ldirish
    const playerCount = selectedPlayersForDelete.length;
    confirmMessage.innerHTML = `
      <strong>${playerCount} ta o'yinchi</strong> o'chiriladi.<br>
      Bu amalni bekor qilib bo'lmaydi. Davom etasizmi?
    `;

    // Modalni ochish
    confirmModal.style.display = "block";

    // Promise orqali javobni kutish
    const userConfirmed = await new Promise((resolve) => {
      let resolved = false;

      const handleConfirm = () => {
        if (resolved) return;
        resolved = true;
        confirmModal.style.display = "none";
        confirmBtn.removeEventListener("click", handleConfirm);
        cancelBtn.removeEventListener("click", handleCancel);
        confirmModal.removeEventListener("click", handleModalClick);
        resolve(true);
      };

      const handleCancel = () => {
        if (resolved) return;
        resolved = true;
        confirmModal.style.display = "none";
        confirmBtn.removeEventListener("click", handleConfirm);
        cancelBtn.removeEventListener("click", handleCancel);
        confirmModal.removeEventListener("click", handleModalClick);
        resolve(false);
      };

      const handleModalClick = (e) => {
        if (e.target === confirmModal && !resolved) {
          resolved = true;
          confirmModal.style.display = "none";
          confirmBtn.removeEventListener("click", handleConfirm);
          cancelBtn.removeEventListener("click", handleCancel);
          confirmModal.removeEventListener("click", handleModalClick);
          resolve(false);
        }
      };

      // Event listener'larni qo'shish
      confirmBtn.addEventListener("click", handleConfirm);
      cancelBtn.addEventListener("click", handleCancel);
      confirmModal.addEventListener("click", handleModalClick);
    });

    if (!userConfirmed) {
      return;
    }
  }

  try {
    const response = await fetch("/api/getService", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teamId: selectedTeamForPlayers,
        action: "delete",
        deletePlayerIds: selectedPlayersForDelete, // Fixed: playerIds -> deletePlayerIds
      }),
    });

    if (!response.ok) throw new Error("O'chirishda xatolik");

    const data = await response.json();
    showErrorMessage(
      `✅ ${data.message || "O'yinchilar muvaffaqiyatli o'chirildi!"}`
    );

    // Reload players
    await loadPlayersForTeam(selectedTeamForPlayers);
    selectedPlayersForDelete = [];
    updateSelectedPlayers();
  } catch (error) {
    console.error("Delete xatolik:", error);
    showErrorMessage("❌ O'yinchilarni o'chirishda xatolik yuz berdi", true);
  }
}

// Update/Add players
async function updatePlayers() {
  if (!selectedTeamForPlayers) {
    alert("Iltimos, avval jamoani tanlang");
    return;
  }

  // Collect new players first to include them in validation
  const newPlayers = collectNewPlayers();

  // Check starter count - must be exactly 11
  // Count existing players (excluding those marked for deletion)
  let currentStarters = 0;
  originalPlayersData.forEach((p) => {
    // Skip players that are marked for deletion
    if (selectedPlayersForDelete.includes(p.PlayerID)) {
      return;
    }
    const change = playerStarterChanges[p.PlayerID];
    const currentValue = change ? change.new : p.starter === true;
    if (currentValue) currentStarters++;
  });

  // Count new players that are marked as starters
  newPlayers.forEach((newPlayer) => {
    if (newPlayer.starter === true) {
      currentStarters++;
    }
  });

  if (currentStarters !== 11) {
    let errorMessage = "";
    if (currentStarters < 11) {
      errorMessage = `❌ XATOLIK: Starterlar soni ${currentStarters} ta. 11 ta bo'lishi kerak! Iltimos, ${
        11 - currentStarters
      } ta o'yinchi starterini true qiling.`;
    } else {
      errorMessage = `❌ XATOLIK: Starterlar soni ${currentStarters} ta. 11 ta bo'lishi kerak! Iltimos, ${
        currentStarters - 11
      } ta o'yinchi starterini false qiling.`;
    }
    showErrorMessage(errorMessage, true); // true = modal ichida ko'rsatish
    return; // Don't proceed with update
  }

  // Collect starter changes (only players whose starter status changed)
  const starterUpdates = [];
  Object.keys(playerStarterChanges).forEach((playerID) => {
    const change = playerStarterChanges[playerID];
    if (change.original !== change.new) {
      starterUpdates.push({
        playerID: parseInt(playerID),
        starter: change.new,
      });
    }
  });

  // Collect player updates (name and shirtNumber changes)
  const playerInfoUpdates = [];
  Object.keys(playerUpdates).forEach((playerID) => {
    const update = playerUpdates[playerID];
    const player = originalPlayersData.find(
      (p) => p.PlayerID === parseInt(playerID)
    );
    if (player && update && !update.editing) {
      // Only include if there are actual changes
      if (
        update.name !== player.name ||
        update.shirtNumber !== player.shirtNumber
      ) {
        playerInfoUpdates.push({
          playerID: parseInt(playerID),
          name: update.name,
          shirtNumber: update.shirtNumber,
        });
      }
    }
  });

  if (
    newPlayers.length === 0 &&
    selectedPlayersForDelete.length === 0 &&
    starterUpdates.length === 0 &&
    playerInfoUpdates.length === 0
  ) {
    showErrorMessage(
      "⚠️ Yangilash yoki qo'shish uchun o'zgarishlar topilmadi",
      true
    );
    return;
  }

  try {
    const response = await fetch("/api/getService", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teamId: selectedTeamForPlayers,
        action: "update",
        newPlayers: newPlayers,
        deletePlayerIds: selectedPlayersForDelete,
        starterUpdates: starterUpdates, // Starter changes
        playerUpdates: playerInfoUpdates, // Player info updates (name, shirtNumber)
      }),
    });

    if (!response.ok) throw new Error("Update xatolik");

    const data = await response.json();
    showErrorMessage(
      `✅ ${data.message || "O'yinchilar muvaffaqiyatli yangilandi!"}`,
      true
    );

    // Reset and reload
    document.getElementById("newPlayersList").innerHTML = "";
    selectedPlayersForDelete = [];
    newPlayersToAdd = [];
    playerStarterChanges = {};
    playerUpdates = {}; // Reset player updates
    originalPlayersData = [];
    updateSelectedPlayers();
    await loadPlayersForTeam(selectedTeamForPlayers);
  } catch (error) {
    console.error("Update xatolik:", error);
    showErrorMessage("❌ O'yinchilarni yangilashda xatolik yuz berdi", true);
  }
}

// Initialize player update modal
function initializePlayerUpdateModal() {
  const updatePlayerBtn = document.getElementById("updatePlayerBtn");
  const updatePlayersModal = document.getElementById("updatePlayersModal");
  const closeModal = document.getElementById("closeUpdatePlayersModal");
  const cancelBtn = document.getElementById("cancelUpdatePlayersBtn");
  const teamSelect = document.getElementById("teamSelectForPlayers");
  const addNewPlayerBtn = document.getElementById("addNewPlayerBtn");
  const deleteBtn = document.getElementById("deleteSelectedPlayersBtn");
  const updateBtn = document.getElementById("updatePlayersBtn");

  // Open modal
  if (updatePlayerBtn) {
    updatePlayerBtn.addEventListener("click", async () => {
      updatePlayersModal.style.display = "block";

      // Select elementni qayta olish (modal ochilgandan keyin)
      const teamSelectInModal = document.getElementById("teamSelectForPlayers");
      if (!teamSelectInModal) {
        console.error("❌ Modal ochilganda teamSelectForPlayers topilmadi!");
        showErrorMessage("❌ Select element topilmadi!");
        return;
      }

      // Event listener qo'shish (agar hali qo'shilmagan bo'lsa)
      if (!teamSelectInModal.dataset.listenerAttached) {
        teamSelectInModal.dataset.listenerAttached = "true";
        teamSelectInModal.addEventListener("change", async (e) => {
          const teamId = parseInt(e.target.value);
          console.log("🔄 Team select o'zgardi. Tanlangan teamId:", teamId);

          // Logo ko'rsatish
          const selectedOption = e.target.options[e.target.selectedIndex];
          const teamLogo = selectedOption?.dataset.logo || "";
          const teamLogoImg = document.getElementById("selectedTeamLogo");

          if (teamId && teamLogo && teamLogoImg) {
            teamLogoImg.src = teamLogo;
            teamLogoImg.style.display = "block";
            teamLogoImg.alt = selectedOption.textContent;
          } else if (teamLogoImg) {
            teamLogoImg.style.display = "none";
            teamLogoImg.src = "";
          }

          if (teamId) {
            selectedTeamForPlayers = teamId;
            console.log("📥 Players yuklash boshlandi, teamId:", teamId);
            await loadPlayersForTeam(teamId);
          } else {
            selectedTeamForPlayers = null;
            const playersContainer = document.getElementById(
              "playersListContainer"
            );
            if (playersContainer) {
              playersContainer.style.display = "none";
            }
            console.log("❌ TeamId topilmadi, players list yashirildi");
          }
        });
        console.log("✅ Modal ichida team select event listener qo'shildi");
      }

      await loadTeamsForPlayerUpdate();
      selectedTeamForPlayers = null;
      selectedPlayersForDelete = [];
      newPlayersToAdd = [];
      playerStarterChanges = {};
      playerUpdates = {}; // Reset player updates
      originalPlayersData = [];
      document.getElementById("playersListContainer").style.display = "none";
      document.getElementById("selectedPlayersContainer").style.display =
        "none";
      document.getElementById("newPlayersList").innerHTML = "";

      // Reset select
      if (teamSelectInModal) {
        teamSelectInModal.value = "";
      }
    });
  }

  // Close modal
  if (closeModal) {
    closeModal.addEventListener("click", () => {
      updatePlayersModal.style.display = "none";
    });
  }

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      updatePlayersModal.style.display = "none";
    });
  }

  // Team selection
  if (teamSelect) {
    console.log("✅ Team select event listener qo'shildi");
    teamSelect.addEventListener("change", async (e) => {
      const teamId = parseInt(e.target.value);
      console.log("🔄 Team select o'zgardi. Tanlangan teamId:", teamId);
      if (teamId) {
        selectedTeamForPlayers = teamId;
        console.log("📥 Players yuklash boshlandi, teamId:", teamId);
        await loadPlayersForTeam(teamId);
      } else {
        selectedTeamForPlayers = null;
        document.getElementById("playersListContainer").style.display = "none";
        console.log("❌ TeamId topilmadi, players list yashirildi");
      }
    });
  } else {
    console.error("❌ teamSelect topilmadi! Event listener qo'shilmadi!");
  }

  // Add new player
  if (addNewPlayerBtn) {
    addNewPlayerBtn.addEventListener("click", addNewPlayerForm);
  }

  // Delete players
  if (deleteBtn) {
    deleteBtn.addEventListener("click", deleteSelectedPlayers);
  }

  // Update players
  if (updateBtn) {
    updateBtn.addEventListener("click", updatePlayers);
  }
}

// Initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializePlayerUpdateModal);
} else {
  initializePlayerUpdateModal();
}
