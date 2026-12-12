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

SPECS = [  # id, name, world, w, h, loops, plaza, minimum route length in cells
    ('easy-1', 'First Roll', 'meadow', 5, 5, 1, None, 8),
    ('easy-2', 'Twin Halls', 'beach', 7, 6, 1, None, 12),
    ('easy-3', 'The Courtyard', 'desert', 7, 7, 2, (3, 2, 2), 12),
    ('easy-4', 'Mirror Hall', 'room', 9, 7, 2, None, 16),
    ('easy-5', 'Blue Gardens', 'night', 9, 9, 3, (3, 3, 3), 18),
]
# worlds (the sky and scenery around the maze; visual only): meadow, beach, desert, night, room (indoors)

def build():
    out = []
    for lid, name, world, w, h, loops, plaza, need in SPECS:
        best = None
        for seed in range(400):
            g = sym_maze(w, h, f'{lid}-{seed}', loops, plaza)
            s = (2 * h - 1, w)          # bottom centre
            e = (1, w)                  # top centre
            d = bfs(g, s)
            if e not in d: continue
            route = d[e] // 2
            if route < need: continue
            score = route + dead_ends(g) * .5
            if best is None or score > best[0]: best = (score, seed, g, route)
        assert best, lid
        _, seed, g, route = best
        g[2 * h - 1][w] = 'S'; g[1][w] = 'E'
        out.append({'id': lid, 'name': name, 'world': world, 'difficulty': 'Easy', 'seed': seed, 'route': route, 'map': [''.join(r) for r in g]})
        print(lid, name, f'{w}x{h}', 'seed', seed, 'route', route, 'dead ends', dead_ends(g))
        print('\n'.join(''.join(r) for r in g))
    return out

if __name__ == '__main__':
    levels = build()
    json.dump({'levels': levels}, open('games/gridlock/levels.json', 'w'), indent=1)
    try:
        from PIL import Image, ImageDraw
        S = 8; pad = 16; ws = [len(l['map'][0]) * S for l in levels]; H = max(len(l['map']) for l in levels) * S
        im = Image.new('RGB', (sum(ws) + pad * (len(levels) + 1), H + 2 * pad), (7, 11, 29)); dr = ImageDraw.Draw(im); x0 = pad
        for l, wpx in zip(levels, ws):
            for r, row in enumerate(l['map']):
                for c, ch in enumerate(row):
                    col = {'#': (63, 169, 255), 'S': (255, 140, 60), 'E': (255, 214, 110)}.get(ch, (13, 27, 61))
                    dr.rectangle([x0 + c * S, pad + r * S, x0 + c * S + S - 1, pad + r * S + S - 1], fill=col)
            x0 += wpx + pad
        im.save('docs/concepts/gridlock-easy-levels.png')
    except ImportError:
        pass
