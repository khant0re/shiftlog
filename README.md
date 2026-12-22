# Пересменка / Shiftlog

A small Russian-language SOC handover journal. Open **index.html** in a browser. No server, package installation, account or network connection is required.

The sample shift covers 08:00–10:30 in Almaty on 16 June 2026. Six pre-grouped cases contain 23 synthetic events. Device names, accounts and change requests are fictional. The alert records use a simplified subset of Wazuh-style fields.

## Try case 184

At 09:37 the help desk unlocks a user account. At 10:15 the account is locked again. What should the next analyst check?

1. Search for `print-03 4740`. Search operates on whole cases so the surrounding evidence stays visible.
2. Select the 09:30 column and open the lockout event. Expand the JSON to compare the reporting agent and the source.
3. Clear the time filter. Look at the failed logons before and after the unlock.
4. Set the case to **В работе**, write a handover note and click **Сохранить**. Download the Markdown summary using **Скачать сводку**.

A useful note for the next analyst might read:

> После разблокировки в 09:37 ошибки с print-03 повторились в 09:45, 10:00 и 10:15. Запросил бы у владельца узла историю запуска заданий и сведения об используемой учётной записи. До сверки журналов причину не считаю установленной.

The password change request does not establish its outcome. The repeated timing supports a scheduled-job hypothesis. There is no task history in this fixture, so the case deliberately stays open for investigation.

## How it works

- Case priority uses the highest event level. This exercise maps 10+ to P1, 6–9 to P2 and lower values to P3.
- The histogram uses five-minute buckets within the selected case. Rust indicates a bucket with a level 10+ event.
- The interval detector groups 4625 events by source within a single-subject case. It requires at least three failures and equal positive gaps. It intentionally misses jitter and cannot establish cause.
- Closing requires both an outcome and a note. Export includes all saved cases, even when the queue is filtered.
- Notes are kept in browser storage where available. Storage for local files can vary by browser. Export before moving the file or changing browsers. No data is sent to a server.

## Development

The checked-in HTML is built from the files in `src/` and the fixed fixture. Python 3.10+ and Node.js 20+ are only needed for development.

```sh
python3 fixtures/shift.py
python3 build.py
node --test tests/core.test.js
node --check src/ui.js
```

The Python generator holds the timeline for each case. The JavaScript in `src/core.js` handles search, prioritization, interval detection and handover formatting. Editing generated HTML directly will lose changes on rebuild.

For a stable local origin, run `python3 -m http.server 8080 --bind 127.0.0.1` from this directory and open http://127.0.0.1:8080.

This is a training exercise with curated cases. It does not connect to a live SIEM, ingest arbitrary logs or store an audit trail. The template expects trusted bundled fixtures only. Keep real incidents and sensitive notes out of the demo.
