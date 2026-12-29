# Study assistant that runs on your own computer

[![tests](https://github.com/Aydinfatih21/akilli-asistan/actions/workflows/tests.yml/badge.svg)](https://github.com/Aydinfatih21/akilli-asistan/actions/workflows/tests.yml) [Türkçe](README.tr.md)

A Flutter app for students. It summarises lecture notes, writes multiple-choice tests from them, grades the tests in code
and gives study advice that remembers earlier mistakes. The language models run locally with Ollama, so notes never leave
the computer. The user interface is Turkish.

**Flutter** · **n8n** (7 workflows, 18 endpoints) · **Ollama** (`gemma3:4b`, `qwen2.5:7b`) · **MongoDB** · **Docker Compose**

| Summary | Test | Result and advice | Chat about the notes |
|---|---|---|---|
| ![](docs/screenshots/03-not-ozet.png) | ![](docs/screenshots/05-test.png) | ![](docs/screenshots/06-sonuc.png) | ![](docs/screenshots/07-sohbet.png) |

[Demo video](docs/demo-videosu.mp4) (Turkish)

```mermaid
flowchart LR
    app[Flutter app] -->|"JSON + bearer token"| n8n[n8n webhooks]
    n8n <--> db[(MongoDB)]
    n8n -->|"prompt + JSON schema"| llm[Ollama]
    llm --> check{"Checks in code"}
    check -->|valid| n8n
    check -->|"invalid: up to 3 attempts, the last one with the other model"| llm
```

## Working with small models

Models with 4 to 7 billion parameters fit on a laptop, but their output cannot be trusted. Most of the work in this project
deals with that.

- **Every reply is checked in code.** The model gets a JSON schema, but that does not stop it from repeating a question,
  marking an answer that is not among the options or slipping into Chinese. Each question is checked on its own. The model
  writes two more than needed, so one bad question does not waste the whole test.
- **There is always a way out.** The third attempt uses the other model. If the advice still fails, a rule-based text takes its
  place, so the student gets a score even when Ollama is down.
- **Code does the counting.** Grading, weak topics and statistics never touch the model. Correct answers stay on the server
  until the test is handed in, and their positions are balanced, because models like to put the right option first.
- **The question picks the model.** Maths and code go to `qwen2.5:7b`, explanations in Turkish to `gemma3:4b`. The app shows
  which model answered and why.

## How good is the output?

Both models worked through ten study notes and ten chat questions, twice each, with the prompts and checks of the app
([inputs, outputs and verdicts](tools/n8n-gen/eval)).

| | `gemma3:4b` | `qwen2.5:7b` |
|---|---|---|
| Summaries, tests and chat replies that passed the checks at once | 59 of 60 | 59 of 60 |
| Passed within three attempts | 60 of 60 | 60 of 60 |
| Single test questions removed by the checks | 10 of 110 | 10 of 112 |
| **Accepted test questions that are really sound** | **67 of 100** | **78 of 100** |

The last row matters most. The form is nearly always right, yet more than a quarter of the accepted questions have a wrong
answer key, a second correct option or no clear meaning. Code cannot see that. Questions about dates in history were all
sound, questions about spelling rules almost never. On notes with formulas `qwen2.5:7b` did better (24 of 30 against 16 of 30),
so the app sends those to it. The result screen now tells students that the answer key can be wrong.

Claude, the AI assistant used in this project, compared all 200 questions with their notes
([list of faulty questions](tools/n8n-gen/eval/faulty.json)). No human expert has checked these verdicts, and ten notes are a
small sample.

## Tests

| What | How | Size |
|---|---|---|
| n8n workflows | A small simulator runs the workflow files with their real JavaScript, an in-memory database and scripted model replies | 176 scenarios |
| Whole system | Real n8n and MongoDB in Docker, with only the language model replaced: accounts, chat, notes, PDF upload, tests, error codes | 44 checks |
| Flutter app | HTTP client, Markdown view, data models | 20 tests |

All of them run on every push. The workflow files are generated from Python and JavaScript sources
([tools/n8n-gen](tools/n8n-gen)), and CI fails if the two differ.

## Run it

You need Docker, the Flutter SDK and about 8 GB of disk space for the models. An NVIDIA GPU with 8 GB is recommended.

```bash
cp .env.example .env        # change the two secrets in it
docker compose up -d        # database, models, n8n and all workflows
cd mobile && flutter run    # Android emulator, or: flutter run -d chrome
```

Without an NVIDIA GPU: `docker compose -f docker-compose.yml -f docker-compose.cpu.yml up -d`. Replies are then slow.

On first start, `n8n/init.sh` creates the database credential in n8n, then imports and publishes the workflows. To look at them,
open `http://localhost:5678` and create an owner account. To use a real phone, create that account first, then set
`N8N_BIND=0.0.0.0` in `.env`, because this also opens the n8n editor to your network.

## Layout

```
docker-compose.yml       MongoDB, Ollama, model download, n8n and its setup
mobile/                  Flutter app
mongo/init/              collections with schema validation and indexes
n8n/workflows/           generated workflows
tools/n8n-gen/           their sources, the simulator and the model evaluation
scripts/                 end-to-end checks (PowerShell)
docs/                    API contract, model comparison, sample notes (Turkish)
```

## Limits

- About one in four generated questions is faulty, see above. A next step would be to let the other model solve each question
  and to drop those where the answers differ.
- The setup is for one computer: plain HTTP, no rate limits, no backups.
- PDF upload reads selectable text only. Scanned pages need OCR, which is not included.
- Notes are passed to the chat as text, up to 6,000 characters per course. There is no search over larger collections.

## Author

Fatih Aydın, Electrical and Electronics Engineering, Dicle University. The project began as an internship case study
([scoring table](docs/degerlendirme-kriterleri.md), Turkish); the company asked for MongoDB.

The automatic setup, the CI tests, the model evaluation and parts of the documentation were written with Claude (Anthropic) as an
AI assistant. Code: MIT license.
