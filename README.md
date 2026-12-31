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
  writes half as many again as needed, so one bad question does not waste the whole test.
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
| Test questions that pass the checks and are really sound | 67 of 100 | 78 of 100 |
| The same questions after a second solution | 58 of 71 | 74 of 80 |

The form is nearly always right, yet more than a quarter of the accepted questions had a wrong answer key, a second correct
option or no clear meaning. Checks on the form cannot see that, so the app now lets `qwen2.5:7b` solve every question again
**without showing it the key**. The model gives a short reason and then marks every option that could be correct. A question stays
only if that is exactly the option in the key. If too few are left, rejected ones fill up the test and the result screen marks them.

| Which questions stay? | Sound, first half | Sound, second half |
|---|---|---|
| All, as before | 74 of 100 (74%) | 71 of 100 (71%) |
| `qwen2.5:7b` picks the same letter | 71 of 86 (83%) | 69 of 82 (84%) |
| **`qwen2.5:7b` gives a reason, then marks the same option only** | **70 of 80 (88%)** | **62 of 71 (87%)** |
| Both models do so | 46 of 49 (94%) | 44 of 47 (94%) |

Twelve rules were compared ([full table](docs/model-karsilastirma.md), Turkish). The rule was chosen on the first half, by sound minus
faulty questions left, and tested on the second. It removes 36 of the 55 faulty questions and loses 13 of the 145 sound ones.
Asking both models is stricter, but throws away half of all questions.

**In use the gain is much smaller.** The app then wrote 20 complete tests with the new step, and 79 of the 100 questions were sound.
Before the change it was 75 of 100 with the same choice of models, so the difference may be chance. The second solution had
approved 18 of the 21 faulty questions in these tests: the solver tends to accept what a similar model finds plausible, above all in probability and spelling.
A model that cannot write a sound question is a weak judge of one.

In the first 200 questions, those about dates in history were all sound. Those about spelling rules almost never were, and the
second solution does not change that (3 of 10 in the new tests). On notes with formulas `qwen2.5:7b` did better (24 of 30 against
16 of 30), so the app sends those to it. The result screen tells students that the answer key can be wrong.

A large language model compared all 300 questions with their notes, the last 100 without seeing the result
of the second solution (faulty ones: [first 200](tools/n8n-gen/eval/faulty.json),
[new tests](tools/n8n-gen/eval/faulty_new_tests.json)). No human expert has checked these verdicts, and ten notes are a small sample.

### Questions about the notes

The chat used to pass the stored summaries to the model, cut off after 6,000 characters. Summaries leave out details, so the model
declined or guessed. Now it gets the notes themselves: whole if they are short, otherwise the passages that share the most telling
words with the question (BM25 on five-letter word stems, written in plain JavaScript inside the workflow).

30 questions about details of ten notes, written before the search and phrased differently from the notes, with the models that the
app chooses:

| | Right answers | Characters given to the model |
|---|---|---|
| Before: summaries | 17 of 30 | 6,800 |
| **Now: matching passages** | **28 of 30** | **2,300** |

Before, the model said that the sultan read out the edict of 1839 and that the parliament of 1877 opened in 1909. Both answers were in the
notes. The right passage ranks first for 29 of the 30 questions. Fixed patterns judged the replies
([questions](tools/n8n-gen/eval/note_questions.mjs), [replies](tools/n8n-gen/eval/results_chat.json)).

## Tests

| What | How | Size |
|---|---|---|
| n8n workflows | A small simulator runs the workflow files with their real JavaScript, an in-memory database and scripted model replies | 195 scenarios |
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

- About one in five questions in a test is still faulty, see above, and most of those are about spelling or probability. A larger
  model for the second solution is the next thing to try.
- The setup is for one computer: plain HTTP, no rate limits, no backups.
- PDF upload reads selectable text only. Scanned pages need OCR, which is not included.
- The chat finds passages by words, not by meaning. A question that shares no word with the notes gets the short summaries instead.

## Author

Fatih Aydın, Electrical and Electronics Engineering, Dicle University. The project began as an internship case study
([scoring table](docs/degerlendirme-kriterleri.md), Turkish); the company asked for MongoDB.

Code: MIT license.
