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


# ---------------------------------------------------------------- Hard: bridges, switches and the underground
# The ground is split into bands (regions) with no way between them on the floor: you cross by a bridge over the
# walls or by a tunnel underneath. Ramps are straight, two cells long, walled on both sides and open only at one end
# (a dead-end branch of the maze), so you always see them coming. Everything is mirrored like the walls.
HARD = [  # bands: rows of cells (y0, y1) for each ground region, start region last
    dict(id='hard-1', name='Skyway', world='sky', w=11, h=11, loops=2, bands=[(0, 4), (5, 10)], need=24, target=40,
         links=[dict(kind='bridge', x=2, y=8, deck=2, rails=(True, False))]),
    dict(id='hard-2', name='Deep Roots', world='blossom', w=11, h=11, loops=3, bands=[(0, 10)], need=28, target=48,
         under=(4, 9), uloops=2, links=[dict(kind='pit', x=1, y=3, dir=1)]),
    dict(id='hard-3', name='Switchback', world='city', w=13, h=11, loops=2, bands=[(0, 4), (5, 10)], need=30, target=56,
         links=[dict(kind='bridge', x=3, y=8, deck=2, rails=(True, False), switch=0)], switches=[1]),
    dict(id='hard-4', name='Clockwork', world='aurora', w=13, h=13, loops=2, bands=[(0, 5), (6, 12)], need=30, target=56,
         links=[dict(kind='bridge', x=2, y=11, deck=4, rails=(True, False), move=1)]),
    dict(id='hard-5', name='The Grand Library', world='library', w=13, h=13, loops=2, bands=[(0, 5), (6, 12)], need=40, target=80,
         under=(1, 7), uloops=3,
         links=[dict(kind='bridge', x=2, y=10, deck=3, rails=(False, True), switch=0),
                dict(kind='pit', x=6, y=3, dir=-1, switch=1)], switches=[1, 0]),
]
# map legend for Hard: 'map' is the ground floor, 'under' the floor below. Ramps, bridges and switches are listed
# separately (grid rows / columns, inclusive). Ramp heights are floors: -1 underground, 0 ground, 1 bridge.

def hard_maze(spec, seed):
    R = random.Random(f"{spec['id']}-{seed}")
    w, h = spec['w'], spec['h']; k = w // 2; W, H = 2 * w + 1, 2 * h + 1
    G = [['#'] * W for _ in range(H)]
    U = [['#'] * W for _ in range(H)] if spec.get('under') else None
    cell = lambda x, y: (2 * y + 1, 2 * x + 1)
    def conn(a, b):  # the connector between two neighbouring cells
        (r1, c1), (r2, c2) = cell(*a), cell(*b); return ((r1 + r2) // 2, (c1 + c2) // 2)
    def opn(g, *pts):
        for r, c in pts: g[r][c] = ' '
    resG, resU = set(), set()
    plan = []      # (link, ramp cells in travel order, ...)
    for L in spec['links']:
        x, y = L['x'], L['y']
        if L['kind'] == 'bridge':
            d = L['deck']
            up = [(x, y), (x, y - 1)]; down = [(x, y - 2 - d), (x, y - 3 - d)]
            resG.update(up + down)
            plan.append(dict(L=L, up=up, down=down, entry=(x, y + 1), land=(x, y - 4 - d)))
        else:
            dr = L['dir']; cells = [(x, y), (x, y + dr)]
            resG.update(cells); resU.update(cells)
            plan.append(dict(L=L, cells=cells, entry=(x, y - dr), deep=(x, y + 2 * dr)))
    def carve(g, cells, loops):
        cells = set(cells); start = R.choice(sorted(cells)); seen = {start}; stack = [start]; opn(g, cell(*start))
        while stack:
            x, y = stack[-1]
            nb = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if (x + dx, y + dy) in cells and (x + dx, y + dy) not in seen]
            if not nb: stack.pop(); continue
            n = R.choice(nb); opn(g, conn((x, y), n), cell(*n)); seen.add(n); stack.append(n)
        assert seen == cells, 'region not connected'
        walls = sorted({conn(a, (a[0] + dx, a[1] + dy)) for a in cells for dx, dy in ((1, 0), (0, 1)) if (a[0] + dx, a[1] + dy) in cells})
        walls = [p for p in walls if g[p[0]][p[1]] == '#']
        for p in R.sample(walls, min(loops, len(walls))): opn(g, p)
    for y0, y1 in spec['bands']:
        carve(G, [(x, y) for x in range(k + 1) for y in range(y0, y1 + 1) if (x, y) not in resG], spec['loops'])
    if U:
        u0, u1 = spec['under']
        carve(U, [(x, y) for x in range(k + 1) for y in range(u0, u1 + 1) if (x, y) not in resU], spec['uloops'])
    for p in plan:   # ramps hang off the maze like dead-end branches
        if p['L']['kind'] == 'bridge':
            for a, b in ((p['up'][0], p['up'][1]), (p['down'][0], p['down'][1])): opn(G, cell(*a), cell(*b), conn(a, b))
            opn(G, conn(p['entry'], p['up'][0]), conn(p['down'][1], p['land']))
        else:
            a, b = p['cells']
            for g in (G, U): opn(g, cell(*a), cell(*b), conn(a, b))
            opn(G, conn(p['entry'], a)); opn(U, conn(b, p['deep']))
    for g in [G] + ([U] if U else []):    # mirror the left half onto the right
        for row in g:
            for cc in range(W // 2 + 1, W): row[cc] = row[W - 1 - cc]
        for r in range(2, H - 1, 2):      # a wall post standing alone in the open looks like noise
            for c in range(2, W - 2, 2):
                if g[r][c] == '#' and all(g[r + dr][c + dc] != '#' for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1))): g[r][c] = ' '
    mx = lambda c: W - 1 - c
    # the lists the game reads
    ramps, bridges, links = [], [], []
    def rampd(a, b, up, lo, hi, sw=None):
        (r1, c1), (r2, c2) = cell(*a), cell(*b)
        d = dict(r0=min(r1, r2), c0=min(c1, c2), r1=max(r1, r2), c1=max(c1, c2), up=up, lo=lo, hi=hi)
        if sw is not None: d['sw'] = sw
        return d
    nsw = len(spec.get('switches', []))
    for p in plan:
        L = p['L']; x = L['x']; sides = [0] if x == k else [0, 1]
        for side in sides:
            f = (lambda c: c) if side == 0 else mx
            sw = None
            if 'switch' in L: sw = [2 * L['switch']] if x < k and side == 0 else [2 * L['switch'] + 1] if x < k else [2 * L['switch'], 2 * L['switch'] + 1]
            if L['kind'] == 'bridge':
                u = [rampd(p['up'][0], p['up'][1], 'n', 0, 1), rampd(p['down'][0], p['down'][1], 's', 0, 1)]
                for d in u: d['c0'] = d['c1'] = f(d['c0'])
                top = cell(*p['up'][1])[0]; hi = cell(*p['down'][0])[0]
                b = dict(r0=hi + 1, r1=top - 1, c=f(2 * x + 1), rails=L['rails'][side])
                if sw: b['sw'] = sw
                if 'move' in L:
                    ys = p['up'][1][1] - 1 - L['move']; b['span'] = [2 * ys, 2 * ys + 2]; b['dx'] = -1 if side == 0 and x < k else 1
                links.append(dict(kind='bridge', ramps=(len(ramps), len(ramps) + 1), bridge=len(bridges), sw=sw,
                                  a=(cell(*p['up'][1])[0], f(2 * x + 1)), b=(cell(*p['down'][0])[0], f(2 * x + 1)),
                                  span=b.get('span')))
                ramps += u; bridges.append(b)
            else:
                d = rampd(p['cells'][0], p['cells'][1], 'n' if L['dir'] == 1 else 's', -1, 0, sw)
                d['c0'] = d['c1'] = f(d['c0']); ramps.append(d)
                links.append(dict(kind='pit', cells=[(cell(*c)[0], f(cell(*c)[1])) for c in p['cells']], sw=sw))
    return G, U, ramps, bridges, links, plan

def hard_route(G, U, links, switches, s, e, efloor):
    """Shortest way from s to e over both floors and the bridges, pressing switches on the way. Returns the cells."""
    import heapq
    H, W = len(G), len(G[0])
    sw_at = {(r, c): i for i, (r, c) in enumerate(switches)}
    gate = {}
    for L in links:
        if L['kind'] == 'pit':
            for r, c in L['cells']: gate[('G', r, c, 'U')] = L['sw']
    def nbrs(node, mask):
        f, r, c = node
        g = G if f == 'G' else U
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            rr, cc = r + dr, c + dc
            if 0 <= rr < H and 0 <= cc < W and g[rr][cc] != '#': yield (f, rr, cc), 1, None
        if f == 'G':
            for L in links:
                if L['kind'] == 'bridge' and (r, c) in (L['a'], L['b']):
                    if L['sw'] and not any(mask >> i & 1 for i in L['sw']): continue
                    o = L['b'] if (r, c) == L['a'] else L['a']
                    yield ('G', o[0], o[1]), abs(o[0] - r), L
        if U is not None and (('G', r, c, 'U') in gate or (f == 'U' and ('G', r, c, 'U') in gate)):
            sw = gate[('G', r, c, 'U')]
            if f == 'U' or not sw or any(mask >> i & 1 for i in sw):
                yield ('U' if f == 'G' else 'G', r, c), 0, None
    start = (('G',) + s, 0); dist = {start: 0}; prev = {}; q = [(0, 0, start)]; n = 0; goal = None
    while q:
        d, _, st = heapq.heappop(q)
        if d > dist[st]: continue
        node, mask = st
        if node == (efloor,) + e: goal = st; break
        for nb, w_, L in nbrs(node, mask):
            m2 = mask | (1 << sw_at[nb[1:]] if nb[0] == 'G' and nb[1:] in sw_at else 0)
            ns = (nb, m2); nd = d + w_
            if nd < dist.get(ns, 1e9): dist[ns] = nd; prev[ns] = (st, L); n += 1; heapq.heappush(q, (nd, n, ns))
    if not goal: return None, None
    path = []; st = goal
    while st in prev:
        p, L = prev[st]; path.append((st[0], L)); st = p
    path.append((start[0], None)); path.reverse()
    return dist[goal] // 2, path

def build_hard():
    out, routes = [], {}
    for spec in HARD:
        best = None
        w, h = spec['w'], spec['h']; k = w // 2
        for seed in range(400):
            try: G, U, ramps, bridges, links, plan = hard_maze(spec, seed)
            except AssertionError: continue
            s = (2 * h - 1, 2 * k + 1)
            # switches: the dead end in their region that's furthest from both the way in and the way they open
            sws = []
            for si, band in enumerate(spec.get('switches', [])):
                y0, y1 = spec['bands'][band]
                L = next(p for p in plan if p['L'].get('switch') == si)
                tgt = cell_rc(L['entry'])
                ins = [s] if band == len(spec['bands']) - 1 else [cell_rc(p['land']) for p in plan if p['L']['kind'] == 'bridge' and spec['bands'][band][0] <= p['land'][1] <= spec['bands'][band][1]]
                d1, d2 = bfs(G, ins[0]), bfs(G, tgt)
                cand = [(r, c) for r in range(2 * y0 + 1, 2 * y1 + 2, 2) for c in range(1, 2 * k, 2)
                        if G[r][c] == ' ' and (r, c) in d1 and (r, c) in d2 and (r, c) != s
                        and sum(G[r + dr][c + dc] != '#' for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1))) == 1
                        and not any(on_ramp(rr, (r, c)) for rr in ramps)]
                if not cand: break
                r, c = max(cand, key=lambda p: d1[p] + d2[p])
                sws += [(r, c), (r, len(G[0]) - 1 - c)]
            if len(sws) != 2 * len(spec.get('switches', [])): continue
            if U:   # the exit: the middle-column tunnel furthest from the way down
                pit = next(L for L in links if L['kind'] == 'pit')
                du = bfs(U, pit['cells'][1])
                u0, u1 = spec['under']
                e = max(((r, 2 * k + 1) for r in range(2 * u0 + 1, 2 * u1 + 2, 2) if (r, 2 * k + 1) in du), key=lambda p: du[p])
                ef = 'U'
            else: e, ef = (1, 2 * k + 1), 'G'
            n, path = hard_route(G, U, links, sws, s, e, ef)
            if not n or n < spec['need']: continue
            score = -abs(n - spec['target']) * 2 + dead_ends(G) * .5 + (dead_ends(U) * .3 if U else 0)   # near the target length, many dead ends
            if best is None or score > best[0]: best = (score, seed, G, U, ramps, bridges, sws, e, ef, n, path)
        assert best, spec['id']
        score, seed, G, U, ramps, bridges, sws, e, ef, n, path = best
        G[s[0]][s[1]] = 'S'
        (G if ef == 'G' else U)[e[0]][e[1]] = 'E'
        lv = dict(id=spec['id'], name=spec['name'], world=spec['world'], difficulty='Hard', seed=seed, route=n,
                  map=[''.join(r) for r in G])
        if U: lv['under'] = [''.join(r) for r in U]
        lv['ramps'] = ramps; lv['bridges'] = bridges
        if sws: lv['switches'] = [dict(r=r, c=c) for r, c in sws]
        out.append(lv)
        # the route as corridor cells (for automated play-throughs only; the game never reads it)
        wp = []
        for node, L in path:
            f, r, c = node
            if L and L.get('span'):
                a0, a1 = L['span']; wp.append(['wait', a0, a1])
            if r % 2 and c % 2: wp.append([f, r, c])
        routes[spec['id']] = wp
        print(spec['id'], spec['name'], f"{spec['w']}x{spec['h']}", 'seed', seed, 'route', n, 'switches', sws, 'exit', ef, e)
        for i, row in enumerate(G): print(row and ''.join(row), ' ', ''.join(U[i]) if U else '')
    return out, routes

def cell_rc(p): return (2 * p[1] + 1, 2 * p[0] + 1)
def on_ramp(d, p): return d['r0'] <= p[0] <= d['r1'] and d['c0'] <= p[1] <= d['c1']

if __name__ == '__main__':
    levels = build()
    hard, routes = build_hard()
    levels += hard
    json.dump({'levels': levels}, open('games/gridlock/levels.json', 'w'), indent=1)
    import os
    if os.environ.get('GRIDLOCK_ROUTES'): json.dump(routes, open(os.environ['GRIDLOCK_ROUTES'], 'w'))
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
        # Hard: the ground floor on top, the underground below it (when there is one); bridges orange, ramps striped,
        # switches pink, the moving part of a bridge green
        ls = [l for l in levels if l['difficulty'] == 'Hard']
        S = 8; pad = 16; ws = [len(l['map'][0]) * S for l in ls]; H = max(len(l['map']) for l in ls) * S
        im = Image.new('RGB', (sum(ws) + pad * (len(ls) + 1), 2 * H + 3 * pad), (7, 11, 29)); dr = ImageDraw.Draw(im); x0 = pad
        for l, wpx in zip(ls, ws):
            for layer, y0 in (('map', pad), ('under', 2 * pad + H)):
                if layer not in l: continue
                for r, row in enumerate(l[layer]):
                    for c, ch in enumerate(row):
                        col = COL.get(ch, (13, 27, 61) if layer == 'map' else (30, 22, 40))
                        if layer == 'under' and ch == '#': col = (110, 80, 150)
                        dr.rectangle([x0 + c * S, y0 + r * S, x0 + c * S + S - 1, y0 + r * S + S - 1], fill=col)
                for d in l['ramps']:
                    if (layer == 'under') != (d['lo'] == -1) and layer == 'under': continue
                    for r in range(d['r0'], d['r1'] + 1):
                        for c in range(d['c0'], d['c1'] + 1):
                            dr.rectangle([x0 + c * S + 1, y0 + r * S + 1, x0 + c * S + S - 2, y0 + r * S + S - 2],
                                         fill=(150, 150, 170) if d['hi'] == 1 else (60, 200, 120))
            for b in l['bridges']:
                c = b['c']
                dr.rectangle([x0 + c * S + 2, pad + b['r0'] * S, x0 + c * S + S - 3, pad + b['r1'] * S + S - 1], fill=(255, 150, 60))
                if b.get('span'):
                    dr.rectangle([x0 + c * S + 2, pad + b['span'][0] * S, x0 + c * S + S - 3, pad + b['span'][1] * S + S - 1], fill=(90, 230, 160))
            for sw in l.get('switches', []):
                dr.ellipse([x0 + sw['c'] * S, pad + sw['r'] * S, x0 + sw['c'] * S + S - 1, pad + sw['r'] * S + S - 1], fill=(255, 80, 200))
            x0 += wpx + pad
        im.save('docs/concepts/gridlock-hard-levels.png')
    except ImportError:
        pass
