"""GRIDLOCK level builder: mirror-symmetric mazes ("artistic layouts"), fixed by seed so every player gets the same maze.

Run from the repo root:  python3 tools/gridlock/levels.py   -> games/gridlock/levels.json (+ a preview PNG in docs/concepts)
Map legend: '#' wall, ' ' floor, 'S' start, 'E' exit gate. Odd rows/columns are corridors, even ones are (thin) walls.
"""
import json, random, sys
from collections import deque

def sym_maze(w, h, seed, loops=0, plaza=None):
    """w, h in cells (w odd). Carve the left half + centre column, then mirror it."""
    R = random.Random(seed)
    k = w // 2
    g = [['#'] * (2 * w + 1) for _ in range(2 * h + 1)]
    cell = lambda x, y: (2 * y + 1, 2 * x + 1)
    seen = set()
    start = (k, h - 1)
    stack = [start]; seen.add(start)
    r, c = cell(*start); g[r][c] = ' '
    while stack:
        x, y = stack[-1]
        nb = [(x + dx, y + dy, dx, dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
              if 0 <= x + dx <= k and 0 <= y + dy < h and (x + dx, y + dy) not in seen]
        if not nb: stack.pop(); continue
        nx, ny, dx, dy = R.choice(nb)
        r, c = cell(x, y); g[r + dy][c + dx] = ' '
        r, c = cell(nx, ny); g[r][c] = ' '
        seen.add((nx, ny)); stack.append((nx, ny))
    # extra openings in the left half make small loops (gentler for Easy)
    for _ in range(loops):
        for _t in range(50):
            rr = R.randrange(1, 2 * h); cc = R.randrange(1, 2 * k + 1)
            if g[rr][cc] == '#' and ((rr % 2 == 1 and cc % 2 == 0) or (rr % 2 == 0 and cc % 2 == 1)):
                g[rr][cc] = ' '; break
    if plaza:  # an open square in the middle: (cells wide, cells tall, top row)
        pw, ph, py = plaza
        for y in range(py, py + ph):
            for x in range(k - pw // 2, k + 1):
                r, c = cell(x, y)
                for rr in range(r - (1 if y > py else 0), r + 1):
                    for cc in range(c - (1 if x > k - pw // 2 else 0), c + 1):
                        g[rr][cc] = ' '
    # mirror the left half onto the right
    W = 2 * w + 1
    for row in g:
        for cc in range(W // 2 + 1, W):
            row[cc] = row[W - 1 - cc]
    # a wall post standing alone in the open looks like noise: remove it
    for r in range(2, 2 * h, 2):
        for c in range(2, W - 2, 2):
            if g[r][c] == '#' and all(g[r + dr][c + dc] != '#' for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                g[r][c] = ' '
    return g

def bfs(g, a):
    H, W = len(g), len(g[0]); d = {a: 0}; q = deque([a])
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (r + dr, c + dc)
            if 0 <= n[0] < H and 0 <= n[1] < W and g[n[0]][n[1]] != '#' and n not in d:
                d[n] = d[(r, c)] + 1; q.append(n)
    return d

def dead_ends(g):
    n = 0
    for r in range(1, len(g), 2):
        for c in range(1, len(g[0]), 2):
            if g[r][c] == '#': continue
            if sum(g[r + dr][c + dc] != '#' for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1))) == 1: n += 1
    return n

SPECS = [  # id, name, world, w, h, loops, plaza, minimum route length in cells, obstacles, pad size
    ('easy-1', 'First Roll', 'meadow', 5, 5, 1, None, 8, {}, None),
    ('easy-2', 'Twin Halls', 'beach', 7, 6, 1, None, 12, {}, None),
    ('easy-3', 'The Courtyard', 'desert', 7, 7, 2, (3, 2, 2), 12, {}, None),
    ('easy-4', 'Mirror Hall', 'room', 9, 7, 2, None, 16, {}, None),
    ('easy-5', 'Blue Gardens', 'night', 9, 9, 3, (3, 3, 3), 18, {}, None),
    ('medium-1', 'Snowy Pass', 'snow', 9, 9, 2, None, 20, {'h': 1, 'P': 1}, 'small'),
    ('medium-2', 'The Gallery', 'gallery', 11, 9, 2, None, 24, {'h': 1, 'b': 1, 'P': 1}, 'small'),
    ('medium-3', 'Pine Trail', 'forest', 11, 11, 2, (3, 2, 4), 26, {'h': 1, 'b': 1, 'P': 1}, 'medium'),
    ('medium-4', 'Duskwater', 'lake', 11, 11, 2, None, 30, {'h': 2, 'b': 1, 'P': 1}, 'medium'),
    ('medium-5', 'Amber Hills', 'autumn', 13, 11, 2, None, 30, {'h': 1, 'b': 1, 'P': 1}, 'large'),
]
# worlds (the sky and scenery around the maze; visual only): meadow, beach, desert, night, snow, forest, lake,
# autumn, and the rooms (indoors): room, gallery
# obstacles: 'h' hurdle (low bar across the corridor), 'b' low block (a whole cell), 'P' bounce pad + 'B' tall block
# right after it (too high to jump). They sit on straight stretches of the way to the exit, with a run-up,
# and are mirrored like the walls.

def route(g, s, e):
    """The shortest way from s to e as corridor cells (odd row and column), start first."""
    d = bfs(g, e); path = [s]; r, c = s
    while (r, c) != e:
        r, c = min(((r + dr, c + dc) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)) if (r + dr, c + dc) in d), key=d.get)
        path.append((r, c))
    return [p for p in path if p[0] % 2 and p[1] % 2]

def place(g, cells, want, R):
    """Put the obstacles on the route; False if the maze has too few straight corridor stretches for them."""
    def straight(i):
        if i < 2 or i + 1 >= len(cells): return False
        a, b, c, z = cells[i - 2], cells[i - 1], cells[i], cells[i + 1]
        dr, dc = c[0] - b[0], c[1] - b[1]
        if abs(dr) + abs(dc) != 2: return False
        if (b[0] - a[0], b[1] - a[1]) != (dr, dc) or (z[0] - c[0], z[1] - c[1]) != (dr, dc): return False
        # walled on both sides from a whole cell before the obstacle to a whole cell after it, so every way of
        # reaching it (the maze has loops) comes straight down the corridor with room for a run-up
        ur, uc = dr // 2, dc // 2
        for k in range(-2, 3):
            r, cc = c[0] + k * ur, c[1] + k * uc
            side = ((r, cc - 1), (r, cc + 1)) if dr else ((r - 1, cc), (r + 1, cc))
            if not all(g[x][y] == '#' for x, y in side): return False
        return True
    used = set(); todo = ['P'] * want.get('P', 0) + ['b'] * want.get('b', 0) + ['h'] * want.get('h', 0)
    for kind in todo:
        need = 2 if kind == 'P' else 1
        ok = [i for i in range(3, len(cells) - 1 - need)
              if all(straight(j) for j in range(i, i + need)) and not any(abs(i - u) < 3 + need for u in used)]
        if not ok: return False
        i = R.choice(ok); used.add(i)
        W = len(g[0])                         # the maze is mirror-symmetric, so its obstacles are too:
        put = lambda r, c, k: (g[r].__setitem__(c, k), g[r].__setitem__(W - 1 - c, k))   # no free way round
        r, c = cells[i]; put(r, c, kind)
        if kind == 'P': r, c = cells[i + 1]; put(r, c, 'B'); used.add(i + 1)
    return True

def build():
    out = []
    for lid, name, world, w, h, loops, plaza, need, obst, pad in SPECS:
        best = None
        for seed in range(600 if obst else 400):   # Easy keeps its original search, so its mazes never change
            g = sym_maze(w, h, f'{lid}-{seed}', loops, plaza)
            s = (2 * h - 1, w)          # bottom centre
            e = (1, w)                  # top centre
            d = bfs(g, s)
            if e not in d: continue
            route_len = d[e] // 2
            if route_len < need: continue
            score = route_len + dead_ends(g) * .5
            if best is None or score > best[0]:
                if obst:
                    g2 = [row[:] for row in g]
                    if not place(g2, route(g, s, e), obst, random.Random(f'{lid}-{seed}-obstacles')): continue
                    g = g2
                best = (score, seed, g, route_len)
        assert best, lid
        _, seed, g, route_len = best
        g[2 * h - 1][w] = 'S'; g[1][w] = 'E'
        lv = {'id': lid, 'name': name, 'world': world, 'difficulty': lid.split('-')[0].title(), 'seed': seed, 'route': route_len}
        if pad: lv['pad'] = pad
        lv['map'] = [''.join(r) for r in g]
        out.append(lv)
        print(lid, name, f'{w}x{h}', 'seed', seed, 'route', route_len, 'dead ends', dead_ends(g))
        print('\n'.join(''.join(r) for r in g))
    return out

if __name__ == '__main__':
    levels = build()
    json.dump({'levels': levels}, open('games/gridlock/levels.json', 'w'), indent=1)
    try:
        from PIL import Image, ImageDraw
        COL = {'#': (63, 169, 255), 'S': (255, 140, 60), 'E': (255, 214, 110), 'h': (200, 120, 255), 'b': (170, 90, 240),
               'B': (120, 40, 200), 'P': (90, 230, 160)}
        for diff in ('Easy', 'Medium'):
            ls = [l for l in levels if l['difficulty'] == diff]
            S = 8; pad = 16; ws = [len(l['map'][0]) * S for l in ls]; H = max(len(l['map']) for l in ls) * S
            im = Image.new('RGB', (sum(ws) + pad * (len(ls) + 1), H + 2 * pad), (7, 11, 29)); dr = ImageDraw.Draw(im); x0 = pad
            for l, wpx in zip(ls, ws):
                for r, row in enumerate(l['map']):
                    for c, ch in enumerate(row):
                        dr.rectangle([x0 + c * S, pad + r * S, x0 + c * S + S - 1, pad + r * S + S - 1], fill=COL.get(ch, (13, 27, 61)))
                x0 += wpx + pad
            im.save(f'docs/concepts/gridlock-{diff.lower()}-levels.png')
    except ImportError:
        pass
