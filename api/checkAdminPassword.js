export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "infox1";
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ message: "Parol kerak", success: false });
  }

  if (password === ADMIN_PASSWORD) {
    return res.status(200).json({ message: "Parol to'g'ri", success: true });
  } else {
    return res.status(401).json({ message: "Noto'g'ri parol", success: false });
  }
}
