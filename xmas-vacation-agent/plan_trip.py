"""Plan a Christmas vacation from San Jose with the Managed Agents planner.

    python plan_trip.py

Asks a few questions, starts a session, streams the agent's progress, saves the
finished plan to plans/, then lets you request revisions.
"""

import datetime
import itertools
import json
import pathlib
import sys
import threading
import time

import anthropic

import agent_config as cfg

HERE = pathlib.Path(__file__).parent
IDS_FILE = HERE / ".agent_ids.json"
PLANS_DIR = HERE / "plans"

client = anthropic.Anthropic()
terminal = threading.Lock()  # one prompt on screen at a time

seen: set[str] = set()  # event IDs already handled
closed: set[str] = set()  # tool calls that already have a result
asked: dict = {}  # custom tool calls waiting for the echo of our confirmation
approved: set[str] = set()  # calls this client allowed
session = None


# ---------------------------------------------------------------- terminal I/O

def ask(prompt: str, default: str = "") -> str:
    suffix = f" [{default}]" if default else ""
    answer = input(f"{prompt}{suffix}: ").strip()
    return answer or default


def gather_trip_details() -> str:
    year = datetime.date.today().year
    print("Let's plan your Christmas vacation from San Jose. Press Enter to accept a default.\n")
    details = {
        "Dates": ask("Travel dates", f"Dec 22 - Dec 28, {year}"),
        "Travelers": ask("Who is going (e.g. 2 adults, 2 kids aged 6 and 9)", "2 adults"),
        "Total budget (USD)": ask("Total budget in USD, everything included", "4000"),
        "Travel style": ask("Fly or drive?", "either"),
        "Interests": ask("Interests (snow, beach, city lights, food, hiking...)", "open to ideas"),
        "Destinations in mind": ask("Any destinations in mind?", "none, surprise me"),
        "Other notes": ask("Anything else (dietary needs, mobility, pets...)", "none"),
    }
    return "\n".join(f"- {k}: {v}" for k, v in details.items())


# ------------------------------------------------------------------ tool calls

def send(event: dict) -> None:
    # Extra retries: the agent waits on this answer.
    client.with_options(max_retries=100).beta.sessions.events.send(session.id, events=[event])


def ask_traveler(call) -> str:
    question = (call.input or {}).get("question", "").strip() or "(empty question)"
    with terminal:
        print(f"\n\n❓ Planner asks: {question}")
        answer = input("> ").strip()
    return answer or "(the traveler gave no answer; make a reasonable assumption and state it)"


CUSTOM_TOOLS = {"ask_traveler": ask_traveler}


def confirm(call) -> None:
    try:
        with terminal:
            print(f"\n\nThe agent wants to run {call.name} with {json.dumps(call.input)}")
            ok = input("Allow? [y/N] ").strip().lower() == "y"
    except Exception:
        ok = False
    if ok:
        approved.add(call.id)
    send({"type": "user.tool_confirmation", "tool_use_id": call.id, "result": "allow" if ok else "deny"})


def run_custom_tool(call) -> None:
    try:
        if call.evaluated_permission == "ask" and call.id not in approved:
            raise PermissionError("the traveler did not approve this call")
        tool = CUSTOM_TOOLS.get(call.name)
        if tool is None:
            raise ValueError(f"unknown tool {call.name}")
        text, is_error = tool(call) or "(no output)", False
    except Exception as error:
        text, is_error = f"{call.name} failed: {error}", True
    send({
        "type": "user.custom_tool_result",
        "custom_tool_use_id": call.id,
        "content": [{"type": "text", "text": text}],
        "is_error": is_error,
    })


# ---------------------------------------------------------------------- events

def note_result(event) -> None:
    if event.type == "user.custom_tool_result":
        closed.add(event.custom_tool_use_id)
    elif event.type in ("agent.tool_result", "user.tool_result"):
        closed.add(event.tool_use_id)
    elif event.type == "agent.mcp_tool_result":
        closed.add(event.mcp_tool_use_id)


def describe_tool(event) -> str:
    data = event.input or {}
    if event.name == "web_search":
        return f"🔎 searching: {data.get('query', '')}"
    if event.name == "web_fetch":
        return f"📄 reading: {data.get('url', '')}"
    return f"🛠  {event.name}"


def handle(event) -> bool:
    """Process one event. Returns True when the turn is over."""
    if event.id in seen:
        return False
    seen.add(event.id)
    note_result(event)

    if event.type in ("agent.tool_use", "agent.mcp_tool_use", "agent.custom_tool_use") and event.id not in closed:
        is_custom = event.type == "agent.custom_tool_use"
        if not is_custom:
            print(f"\n  {describe_tool(event)}", flush=True)
        if event.evaluated_permission == "ask":
            if is_custom:
                asked[event.id] = event
            threading.Thread(target=confirm, args=(event,), daemon=True).start()
        elif event.evaluated_permission == "allow" and is_custom:
            threading.Thread(target=run_custom_tool, args=(event,)).start()
        elif is_custom and event.evaluated_permission != "deny":
            raise RuntimeError(f"Not running {event.id}: its permission is {event.evaluated_permission}")
    elif event.type == "user.tool_confirmation":
        call = asked.pop(event.tool_use_id, None)
        if call and event.result == "allow" and call.id not in closed:
            threading.Thread(target=run_custom_tool, args=(call,)).start()
    elif event.type == "agent.message":
        for block in event.content:
            if block.type == "text":
                print(f"\n{block.text}", flush=True)
    elif event.type == "span.outcome_evaluation_start":
        print(f"\n  ✅ Reviewing draft #{event.iteration + 1} against the checklist...", flush=True)
    elif event.type == "span.outcome_evaluation_end":
        print(f"\n  Review result: {event.result}. {event.explanation}", flush=True)
    elif event.type == "session.error":
        print(f"\n  Session error: {event.error.message}", flush=True)
    elif event.type == "session.status_idle":
        if event.stop_details:
            print(f"\n  Stopped early: {event.stop_details.type}")
        return event.stop_reason.type != "requires_action"
    return event.type == "session.status_terminated"


def run_turn(event: dict) -> None:
    """Send one user event and stream until the agent finishes the turn."""
    for old in client.beta.sessions.events.list(session.id, types=["session.status_idle"]):
        seen.add(old.id)  # an earlier turn's idle doesn't end this one
    client.beta.sessions.events.send(session.id, events=[event])
    while True:
        try:
            with client.beta.sessions.events.stream(session.id) as stream:
                # A stream only carries new events, so read earlier ones from history.
                history = [e for e in client.beta.sessions.events.list(session.id) if e.processed_at]
                for past in history:
                    note_result(past)
                if any(handle(e) for e in itertools.chain(history, stream)):
                    return
        except anthropic.APIError as error:
            if getattr(error, "status_code", None) in (400, 401, 403, 404):
                raise
        time.sleep(1)  # the stream dropped or ended early: reconnect


# ------------------------------------------------------------------- outputs

def download_plan() -> list[pathlib.Path]:
    PLANS_DIR.mkdir(exist_ok=True)
    saved = []
    for _ in range(5):  # output files take a few seconds to be indexed
        files = client.beta.files.list(scope_id=session.id, betas=["managed-agents-2026-04-01"])
        for f in files.data:
            if not f.downloadable:
                continue
            path = PLANS_DIR / f.filename
            client.beta.files.download(f.id).write_to_file(path)
            saved.append(path)
        if saved:
            break
        time.sleep(2)
    return saved


# ---------------------------------------------------------------------- main

def main() -> None:
    global session
    if not IDS_FILE.exists():
        sys.exit("Run `python setup_agent.py` first.")
    ids = json.loads(IDS_FILE.read_text())

    details = gather_trip_details()
    today = datetime.date.today().isoformat()

    session = client.beta.sessions.create(
        agent=ids["agent_id"],
        environment_id=ids["environment_id"],
        async_tools={"type": "enabled"},
        budget={
            "type": "limit",
            "max_list_cost": {"amount": cfg.SESSION_BUDGET_CENTS, "currency": "USD"},
        },
        title="Christmas vacation plan",
    )
    print(f"\nPlanning... (trace: https://platform.claude.com/workspaces/default/agents/sessions/{session.id})")

    run_turn({
        "type": "user.define_outcome",
        "description": (
            f"Today is {today}. Plan a Christmas vacation for a traveler living in "
            f"{cfg.HOME_CITY}. Write it to /mnt/session/outputs/xmas_plan.md.\n\n"
            f"Trip details:\n{details}"
        ),
        "rubric": {"type": "text", "content": cfg.RUBRIC},
        "max_iterations": 3,
    })

    while True:
        paths = download_plan()
        if paths:
            print("\n📁 Saved: " + ", ".join(str(p) for p in paths))
        else:
            print("\n(No plan file was produced this turn.)")
        change = input("\nWant any changes? Describe them, or press Enter to finish: ").strip()
        if not change:
            break
        run_turn({
            "type": "user.message",
            "content": [{
                "type": "text",
                "text": f"{change}\n\nUpdate /mnt/session/outputs/xmas_plan.md with these changes.",
            }],
        })
    print("Happy holidays! 🎄")


if __name__ == "__main__":
    main()
