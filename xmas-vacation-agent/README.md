# Christmas Vacation Planner Agent

A Python agent that plans a Christmas trip starting and ending in San Jose, CA.
It runs on Claude Managed Agents: Anthropic hosts the agent loop and a sandbox
where its tools run, and your script streams its progress to the terminal.

What it does:

1. Asks you for dates, travelers, budget, fly-or-drive and interests.
2. Researches destinations, flights from SJC/SFO/OAK or road trips, lodging,
   holiday closures, weather and events, and may ask you a few follow-up questions.
3. Writes a day-by-day plan with a budget table, sources, a booking checklist
   and a packing list. A built-in grader checks the plan against a rubric
   (`RUBRIC` in `agent_config.py`) and the agent revises it until it passes.
4. Saves the plan to `plans/xmas_plan.md`, then lets you ask for changes.

## Setup

Requires Python 3.10+.

```bash
pip install -r requirements.txt
```

Sign in with `ant auth login` (browser sign-in to a Claude Console account), or
set `ANTHROPIC_API_KEY` with a key from the Claude Console.

Create the agent once (stores IDs in `.agent_ids.json`):

```bash
python setup_agent.py
```

## Plan a trip

```bash
python plan_trip.py
```

## Customize

Edit `agent_config.py`, then run `python setup_agent.py --update`:

- `SYSTEM_PROMPT`: how the planner thinks and works.
- `RUBRIC`: what a finished plan must contain.
- `TRAVEL_SITES`: the only sites the agent can search and read. The environment
  uses limited networking, so web search returns results from these sites only.
  If you want it to read any site, change `networking` to
  `{"type": "unrestricted"}` in `setup_agent.py` and drop `allowed_domains`;
  note that this also opens full internet access from the agent's sandbox.
- `SESSION_BUDGET_CENTS`: hard spend cap per planning session (default $5).

## Notes on cost and behavior

- Managed Agents is in beta. You pay for tokens plus session runtime, and
  session history is kept until you delete it.
- Async tools are on: the agent keeps researching while it waits for your answer
  to a question. To turn them off, set `async_tools={"type": "disabled"}` in
  `plan_trip.py`.
- Prices and schedules come from the web at planning time. Always confirm before booking.
