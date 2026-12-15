"""One-time setup: create the environment and the agent, and save their IDs.

    python setup_agent.py            # create (does nothing if already set up)
    python setup_agent.py --update   # push changes from agent_config.py to the existing agent

The IDs are stored in .agent_ids.json, which plan_trip.py reads on every run.
"""

import argparse
import json
import pathlib
import sys

import anthropic

import agent_config as cfg

IDS_FILE = pathlib.Path(__file__).with_name(".agent_ids.json")


def environment_config() -> dict:
    hosts = []
    for site in cfg.TRAVEL_SITES:
        hosts += [site, f"*.{site}"]  # a bare host does not match its subdomains
    return {
        "type": "cloud",
        "networking": {"type": "limited", "allowed_hosts": hosts},
    }


def agent_tools() -> list:
    return [
        {
            "type": "agent_toolset_20260401",
            "default_config": {"enabled": True, "permission_policy": {"type": "auto"}},
            "configs": [
                {
                    "name": "web_search",
                    "enabled": True,
                    "allowed_domains": cfg.TRAVEL_SITES,
                    "user_location": {
                        "type": "approximate",
                        "city": "San Jose",
                        "region": "California",
                        "country": "US",
                        "timezone": "America/Los_Angeles",
                    },
                },
                {
                    "name": "web_fetch",
                    "enabled": True,
                    "allowed_domains": cfg.TRAVEL_SITES,
                    "max_content_tokens": 40000,
                },
            ],
        },
        {
            "type": "custom",
            "name": "ask_traveler",
            "description": (
                "Ask the traveler one short clarifying question in their terminal and get "
                "their typed answer. Read-only: it changes nothing."
            ),
            "input_schema": {
                "type": "object",
                "properties": {
                    "question": {"type": "string", "description": "The question to ask."}
                },
                "required": ["question"],
            },
            "permission_policy": {"type": "auto"},
        },
    ]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--update", action="store_true", help="update the existing agent")
    args = parser.parse_args()

    client = anthropic.Anthropic()

    if IDS_FILE.exists():
        ids = json.loads(IDS_FILE.read_text())
        if not args.update:
            print(f"Already set up: {ids}. Use --update to push config changes.")
            return
        env = client.beta.environments.update(ids["environment_id"], config=environment_config())
        current = client.beta.agents.retrieve(ids["agent_id"])
        agent = client.beta.agents.update(
            ids["agent_id"],
            version=current.version,
            model=cfg.MODEL,
            system=cfg.SYSTEM_PROMPT,
            tools=agent_tools(),
        )
        print(f"Updated agent {agent.id} to version {agent.version}; environment {env.id}.")
        return

    if args.update:
        sys.exit("Nothing to update yet: run without --update first.")

    env = client.beta.environments.create(
        name="xmas-vacation-planner-env",
        config=environment_config(),
    )
    agent = client.beta.agents.create(
        name="Christmas Vacation Planner",
        model=cfg.MODEL,
        system=cfg.SYSTEM_PROMPT,
        tools=agent_tools(),
    )
    IDS_FILE.write_text(json.dumps({"environment_id": env.id, "agent_id": agent.id}, indent=2))
    print(f"Created environment {env.id} and agent {agent.id} (version {agent.version}).")
    print(f"Saved to {IDS_FILE.name}. Now run: python plan_trip.py")


if __name__ == "__main__":
    main()
