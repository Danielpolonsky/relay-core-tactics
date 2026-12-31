-- Run in the private relay-core-tactics D1 console. Newest first.
SELECT json_extract(value, '$.received') AS received_utc,
       json_extract(value, '$.version') AS version,
       json_extract(value, '$.screen') AS screen,
       json_extract(value, '$.comment') AS comment,
       substr(key, 8) AS report_id
FROM relay_records
WHERE namespace = 'bug-reports' AND key LIKE 'report/%'
ORDER BY received_utc DESC;
