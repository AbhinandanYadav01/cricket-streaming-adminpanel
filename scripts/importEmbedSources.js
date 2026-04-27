import pg from "pg";

const { Client } = pg;

const sampleSources = [
  { label: "Stream 1", url: "https://embedrise.com/embed/STREAM_ID", matchSlug: "india-vs-australia" },
  { label: "Stream 2", url: "https://streamtp.com/embed/STREAM_ID", matchSlug: "india-vs-australia" },
  { label: "Stream 3", url: "https://techoreels.com/embed/STREAM_ID", matchSlug: "india-vs-australia" },
  { label: "Replay", url: "https://cricfree.sc/embed/STREAM_ID", matchSlug: "pakistan-vs-sri-lanka" }
];

async function main() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  await client.connect();

  for (const [index, source] of sampleSources.entries()) {
    const matchResult = await client.query(
      "SELECT id FROM cricwave_backend.\"Match\" WHERE slug = $1 LIMIT 1",
      [source.matchSlug]
    );

    if (matchResult.rows.length === 0) {
      console.warn(`Skipping ${source.matchSlug}: match not found`);
      continue;
    }

    const matchId = matchResult.rows[0].id;
    const streamId = `embed-${Date.now()}-${index + 1}`;

    await client.query(
      `INSERT INTO cricwave_backend."Stream"
        (id, "matchId", label, "iframeUrl", quality, "isActive", "displayOrder", "isPrimary", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, true, $6, false, NOW(), NOW())`,
      [streamId, matchId, source.label, source.url, "Embed", index + 10]
    );
  }

  await client.end();
  console.log("Embed sources imported.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
