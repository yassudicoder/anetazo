"""Build the desktop homepage from the template: generates the isometric world (stations, robots,
decor) and the sign overlay, and pulls the logo + custom-section image from the mobile page."""
import re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import bot_tools

mobile = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
template = pathlib.Path(sys.argv[2]).read_text(encoding="utf-8")
out = pathlib.Path(sys.argv[3])

logo = re.search(r'<img src="(data:image/png;base64,[^"]+)" alt="Anetazo AI"', mobile).group(1)
# The old custom-section image was replaced by the request form; the placeholder is no longer used.
m = re.search(r'<img src="(https://lh3[^"]+)" alt="Custom dedicated', mobile)
custom_img = m.group(1) if m else ""
assert custom_img or "{{CUSTOM_IMG}}" not in template

VB_X, VB_Y, VB_W, VB_H = -40, -10, 420, 264
ST = [(88, 160), (170, 121), (252, 160), (170, 199)]
I = "                "  # indent inside <svg>


def pct(x, y):
    return "left:%.2f%%;top:%.2f%%" % ((x - VB_X) / VB_W * 100, (y - VB_Y) / VB_H * 100)


def station(k):
    x, y = ST[k]
    return f'''{I}<g class="ws-st" id="ws-st-{k}" transform="translate({x} {y})" opacity="0">
{I}  <ellipse class="ws-st-glow" cy="-3" rx="34" ry="15"/>
{I}  <g class="ws-st-rise" transform="scale(1 0)">
{I}    <polygon class="f-left" points="-22,-11 0,0 0,-16 -22,-27"/><polygon class="f-right" points="0,0 22,-11 22,-27 0,-16"/><polygon class="f-top" points="0,-16 22,-27 0,-38 -22,-27"/>
{I}    <polygon class="f-win" points="-17,-11.5 -9,-7.5 -9,-15.5 -17,-19.5"/><polygon class="f-light" points="5,-5.5 17,-11.5 17,-13.5 5,-7.5"/>
{I}    <polyline points="-22,-27 0,-16 22,-27" fill="none" stroke="#fff" stroke-opacity=".55"/>
{I}  </g>
{I}</g>'''


def bot(k):
    x, y = ST[k]
    return bot_tools.bot("ws", k, x, y, I)


def bush(x, y, big=True):
    if big:
        return f'{I}<g transform="translate({x} {y})"><ellipse cy="1" rx="7" ry="2.6" fill="#047857" fill-opacity=".14"/><circle cx="-3" cy="-3.5" r="4" fill="#34D399"/><circle cx="3" cy="-4.5" r="4.5" fill="#10B981"/><circle cx="0" cy="-7.5" r="3.6" fill="#6EE7B7"/></g>'
    return f'{I}<g transform="translate({x} {y})"><ellipse cy="1" rx="6" ry="2.2" fill="#047857" fill-opacity=".14"/><circle cx="-2.5" cy="-3" r="3.5" fill="#10B981"/><circle cx="2.5" cy="-4" r="4" fill="#34D399"/><circle cx="0" cy="-6.5" r="3" fill="#6EE7B7"/></g>'


def cloud(x, y, s, cls):
    return f'{I}<g transform="translate({x} {y}) scale({s})"><g class="{cls}"><ellipse rx="15" ry="5" fill="#fff"/><circle cx="-4" cy="-3.5" r="6" fill="#fff"/><circle cx="5" cy="-5" r="7" fill="#fff"/></g></g>'


def islet(x, y, cls):
    return f'''{I}<g transform="translate({x} {y})"><g class="{cls}">
{I}  <polygon points="-24,5.5 0,17.5 24,5.5 0,34" fill="#86C9A4" fill-opacity=".45"/>
{I}  <polygon points="-26,0 0,12.5 0,18 -26,5.5" fill="#9FD6B8"/><polygon points="0,12.5 26,0 26,5.5 0,18" fill="#86C9A4"/>
{I}  <polygon points="0,-12.5 26,0 0,12.5 -26,0" fill="url(#ws-grass)"/>
{I}  <ellipse cx="1" cy="2" rx="7" ry="2.6" fill="#047857" fill-opacity=".15"/>
{I}  <rect x="-1.2" y="-8" width="2.4" height="9" rx="1" fill="#7C6A55"/>
{I}  <circle cy="-13" r="7" fill="#10B981"/><circle cx="-3" cy="-16" r="4.5" fill="#34D399"/><circle cx="3.5" cy="-10" r="3.5" fill="#047857" fill-opacity=".35"/>
{I}</g></g>'''


world = [
    cloud(10, 22, 1, "ws-cloud"),
    cloud(318, 30, .85, "ws-cloud ws-cloud-b"),
    cloud(-10, 214, .7, "ws-cloud ws-cloud-b"),
    cloud(300, 244, .75, "ws-cloud"),
    islet(-6, 104, "ws-float"),
    islet(350, 196, "ws-float ws-float-b"),
    f"{I}<!-- Main island (floating) -->",
    f'{I}<polygon points="20,164 170,236 320,164 170,256" fill="#86C9A4" fill-opacity=".45"/>',
    f'{I}<polygon points="20,156 170,228 170,236 20,164" fill="#9FD6B8"/>',
    f'{I}<polygon points="170,228 320,156 320,164 170,236" fill="#86C9A4"/>',
    f'{I}<polygon points="170,84 320,156 170,228 20,156" fill="url(#ws-grass)"/>',
    f'{I}<g stroke="#fff" stroke-opacity=".6" stroke-width="1"><line x1="57.5" y1="138" x2="207.5" y2="210"/><line x1="95" y1="120" x2="245" y2="192"/><line x1="132.5" y1="102" x2="282.5" y2="174"/><line x1="207.5" y1="102" x2="57.5" y2="174"/><line x1="245" y1="120" x2="95" y2="192"/><line x1="282.5" y1="138" x2="132.5" y2="210"/></g>',
    f"{I}<!-- Road: segments light up as work flows along it -->",
    f'{I}<polyline points="88,160 170,121 252,160 170,199" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>',
    f'{I}<line class="ws-seg" id="ws-seg-0" x1="88" y1="160" x2="170" y2="121"/>',
    f'{I}<line class="ws-seg" id="ws-seg-1" x1="170" y1="121" x2="252" y2="160"/>',
    f'{I}<line class="ws-seg" id="ws-seg-2" x1="252" y1="160" x2="170" y2="199"/>',
    # painter's order: back to front
    station(1), bush(134, 126), bot(1), bush(220, 132, False),
    station(0), station(2), bot(0), bot(2),
    bush(232, 196), station(3), bush(126, 202, False), bot(3),
    f"{I}<!-- The job: hops station to station, then back to the task plate -->",
    f'{I}<g id="ws-packet" opacity="0" transform="translate(170 10)"><g class="ws-packet"><rect x="-5.5" y="-7" width="11" height="14" rx="2" fill="#fff" stroke="#047857" stroke-width="1.2"/><path d="M-2.8 -3 h5.6 M-2.8 0 h5.6 M-2.8 3 h3.4" stroke="#10B981" stroke-width="1.2" stroke-linecap="round"/></g></g>',
]

J = "              "
signs = []
for k, (x, y) in enumerate(ST):
    p = pct(x, y - 50)
    signs.append(f'{J}<div class="ws-sign" id="ws-sign-{k}" style="{p}"><span class="material-symbols-outlined ws-sign-ico" aria-hidden="true"></span><span class="ws-sign-verb"></span><span class="ws-sign-bar" aria-hidden="true"><i></i></span></div>')
for k, (x, y) in enumerate(ST):
    signs.append(f'{J}<span class="ws-toast" id="ws-toast-{k}" style="{pct(x, y - 50)}" aria-hidden="true"></span>')

html = (template.replace("{{WORLD}}", "\n".join(world))
                .replace("{{SIGNS}}", "\n".join(signs))
                .replace("{{LOGO}}", logo)
                .replace("{{CUSTOM_IMG}}", custom_img))
assert "{{" not in html
out.write_text(html, encoding="utf-8", newline="")
print("ok", len(html), "await at", pct(170, 156))
