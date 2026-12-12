"""Workshop robots that work at a desk with a laptop or a stack of files (replaces the hammer robots).
Shared by build_desktop.py (prefix 'ws') and the mobile splice (prefix 'm')."""

BOT_DX, BOT_DY = 32, 4          # robot stands this far from its station, to the front-right
TOOLS = ['laptop', 'files', 'laptop', 'files']   # per station index


def _pts(*p):
    return ' '.join(f'{x:g},{y:g}' for x, y in p)


def desk(p):
    # Little iso cabinet to the robot's left, between it and the station (robot-local coords, before scale 1.2)
    return (f'<ellipse cx="-14.5" cy="4.6" rx="10" ry="3" fill="#047857" fill-opacity=".14"/>'
            f'<polygon points="{_pts((-23, -3.5), (-15, 0.5), (-15, 5), (-23, 1))}" fill="#E5E7EB"/>'
            f'<polygon points="{_pts((-15, 0.5), (-7, -3.5), (-7, 1), (-15, 5))}" fill="#D1D5DB"/>'
            f'<polygon points="{_pts((-15, -7.5), (-7, -3.5), (-15, 0.5), (-23, -3.5))}" fill="#F9FAFB"/>')


def laptop(p):
    # Front-facing like the robots: screen on a keyboard deck, sitting on the desk
    return (f'<g class="{p}-tool">'
            f'<polygon points="{_pts((-20.2, -5.4), (-10.8, -5.4), (-9.8, -3.4), (-21.2, -3.4))}" fill="#374151"/>'
            f'<path d="M-18.6 -4.75 h6.2 M-19 -4 h7" stroke="#6B7280" stroke-width=".5" stroke-linecap="round"/>'
            f'<rect x="-20" y="-14.4" width="9" height="9" rx="1" fill="#1F2937"/>'
            f'<rect class="{p}-screen" x="-19.2" y="-13.6" width="7.4" height="7.2" rx=".5"/>'
            f'<g class="{p}-type" stroke="#fff" stroke-width=".8" stroke-linecap="round">'
            f'<line x1="-18.2" y1="-11.8" x2="-13.2" y2="-11.8" pathLength="1"/>'
            f'<line x1="-18.2" y1="-10.1" x2="-14.6" y2="-10.1" pathLength="1"/>'
            f'<line x1="-18.2" y1="-8.4" x2="-13.8" y2="-8.4" pathLength="1"/></g>'
            f'<path class="{p}-check" d="M-17.3 -10.1 L-16 -8.6 L-13.6 -11.6" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<g class="{p}-bits"><rect x="-16.4" y="-16.6" width="1.8" height="1.8" rx=".45" fill="#10B981"/>'
            f'<rect x="-15" y="-16.6" width="1.4" height="1.4" rx=".35" fill="#34D399"/>'
            f'<rect x="-17.4" y="-16.6" width="1.2" height="1.2" rx=".3" fill="#047857"/></g>'
            f'</g>')


def files(p):
    # Open emerald folder with papers; while working, sheets fly from it into the station
    return (f'<g class="{p}-tool">'
            f'<path d="M-20.6 -4.6 V-13 a.8 .8 0 0 1 .8 -.8 H-16.9 l1.2 1.3 H-11.2 a.8 .8 0 0 1 .8 .8 V-4.6 Z" fill="#047857"/>'
            f'<rect x="-18.9" y="-14.9" width="6.6" height="6" rx=".4" fill="#F9FAFB" stroke="#D1D5DB" stroke-width=".3"/>'
            f'<rect x="-19.6" y="-13.7" width="7.6" height="6" rx=".4" fill="#FFFFFF" stroke="#D1D5DB" stroke-width=".3"/>'
            f'<path d="M-18.6 -12.4 h5.4 M-18.6 -11.1 h3.8" stroke="#10B981" stroke-width=".6" stroke-linecap="round"/>'
            f'<path d="M-21.2 -10 H-9.9 L-10.7 -4.6 H-20.4 Z" fill="#10B981"/>'
            f'<path d="M-16.9 -7.6 h2.6" stroke="#D1FAE5" stroke-width=".7" stroke-linecap="round"/>'
            f'<g class="{p}-fly"><g><rect x="-2" y="-2.5" width="4" height="5" rx=".6" fill="#FFFFFF" stroke="#047857" stroke-width=".4"/>'
            f'<path d="M-1.1 -1 h2.2 M-1.1 .4 h2.2 M-1.1 1.6 h1.3" stroke="#10B981" stroke-width=".5" stroke-linecap="round"/></g></g>'
            f'</g>')


def bot(p, k, x, y, indent, tool_scale=1.0, dx=None):
    """tool_scale > 1 enlarges the desk + tool around the desk corner next to the robot (used on phones)."""
    tool = TOOLS[k]
    I = indent
    dx = BOT_DX if dx is None else dx
    grow = '' if tool_scale == 1 else f' transform="translate(-7 1) scale({tool_scale:g}) translate(7 -1)"'
    return f'''{I}<g class="{p}-bot {p}-bot--{tool}" id="{p}-bot-{k}" transform="translate({x + dx} {y + BOT_DY}) scale(1.2)" opacity="0" style="--d:{k * 90}ms">
{I}  <ellipse class="{p}-bot-shadow" rx="8" ry="2.6"/>
{I}  <g class="{p}-desk"{grow}>{desk(p)}{laptop(p) if tool == 'laptop' else files(p)}</g>
{I}  <g class="{p}-bot-drop"><g class="{p}-bot-body">
{I}    <line x1="0" y1="-23" x2="0" y2="-27.5" stroke="#1F2937" stroke-width="1.4" stroke-linecap="round"/><circle class="{p}-bot-bulb" cy="-28.5" r="2"/>
{I}    <rect x="-8.5" y="-24" width="17" height="13.5" rx="4.5" fill="#1F2937"/><rect class="{p}-bot-visor" x="-6.5" y="-21.6" width="13" height="7.6" rx="3"/>
{I}    <g class="{p}-bot-eyes" fill="#fff"><circle cx="-2.7" cy="-17.8" r="1.25"/><circle cx="2.7" cy="-17.8" r="1.25"/></g>
{I}    <path class="{p}-bot-happy" d="M-4 -17 q1.3 -2 2.6 0 M1.4 -17 q1.3 -2 2.6 0" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>
{I}    <rect x="-6.5" y="-10.5" width="13" height="8.5" rx="3" fill="#374151"/><rect x="-2.5" y="-8.4" width="5" height="2.4" rx="1.2" fill="#10B981"/>
{I}    <rect x="5.4" y="-10" width="2.4" height="6" rx="1.2" fill="#1F2937"/>
{I}    <g transform="translate(-5.4 -10)"><g class="{p}-bot-arm"><rect x="-2.4" y="0" width="2.4" height="6.5" rx="1.2" fill="#1F2937"/><circle cx="-1.2" cy="6.3" r="1.35" fill="#4B5563"/></g></g>
{I}  </g></g>
{I}</g>'''


def css(p, root_complete):
    """Tool animations. `root_complete` is the selector of the finished scene (e.g. '.ws.is-complete')."""
    return f'''
    /* Robots at their desks: laptop (types, data flows up into the station) or files (sheets fly into the station) */
    .{p}-bot-arm {{ transform-box: fill-box; transform-origin: 100% 0%; transform: rotate(8deg); transition: transform 240ms var(--{p}-ease, cubic-bezier(0.2, 0, 0, 1)); }}
    .{p}-bot.is-run .{p}-bot-arm, .{p}-bot.is-done .{p}-bot-arm {{ transform: rotate(34deg); }}
    .{p}-bot--laptop.is-run .{p}-bot-arm {{ animation: {p}-tap 300ms ease-in-out infinite; }}
    @keyframes {p}-tap {{ 0%, 100% {{ transform: rotate(31deg); }} 30% {{ transform: rotate(40deg); }} 60% {{ transform: rotate(33deg); }} 80% {{ transform: rotate(38deg); }} }}
    .{p}-bot--files.is-run .{p}-bot-arm {{ animation: {p}-toss 1100ms infinite; }}
    @keyframes {p}-toss {{
      0%, 18%, 100% {{ transform: rotate(36deg); animation-timing-function: cubic-bezier(.4, 0, .2, 1); }}
      34% {{ transform: rotate(92deg); animation-timing-function: cubic-bezier(.4, 0, .2, 1); }}
      60% {{ transform: rotate(40deg); }}
    }}
    .{p}-screen {{ fill: #111827; transition: fill 240ms var(--{p}-ease, cubic-bezier(0.2, 0, 0, 1)); }}
    .{p}-bot.is-run .{p}-screen {{ fill: #059669; }}
    .{p}-bot.is-done .{p}-screen, {root_complete} .{p}-screen {{ fill: #10B981; }}
    .{p}-type line {{ stroke-dasharray: 1 1; stroke-dashoffset: 1; opacity: 0; }}
    .{p}-bot.is-run .{p}-type line {{ opacity: .95; animation: {p}-typing 1500ms steps(6, end) infinite; }}
    .{p}-bot.is-run .{p}-type line:nth-child(2) {{ animation-delay: 500ms; }}
    .{p}-bot.is-run .{p}-type line:nth-child(3) {{ animation-delay: 1000ms; }}
    @keyframes {p}-typing {{ 0% {{ stroke-dashoffset: 1; }} 33%, 100% {{ stroke-dashoffset: 0; }} }}
    .{p}-check {{ opacity: 0; stroke-dasharray: 6; stroke-dashoffset: 6; }}
    .{p}-bot.is-done .{p}-check {{ opacity: 1; stroke-dashoffset: 0; transition: stroke-dashoffset 320ms var(--{p}-ease, cubic-bezier(0.2, 0, 0, 1)) 120ms; }}
    .{p}-bits rect {{ opacity: 0; transform-box: fill-box; }}
    .{p}-bot.is-run .{p}-bits rect {{ animation: {p}-bit 1200ms cubic-bezier(.2, 0, .4, 1) infinite; }}
    .{p}-bot.is-run .{p}-bits rect:nth-child(2) {{ animation-delay: 400ms; }}
    .{p}-bot.is-run .{p}-bits rect:nth-child(3) {{ animation-delay: 800ms; }}
    @keyframes {p}-bit {{ 0% {{ opacity: 0; transform: translate(0, 0); }} 15% {{ opacity: 1; }} 80% {{ opacity: .9; }} 100% {{ opacity: 0; transform: translate(-8px, -10px); }} }}
    .{p}-fly > g {{ opacity: 0; transform: translate(-15.5px, -11px); transform-box: view-box; }}
    .{p}-bot--files.is-run .{p}-fly > g {{ animation: {p}-sheet 1100ms infinite; }}
    @keyframes {p}-sheet {{
      0%, 26% {{ opacity: 0; transform: translate(-15.5px, -11px) rotate(0deg) scale(.8); }}
      32% {{ opacity: 1; transform: translate(-16px, -14.5px) rotate(-8deg) scale(1); animation-timing-function: cubic-bezier(.3, 0, .6, 1); }}
      78% {{ opacity: 1; transform: translate(-23px, -24px) rotate(-24deg) scale(.85); }}
      92%, 100% {{ opacity: 0; transform: translate(-24.5px, -26px) rotate(-28deg) scale(.6); }}
    }}
    @media (prefers-reduced-motion: reduce) {{
      .{p}-bot .{p}-bot-arm, .{p}-type line, .{p}-bits rect, .{p}-fly > g {{ animation: none !important; }}
      .{p}-bot.is-run .{p}-type line {{ stroke-dashoffset: 0; }}
    }}
'''


def rt_laptop(p):
    """Laptop the runtime robot holds while it rides the rail. Drawn in the robot's mirrored local space
    (scale(-1 1)), so smaller x lands on the card side; type lines start at the visual left."""
    return (f'<g class="{p}-tool">'
            f'<polygon points="{_pts((-16.6, -5.2), (-7.6, -5.2), (-8.4, -4), (-15.8, -4))}" fill="#D1D5DB"/>'
            f'<rect x="-15.6" y="-11.2" width="7" height="6" rx=".9" fill="#F9FAFB"/>'
            f'<rect class="{p}-screen" x="-15" y="-10.6" width="5.8" height="4.6" rx=".5"/>'
            f'<g class="{p}-type" stroke="#fff" stroke-width=".7" stroke-linecap="round">'
            f'<line x1="-9.9" y1="-9.4" x2="-13.9" y2="-9.4" pathLength="1"/>'
            f'<line x1="-9.9" y1="-8.2" x2="-12.6" y2="-8.2" pathLength="1"/>'
            f'<line x1="-9.9" y1="-7" x2="-13.3" y2="-7" pathLength="1"/></g>'
            f'<g class="{p}-bits"><rect x="-12.4" y="-13" width="1.6" height="1.6" rx=".4" fill="#10B981"/>'
            f'<rect x="-11.4" y="-13" width="1.3" height="1.3" rx=".35" fill="#34D399"/>'
            f'<rect x="-12.9" y="-13" width="1.1" height="1.1" rx=".3" fill="#A7F3D0"/></g>'
            f'</g>')


def rt_arm(p):
    return (f'<g transform="translate(-5.4 -10)"><g class="{p}-bot-arm"><rect x="-2.4" y="0" width="2.4" height="6.5" rx="1.2" fill="#D1D5DB"/>'
            f'<circle cx="-1.2" cy="6.3" r="1.35" fill="#F9FAFB"/></g></g>')
