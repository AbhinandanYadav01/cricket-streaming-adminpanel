-- INSERT match
INSERT INTO matches
  (id, slug, title, team1, team2, match_type, venue, start_time, status, thumbnail, summary)
VALUES
  ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);

-- INSERT stream
INSERT INTO streams
  (id, match_id, label, iframe_url, quality, is_active, display_order, is_primary)
VALUES
  ($1, $2, $3, $4, $5, $6, $7, $8);

-- SELECT all matches
SELECT * FROM matches ORDER BY start_time ASC;

-- SELECT live matches
SELECT * FROM matches WHERE status = 'LIVE' ORDER BY start_time ASC;

-- SELECT one match with streams
SELECT m.*, s.*
FROM matches m
LEFT JOIN streams s ON s.match_id = m.id
WHERE m.id = $1
ORDER BY s.display_order ASC;

-- UPDATE match
UPDATE matches
SET title = $2,
    team1 = $3,
    team2 = $4,
    match_type = $5,
    venue = $6,
    start_time = $7,
    status = $8,
    thumbnail = $9,
    summary = $10,
    updated_at = NOW()
WHERE id = $1;

-- UPDATE stream
UPDATE streams
SET iframe_url = $2,
    quality = $3,
    is_active = $4,
    display_order = $5,
    updated_at = NOW()
WHERE id = $1;

-- DELETE match
DELETE FROM matches WHERE id = $1;

-- DELETE stream
DELETE FROM streams WHERE id = $1;
