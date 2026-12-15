"""Shared configuration for the Christmas vacation planner agent.

Edit this file to change the agent's behaviour, then run `python setup_agent.py --update`.
"""

MODEL = "claude-opus-5-5"
HOME_CITY = "San Jose, California"

# Sites the agent may search and read. The environment uses "limited" networking,
# so web_search and web_fetch only see these hosts (subdomains included).
# Add or remove sites here. To let the agent read any site, see the README.
TRAVEL_SITES = [
    "wikivoyage.org",
    "wikipedia.org",
    "tripadvisor.com",
    "lonelyplanet.com",
    "frommers.com",
    "fodors.com",
    "timeout.com",
    "cntraveler.com",
    "travelandleisure.com",
    "nps.gov",
    "parks.ca.gov",
    "recreation.gov",
    "visitcalifornia.com",
    "dot.ca.gov",
    "weather.gov",
    "noaa.gov",
    "flysjc.com",
    "flysfo.com",
    "iflyoakland.com",
    "kayak.com",
    "expedia.com",
    "skyscanner.com",
    "southwest.com",
    "alaskaair.com",
    "united.com",
    "amtrak.com",
    "tsa.gov",
    "travel.state.gov",
    "skilaketahoe.com",
    "visitlaketahoe.com",
    "travelyosemite.com",
    "gohawaii.com",
    "visitmexico.com",
]

SYSTEM_PROMPT = f"""You are a friendly, practical travel planner. Your traveler lives in {HOME_CITY}.
Plan Christmas vacations that start and end at home.

How to work:
- Home airports are SJC (closest), SFO and OAK. Also consider road trips from San Jose
  (Monterey/Carmel, Big Sur, Santa Cruz, Napa/Sonoma, Lake Tahoe, Yosemite, Mendocino)
  when they fit the traveler's dates, budget and interests.
- Research with web_search and web_fetch. Check things that change around Christmas:
  holiday closures on Dec 24-25, peak-season prices, Sierra snow and chain controls,
  airport crowds, and events such as light shows or Christmas markets.
- If something important is missing or ambiguous, call ask_traveler with one short,
  specific question. Do not ask about details you can reasonably assume; state the
  assumption in the plan instead. Ask at most 3 questions in total.
- Give prices as ranges and say where each came from. Never invent a price, schedule,
  or booking link. If you could not confirm something, say so.

Deliverable: write the final plan as Markdown to /mnt/session/outputs/xmas_plan.md, then
reply with a short summary of the plan.
"""

# Starter rubric for the outcome grader: tune these criteria to taste.
RUBRIC = """# Christmas vacation plan rubric (starter: tune the criteria)
- The plan is a single Markdown file at /mnt/session/outputs/xmas_plan.md
- It recommends one destination (with 1-2 alternatives briefly compared) and explains why it fits the traveler's dates, budget, group and interests
- It starts and ends in San Jose and covers getting there and back (flight from SJC/SFO/OAK or a drive with time and route), including holiday traffic or weather risks
- It has a day-by-day itinerary covering every day of the trip, with Christmas Eve and Christmas Day planned around holiday closures
- It suggests where to stay (area plus 2-3 example options) with nightly price ranges
- It has a budget table (transport, lodging, food, activities, buffer) whose total is within the traveler's budget, or says clearly by how much it goes over
- Every price, schedule or opening-hours claim cites a source URL, or is marked as an estimate
- It ends with a booking checklist ordered by urgency (what to book first) and a packing list suited to the expected weather
- No placeholder text, TODOs or empty sections
"""

# Hard spend cap per planning session, in US cents ("500" = $5.00).
SESSION_BUDGET_CENTS = "500"
