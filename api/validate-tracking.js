// api/validate-tracking.js
// Vercel serverless function — validates a tracking number against a Google Sheet

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { tracking_number } = req.body;

  if (!tracking_number) {
    return res.status(400).json({ valid: false, error: "No tracking number provided" });
  }

  try {
    // Fetch the published Google Sheet as CSV
    // GOOGLE_SHEET_CSV_URL = the full "Publish to web" CSV link from Google Sheets
    const sheetUrl = process.env.GOOGLE_SHEET_CSV_URL;
    const response = await fetch(sheetUrl);

    if (!response.ok) {
      throw new Error("Failed to fetch sheet");
    }

    const csvText = await response.text();
    const rows = parseCSV(csvText);

    // Find the row matching the tracking number (case-insensitive, trimmed)
    const match = rows.find(
      (row) => row.tracking_number?.trim().toLowerCase() === tracking_number.trim().toLowerCase()
    );

    if (!match) {
      return res.status(200).json({ valid: false });
    }

    return res.status(200).json({
      valid: true,
      address: match.address || null,
      area: match.area || null,
      notes: match.notes || null,
    });
  } catch (err) {
    console.error("Error validating tracking number:", err);
    return res.status(500).json({ valid: false, error: "Internal server error" });
  }
}

// Simple CSV parser — handles the first row as headers
function parseCSV(text) {
  const lines = text.trim().split("\n");
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));

  return lines.slice(1).map((line) => {
    const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
    return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ""]));
  });
}
